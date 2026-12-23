<?php

namespace App\Services;

use App\Models\InventoryBalance;
use App\Models\Material;
use App\Models\MaterialAsset;
use App\Models\MaterialMovement;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class InventoryService
{
    /**
     * Import materials into inventory.
     */
    public function importStock(
        int $materialId,
        int $warehouseId,
        ?int $locationId,
        float $quantity,
        int $performedBy,
        ?string $note = null
    ): InventoryBalance {
        if ($quantity <= 0) {
            throw new InvalidArgumentException('Số lượng nhập kho phải lớn hơn 0.');
        }

        return DB::transaction(function () use ($materialId, $warehouseId, $locationId, $quantity, $performedBy, $note) {
            $query = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $warehouseId)
                ->lockForUpdate();

            if ($locationId) {
                $query->where('location_id', $locationId);
            }

            $balance = $query->first();

            if (! $balance) {
                $balance = InventoryBalance::create([
                    'material_id' => $materialId,
                    'warehouse_id' => $warehouseId,
                    'location_id' => $locationId,
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'borrowed_quantity' => 0,
                    'version' => 0,
                ]);
            }

            $balance->quantity += $quantity;
            $balance->version += 1;
            $balance->save();

            MaterialMovement::create([
                'material_id' => $materialId,
                'warehouse_id' => $warehouseId,
                'location_id' => $locationId,
                'movement_type' => 'IMPORT',
                'quantity' => $quantity,
                'reference_type' => 'IMPORT_MANUAL',
                'reference_id' => null,
                'performed_by' => $performedBy,
                'occurred_at' => now(),
                'note' => $note,
            ]);

            return $balance;
        });
    }

    /**
     * Reserve inventory when a borrow request is created or approved.
     */
    public function reserveStock(int $materialId, int $warehouseId, float $quantity): void
    {
        if ($quantity <= 0) {
            return;
        }

        DB::transaction(function () use ($materialId, $warehouseId, $quantity) {
            $balances = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $warehouseId)
                ->lockForUpdate()
                ->get();

            $totalAvailable = $balances->sum(function (InventoryBalance $b) {
                return max(0, $b->quantity - $b->reserved_quantity);
            });

            if ($totalAvailable < $quantity) {
                $material = Material::find($materialId);
                $name = $material ? $material->name : "ID #{$materialId}";
                throw new RuntimeException("Không đủ tồn kho khả dụng cho vật tư '{$name}'. Cần: {$quantity}, Khả dụng: {$totalAvailable}.");
            }

            $remainingToReserve = $quantity;
            foreach ($balances as $balance) {
                $availableHere = max(0, $balance->quantity - $balance->reserved_quantity);
                if ($availableHere <= 0) {
                    continue;
                }

                $allocate = min($availableHere, $remainingToReserve);
                $balance->reserved_quantity += $allocate;
                $balance->version += 1;
                $balance->save();

                $remainingToReserve -= $allocate;
                if ($remainingToReserve <= 0) {
                    break;
                }
            }
        });
    }

    /**
     * Release reserved inventory (e.g. When a request is rejected or canceled).
     */
    public function releaseReservedStock(int $materialId, int $warehouseId, float $quantity): void
    {
        if ($quantity <= 0) {
            return;
        }

        DB::transaction(function () use ($materialId, $warehouseId, $quantity) {
            $balances = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $warehouseId)
                ->where('reserved_quantity', '>', 0)
                ->lockForUpdate()
                ->get();

            $remainingToRelease = $quantity;
            foreach ($balances as $balance) {
                $release = min($balance->reserved_quantity, $remainingToRelease);
                $balance->reserved_quantity -= $release;
                $balance->version += 1;
                $balance->save();

                $remainingToRelease -= $release;
                if ($remainingToRelease <= 0) {
                    break;
                }
            }
        });
    }

    /**
     * Issue items from inventory when the warehouse keeper delivers materials.
     */
    public function issueStock(
        int $materialId,
        int $warehouseId,
        ?int $locationId,
        float $quantity,
        ?int $assetId,
        int $performedBy,
        int $borrowIssueId,
        ?string $note = null
    ): void {
        DB::transaction(function () use (
            $materialId,
            $warehouseId,
            $locationId,
            $quantity,
            $assetId,
            $performedBy,
            $borrowIssueId,
            $note
        ) {
            $balance = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $warehouseId)
                ->when($locationId, fn ($q) => $q->where('location_id', $locationId))
                ->lockForUpdate()
                ->first();
            $balances = InventoryBalance::where('material_id', $materialId)
    ->where('warehouse_id', $warehouseId)
    ->when($locationId, fn ($q) => $q->where('location_id', $locationId))
    ->lockForUpdate()
    ->get();

\Log::info('Kiểm tra tồn kho xuất hàng', [
    'material_id' => $materialId,
    'warehouse_id' => $warehouseId,
    'location_id' => $locationId,
    'requested_quantity' => $quantity,

    // Tổng số dòng
    'total_rows' => $balances->count(),

    // Tổng số lượng tồn
    'total_quantity' => $balances->sum('quantity'),

    // Chi tiết từng dòng
    'records' => $balances->map(fn ($item) => [
        'id' => $item->id,
        'location_id' => $item->location_id,
        'quantity' => $item->quantity,
    ])->toArray(),
]);

$balance = $balances->first();
            

            if (! $balance || $balance->quantity < $quantity) {
                throw new RuntimeException('Số lượng tồn kho thực tế không đủ để xuất kho.');
            }

            // Deduct from reserved (if reserved) and physical quantity, move to borrowed
            $reservedDeduction = min($balance->reserved_quantity, $quantity);
            $balance->reserved_quantity -= $reservedDeduction;
            $balance->quantity -= $quantity;
            $balance->borrowed_quantity += $quantity;
            $balance->version += 1;
            $balance->save();

            // If this item is a serialized asset, update asset status
            if ($assetId) {
                $asset = MaterialAsset::lockForUpdate()->find($assetId);
                if (! $asset || $asset->status !== 'AVAILABLE') {
                    throw new RuntimeException("Tài sản mã #{$assetId} không ở trạng thái sẵn sàng để xuất mượn.");
                }
                $asset->status = 'BORROWED';
                $asset->save();
            }

            // Record Movement
            MaterialMovement::create([
                'material_id' => $materialId,
                'asset_id' => $assetId,
                'warehouse_id' => $warehouseId,
                'location_id' => $locationId,
                'movement_type' => 'BORROW',
                'quantity' => -$quantity,
                'reference_type' => 'BorrowIssue',
                'reference_id' => $borrowIssueId,
                'performed_by' => $performedBy,
                'occurred_at' => now(),
                'note' => $note,
            ]);
        });
    }

    /**
     * Return items back into inventory.
     */
    public function returnStock(
        int $materialId,
        int $warehouseId,
        ?int $locationId,
        float $quantity,
        ?int $assetId,
        string $conditionStatus,
        int $performedBy,
        int $returnReceiptId,
        ?string $note = null
    ): void {
        DB::transaction(function () use (
            $materialId,
            $warehouseId,
            $locationId,
            $quantity,
            $assetId,
            $conditionStatus,
            $performedBy,
            $returnReceiptId,
            $note
        ) {
            $balance = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $warehouseId)
                ->when($locationId, fn ($q) => $q->where('location_id', $locationId))
                ->lockForUpdate()
                ->first();

            if ($balance) {
                $borrowDeduction = min($balance->borrowed_quantity, $quantity);
                $balance->borrowed_quantity -= $borrowDeduction;

                // If condition is good or fair, add back to physical available stock
                if ($conditionStatus !== 'DAMAGED') {
                    $balance->quantity += $quantity;
                }

                $balance->version += 1;
                $balance->save();
            }

            if ($assetId) {
                $asset = MaterialAsset::lockForUpdate()->find($assetId);
                if ($asset) {
                    $asset->status = ($conditionStatus === 'DAMAGED') ? 'DAMAGED' : 'AVAILABLE';
                    $asset->condition_status = $conditionStatus;
                    $asset->save();
                }
            }

            MaterialMovement::create([
                'material_id' => $materialId,
                'asset_id' => $assetId,
                'warehouse_id' => $warehouseId,
                'location_id' => $locationId,
                'movement_type' => ($conditionStatus === 'DAMAGED') ? 'DAMAGE' : 'RETURN',
                'quantity' => $quantity,
                'reference_type' => 'ReturnReceipt',
                'reference_id' => $returnReceiptId,
                'performed_by' => $performedBy,
                'occurred_at' => now(),
                'note' => $note,
            ]);
        });
    }

    /**
     * Transfer materials between warehouses and locations.
     */
    public function transferStock(
        int $materialId,
        int $fromWarehouseId,
        ?int $fromLocationId,
        int $toWarehouseId,
        ?int $toLocationId,
        float $quantity,
        int $performedBy,
        ?string $note = null
    ): array {
        if ($quantity <= 0) {
            throw new InvalidArgumentException('Số lượng điều chuyển phải lớn hơn 0.');
        }

        if ($fromWarehouseId === $toWarehouseId && $fromLocationId === $toLocationId) {
            throw new InvalidArgumentException('Kho/vị trí đích phải khác kho/vị trí xuất phát.');
        }

        return DB::transaction(function () use (
            $materialId,
            $fromWarehouseId,
            $fromLocationId,
            $toWarehouseId,
            $toLocationId,
            $quantity,
            $performedBy,
            $note
        ) {
            $sourceQuery = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $fromWarehouseId)
                ->lockForUpdate();

            if ($fromLocationId) {
                $sourceQuery->where('location_id', $fromLocationId);
            }

            $source = $sourceQuery->orderByRaw('(quantity - reserved_quantity) DESC')->first();

            $available = $source ? ($source->quantity - $source->reserved_quantity) : 0;
            if ($available < $quantity) {
                throw new RuntimeException("Tồn kho khả dụng tại kho nguồn không đủ. Hiện có: {$available}, cần chuyển: {$quantity}.");
            }

            // Deduct from source
            $source->quantity -= $quantity;
            $source->version += 1;
            $source->save();

            // Add to destination
            $dest = InventoryBalance::lockForUpdate()->firstOrCreate(
                [
                    'material_id' => $materialId,
                    'warehouse_id' => $toWarehouseId,
                    'location_id' => $toLocationId,
                ],
                [
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'borrowed_quantity' => 0,
                    'version' => 0,
                ]
            );

            $dest->quantity += $quantity;
            $dest->version += 1;
            $dest->save();

            // Record Transfer movements
            MaterialMovement::create([
                'material_id' => $materialId,
                'warehouse_id' => $fromWarehouseId,
                'location_id' => $fromLocationId,
                'movement_type' => 'TRANSFER_OUT',
                'quantity' => -$quantity,
                'reference_type' => 'InventoryTransfer',
                'reference_id' => null,
                'performed_by' => $performedBy,
                'occurred_at' => now(),
                'note' => $note ? "Chuyển tới kho #{$toWarehouseId}: {$note}" : "Chuyển tới kho #{$toWarehouseId}",
            ]);

            MaterialMovement::create([
                'material_id' => $materialId,
                'warehouse_id' => $toWarehouseId,
                'location_id' => $toLocationId,
                'movement_type' => 'TRANSFER_IN',
                'quantity' => $quantity,
                'reference_type' => 'InventoryTransfer',
                'reference_id' => null,
                'performed_by' => $performedBy,
                'occurred_at' => now(),
                'note' => $note ? "Nhận từ kho #{$fromWarehouseId}: {$note}" : "Nhận từ kho #{$fromWarehouseId}",
            ]);

            AuditService::log(
                userId: $performedBy,
                action: 'TRANSFER_STOCK',
                entityType: 'InventoryBalance',
                entityId: $source->id,
                newData: [
                    'material_id' => $materialId,
                    'from_warehouse_id' => $fromWarehouseId,
                    'to_warehouse_id' => $toWarehouseId,
                    'quantity' => $quantity,
                ]
            );

            return [
                'source' => $source->fresh(['material', 'warehouse', 'location']),
                'destination' => $dest->fresh(['material', 'warehouse', 'location']),
            ];
        });
    }

    /**
     * Adjust stock after inventory audit / cycle counting.
     */
    public function adjustStock(
        int $materialId,
        int $warehouseId,
        ?int $locationId,
        float $actualQuantity,
        string $reason,
        int $performedBy,
        ?string $note = null
    ): InventoryBalance {
        if ($actualQuantity < 0) {
            throw new InvalidArgumentException('Số lượng tồn thực tế không được âm.');
        }

        return DB::transaction(function () use (
            $materialId,
            $warehouseId,
            $locationId,
            $actualQuantity,
            $reason,
            $performedBy,
            $note
        ) {
            $query = InventoryBalance::where('material_id', $materialId)
                ->where('warehouse_id', $warehouseId)
                ->lockForUpdate();

            if ($locationId) {
                $query->where('location_id', $locationId);
            }

            $balance = $query->first();

            if (! $balance) {
                $balance = InventoryBalance::create([
                    'material_id' => $materialId,
                    'warehouse_id' => $warehouseId,
                    'location_id' => $locationId,
                    'quantity' => 0,
                    'reserved_quantity' => 0,
                    'borrowed_quantity' => 0,
                    'version' => 0,
                ]);
            }

            $diff = $actualQuantity - $balance->quantity;
            if ($diff < 0 && abs($diff) > ($balance->quantity - $balance->reserved_quantity)) {
                throw new RuntimeException('Không thể điều chỉnh giảm số lượng tồn kho thấp hơn lượng đang được giữ chỗ (reserved).');
            }

            $oldQuantity = $balance->quantity;
            $balance->quantity = $actualQuantity;
            $balance->version += 1;
            $balance->save();

            MaterialMovement::create([
                'material_id' => $materialId,
                'warehouse_id' => $warehouseId,
                'location_id' => $locationId,
                'movement_type' => 'ADJUSTMENT',
                'quantity' => $diff,
                'reference_type' => 'InventoryAudit',
                'reference_id' => null,
                'performed_by' => $performedBy,
                'occurred_at' => now(),
                'note' => "[{$reason}] {$note} (Trước: {$oldQuantity}, Sau: {$actualQuantity})",
            ]);

            AuditService::log(
                userId: $performedBy,
                action: 'ADJUST_STOCK',
                entityType: 'InventoryBalance',
                entityId: $balance->id,
                oldData: ['quantity' => $oldQuantity],
                newData: ['quantity' => $actualQuantity, 'reason' => $reason]
            );

            return $balance->fresh(['material.unit', 'warehouse', 'location']);
        });
    }
}
