<?php

namespace App\Services;

use App\Models\BorrowIssue;
use App\Models\BorrowIssueItem;
use App\Models\BorrowRequest;
use App\Models\BorrowRequestItem;
use App\Models\MaterialAsset;
use App\Models\MaterialIncident;
use App\Models\Notification;
use App\Models\ReturnReceipt;
use App\Models\ReturnReceiptItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class BorrowWorkflowService
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    /**
     * Create a new borrow request and reserve necessary inventory.
     *
     * @param  array<int, array{material_id: int, location_id?: int|null, requested_quantity: float, note?: string|null}>  $items
     */
    public function createRequest(
        int $requesterId,
        ?int $departmentId,
        int $warehouseId,
        array $items,
        ?string $purpose = null,
        ?string $expectedReturnAt = null
    ): BorrowRequest {
        if (empty($items)) {
            throw new RuntimeException('Phiếu mượn phải có ít nhất 1 vật tư.');
        }

        return DB::transaction(function () use (
            $requesterId,
            $departmentId,
            $warehouseId,
            $items,
            $purpose,
            $expectedReturnAt
        ) {
            $requestCode = 'REQ-'.now()->format('Ymd').'-'.strtoupper(Str::random(5));

            $borrowRequest = BorrowRequest::create([
                'request_code' => $requestCode,
                'requester_id' => $requesterId,
                'department_id' => $departmentId,
                'warehouse_id' => $warehouseId,
                'requested_at' => now(),
                'expected_return_at' => $expectedReturnAt,
                'purpose' => $purpose,
                'status' => 'PENDING',
            ]);

            foreach ($items as $item) {
                $locationId = isset($item['location_id']) && $item['location_id'] !== ''
                    ? (int) $item['location_id']
                    : null;

                BorrowRequestItem::create([
                    'borrow_request_id' => $borrowRequest->id,
                    'material_id' => $item['material_id'],
                    'location_id' => $locationId,
                    'requested_quantity' => $item['requested_quantity'],
                    'approved_quantity' => null,
                    'note' => $item['note'] ?? null,
                ]);

                // Reserve inventory to guarantee stock availability
                $this->inventoryService->reserveStock(
                    materialId: (int) $item['material_id'],
                    warehouseId: $warehouseId,
                    quantity: (float) $item['requested_quantity'],
                    locationId: $locationId
                );
            }

            AuditService::log(
                userId: $requesterId,
                action: 'CREATE_BORROW_REQUEST',
                entityType: 'BorrowRequest',
                entityId: $borrowRequest->id,
                newData: $borrowRequest->toArray()
            );

            return $borrowRequest->load(['items.material.unit', 'items.location']);
        });
    }

    /**
     * Approve a borrow request.
     * 
     *
     * @param  array<int, float>|null  $approvedQuantities  Map of [borrow_request_item_id => approved_quantity]
     */
    public function approveRequest(
        BorrowRequest $request,
        int $approverId,
        ?array $approvedQuantities = null
    ): BorrowRequest {
        if ($request->status !== 'PENDING') {
            throw new RuntimeException("Chỉ có thể duyệt yêu cầu ở trạng thái PENDING. Hiện tại: {$request->status}.");
        }

        return DB::transaction(function () use ($request, $approverId, $approvedQuantities) {
            $oldData = $request->toArray();

            foreach ($request->items as $item) {
                $approvedQty = $approvedQuantities[$item->id] ?? (float) $item->requested_quantity;
                $diff = (float) $item->requested_quantity - $approvedQty;

                if ($diff > 0) {
                    // Release excess reserved stock if approved less than requested
                    $this->inventoryService->releaseReservedStock(
                        materialId: $item->material_id,
                        warehouseId: $request->warehouse_id,
                        quantity: $diff,
                        locationId: $item->location_id ? (int) $item->location_id : null
                    );
                }

                $item->approved_quantity = $approvedQty;
                $item->save();
            }

            $request->status = 'APPROVED';
            $request->approved_by = $approverId;
            $request->approved_at = now();
            $request->save();

            Notification::create([
                'user_id' => $request->requester_id,
                'title' => "Phiếu yêu cầu {$request->request_code} đã được duyệt",
                'message' => 'Yêu cầu mượn vật tư của bạn đã được phê duyệt. Vui lòng liên hệ thủ kho để nhận vật tư.',
                'type' => 'BORROW_APPROVED',
                'reference_type' => 'BorrowRequest',
                'reference_id' => $request->id,
            ]);

            AuditService::log(
                userId: $approverId,
                action: 'APPROVE_BORROW_REQUEST',
                entityType: 'BorrowRequest',
                entityId: $request->id,
                oldData: $oldData,
                newData: $request->toArray()
            );

            return $request->load(['items.material.unit', 'items.location']);
        });
    }

    /**
     * Reject a borrow request and release all reserved stock.
     */
    public function rejectRequest(
        BorrowRequest $request,
        int $rejectorId,
        string $reason
    ): BorrowRequest {
        if ($request->status !== 'PENDING') {
            throw new RuntimeException("Chỉ có thể từ chối yêu cầu ở trạng thái PENDING. Hiện tại: {$request->status}.");
        }

        return DB::transaction(function () use ($request, $rejectorId, $reason) {
            $oldData = $request->toArray();

            // Release all reserved stock
            foreach ($request->items as $item) {
                $this->inventoryService->releaseReservedStock(
                    materialId: $item->material_id,
                    warehouseId: $request->warehouse_id,
                    quantity: (float) $item->requested_quantity,
                    locationId: $item->location_id ? (int) $item->location_id : null
                );
            }

            $request->status = 'REJECTED';
            $request->rejected_by = $rejectorId;
            $request->rejected_at = now();
            $request->rejection_reason = $reason;
            $request->save();

            Notification::create([
                'user_id' => $request->requester_id,
                'title' => "Phiếu yêu cầu {$request->request_code} đã bị từ chối",
                'message' => "Lý do: {$reason}",
                'type' => 'BORROW_REJECTED',
                'reference_type' => 'BorrowRequest',
                'reference_id' => $request->id,
            ]);

            AuditService::log(
                userId: $rejectorId,
                action: 'REJECT_BORROW_REQUEST',
                entityType: 'BorrowRequest',
                entityId: $request->id,
                oldData: $oldData,
                newData: $request->toArray()
            );

            return $request;
        });
    }

    /**
     * Cancel a borrow request and release reserved stock.
     */
    public function cancelRequest(
        BorrowRequest $request,
        int $cancellerId,
        ?string $reason = null
    ): BorrowRequest {
        if ($request->status !== 'PENDING') {
            throw new RuntimeException("Chỉ có thể hủy yêu cầu ở trạng thái PENDING. Hiện tại: {$request->status}.");
        }

        return DB::transaction(function () use ($request, $cancellerId, $reason) {
            $oldData = $request->toArray();

            foreach ($request->items as $item) {
                $this->inventoryService->releaseReservedStock(
                    materialId: $item->material_id,
                    warehouseId: $request->warehouse_id,
                    quantity: (float) $item->requested_quantity,
                    locationId: $item->location_id ? (int) $item->location_id : null
                );
            }

            $request->status = 'CANCELLED';
            $request->rejected_by = $cancellerId;
            $request->rejected_at = now();
            $request->rejection_reason = $reason ?? 'Người dùng hủy yêu cầu.';
            $request->save();

            AuditService::log(
                userId: $cancellerId,
                action: 'CANCEL_BORROW_REQUEST',
                entityType: 'BorrowRequest',
                entityId: $request->id,
                oldData: $oldData,
                newData: $request->toArray()
            );

            return $request->load(['items.material.unit', 'items.location']);
        });
    }

    /**
     * Deliver/Issue materials to the requester.
     *
     * @param  array<int, array{material_id: int, asset_id?: int|null, location_id?: int|null, quantity: float, condition_status?: string|null, note?: string|null}>  $issueItems
     */
    public function issueMaterials(
        BorrowRequest $request,
        int $issuedBy,
        array $issueItems,
        ?string $note = null
    ): BorrowIssue {
        if (! in_array($request->status, ['APPROVED', 'PENDING'])) {
            throw new RuntimeException("Phiếu yêu cầu không ở trạng thái hợp lệ để xuất vật tư. Trạng thái: {$request->status}.");
        }

        return DB::transaction(function () use ($request, $issuedBy, $issueItems, $note) {
            $issueCode = 'ISS-'.now()->format('Ymd').'-'.strtoupper(Str::random(5));

            $borrowIssue = BorrowIssue::create([
                'issue_code' => $issueCode,
                'borrow_request_id' => $request->id,
                'issued_by' => $issuedBy,
                'issued_at' => now(),
                'status' => 'ISSUED',
                'note' => $note,
            ]);

            foreach ($issueItems as $item) {
                $borrowIssueItem = BorrowIssueItem::create([
                    'borrow_issue_id' => $borrowIssue->id,
                    'material_id' => $item['material_id'],
                    'asset_id' => $item['asset_id'] ?? null,
                    'quantity' => $item['quantity'],
                    'returned_quantity' => 0,
                    'condition_status' => $item['condition_status'] ?? 'GOOD',
                    'note' => $item['note'] ?? null,
                ]);

                // Update inventory balance and movement ledger
                $this->inventoryService->issueStock(
                    materialId: $item['material_id'],
                    warehouseId: $request->warehouse_id,
                    locationId: $item['location_id'] ?? null,
                    quantity: (float) $item['quantity'],
                    assetId: $item['asset_id'] ?? null,
                    performedBy: $issuedBy,
                    borrowIssueId: $borrowIssue->id,
                    note: $item['note'] ?? null
                );
            }

            $request->status = 'ISSUED';
            $request->save();

            Notification::create([
                'user_id' => $request->requester_id,
                'title' => "Vật tư đã được xuất giao theo phiếu {$issueCode}",
                'message' => 'Kho đã hoàn tất bàn giao vật tư cho yêu cầu của bạn.',
                'type' => 'BORROW_ISSUED',
                'reference_type' => 'BorrowIssue',
                'reference_id' => $borrowIssue->id,
            ]);

            AuditService::log(
                userId: $issuedBy,
                action: 'ISSUE_MATERIALS',
                entityType: 'BorrowIssue',
                entityId: $borrowIssue->id,
                newData: $borrowIssue->toArray()
            );

            return $borrowIssue->load('items.material', 'items.asset');
        });
    }

    /**
     * Process return of borrowed items (full or partial).
     *
     * @param  array<int, array{borrow_issue_item_id: int, quantity: float, condition_status: string, location_id?: int|null, note?: string|null}>  $returnItems
     */
    public function processReturn(
        BorrowIssue $issue,
        int $returnedBy,
        int $receivedBy,
        array $returnItems,
        ?string $note = null
    ): ReturnReceipt {
        if ($issue->status === 'COMPLETED' || $issue->status === 'RETURNED') {
            throw new RuntimeException('Phiếu xuất này đã được trả hoàn tất.');
        }

        return DB::transaction(function () use ($issue, $returnedBy, $receivedBy, $returnItems, $note) {
            $returnCode = 'RET-'.now()->format('Ymd').'-'.strtoupper(Str::random(5));

            $returnReceipt = ReturnReceipt::create([
                'return_code' => $returnCode,
                'borrow_issue_id' => $issue->id,
                'returned_by' => $returnedBy,
                'received_by' => $receivedBy,
                'returned_at' => now(),
                'status' => 'COMPLETED',
                'note' => $note,
            ]);

            foreach ($returnItems as $item) {
                $issueItem = BorrowIssueItem::lockForUpdate()->findOrFail($item['borrow_issue_item_id']);
                $qtyToReturn = (float) $item['quantity'];

                if ($qtyToReturn > $issueItem->remaining_quantity) {
                    throw new RuntimeException("Số lượng trả ({$qtyToReturn}) vượt quá số lượng còn lại ({$issueItem->remaining_quantity}) của vật tư #{$issueItem->material_id}.");
                }

                $issueItem->returned_quantity += $qtyToReturn;
                $issueItem->save();

                ReturnReceiptItem::create([
                    'return_receipt_id' => $returnReceipt->id,
                    'borrow_issue_item_id' => $issueItem->id,
                    'material_id' => $issueItem->material_id,
                    'asset_id' => $issueItem->asset_id,
                    'quantity' => $qtyToReturn,
                    'condition_status' => $item['condition_status'],
                    'note' => $item['note'] ?? null,
                ]);

                // Return stock to inventory
                $this->inventoryService->returnStock(
                    materialId: $issueItem->material_id,
                    warehouseId: $issue->borrowRequest->warehouse_id,
                    locationId: $item['location_id'] ?? null,
                    quantity: $qtyToReturn,
                    assetId: $issueItem->asset_id,
                    conditionStatus: $item['condition_status'],
                    performedBy: $receivedBy,
                    returnReceiptId: $returnReceipt->id,
                    note: $item['note'] ?? null
                );
            }

            // Check if all items in this issue have been completely returned
            $allReturned = $issue->items()->get()->every(fn (BorrowIssueItem $it) => $it->returned_quantity >= $it->quantity);

            $newStatus = $allReturned ? 'RETURNED' : 'PARTIALLY_RETURNED';
            $issue->status = $newStatus;
            $issue->save();

            $request = $issue->borrowRequest;
            $request->status = $newStatus;
            $request->save();

            AuditService::log(
                userId: $receivedBy,
                action: 'RETURN_MATERIALS',
                entityType: 'ReturnReceipt',
                entityId: $returnReceipt->id,
                newData: $returnReceipt->toArray()
            );

            return $returnReceipt->load('items.material', 'items.asset');
        });
    }

    /**
     * Record a material incident (damaged, lost, broken).
     */
    public function recordIncident(
        int $materialId,
        ?int $assetId,
        ?int $borrowIssueItemId,
        string $incidentType,
        string $description,
        ?float $estimatedCost,
        ?float $compensationAmount,
        int $reportedBy
    ): MaterialIncident {
        return DB::transaction(function () use (
            $materialId,
            $assetId,
            $borrowIssueItemId,
            $incidentType,
            $description,
            $estimatedCost,
            $compensationAmount,
            $reportedBy
        ) {
            $incident = MaterialIncident::create([
                'material_id' => $materialId,
                'asset_id' => $assetId,
                'borrow_issue_item_id' => $borrowIssueItemId,
                'incident_type' => $incidentType,
                'description' => $description,
                'estimated_cost' => $estimatedCost,
                'compensation_amount' => $compensationAmount,
                'status' => 'OPEN',
                'reported_by' => $reportedBy,
                'reported_at' => now(),
            ]);

            if ($assetId) {
                $asset = MaterialAsset::lockForUpdate()->find($assetId);
                if ($asset) {
                    $asset->status = ($incidentType === 'LOST') ? 'LOST' : 'DAMAGED';
                    $asset->condition_status = 'DAMAGED';
                    $asset->save();
                }
            }

            AuditService::log(
                userId: $reportedBy,
                action: 'REPORT_INCIDENT',
                entityType: 'MaterialIncident',
                entityId: $incident->id,
                newData: $incident->toArray()
            );

            return $incident;
        });
    }
}
