<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Borrow\ApproveBorrowRequest;
use App\Http\Requests\Borrow\CreateBorrowRequest;
use App\Http\Requests\Borrow\IssueBorrowRequest;
use App\Http\Requests\Borrow\RejectBorrowRequest;
use App\Http\Requests\Borrow\ReturnBorrowRequest;
use App\Models\BorrowIssue;
use App\Models\BorrowRequest;
use App\Models\ReturnReceipt;
use App\Services\BorrowWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BorrowWorkflowController extends Controller
{
    public function __construct(
        protected BorrowWorkflowService $workflowService
    ) {}

    /**
     * List borrow requests.
     */
    public function listRequests(Request $request): JsonResponse
    {
        $this->authorize('viewAny', BorrowRequest::class);

        $requests = BorrowRequest::with(['requester', 'department', 'warehouse', 'items.material.unit', 'items.location'])
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->when($request->query('warehouse_id'), fn ($q, $v) => $q->where('warehouse_id', $v))
            ->when($request->query('requester_id'), fn ($q, $v) => $q->where('requester_id', $v))
            ->latest('requested_at')
            ->paginate((int) $request->query('per_page', 15));

        return response()->json($requests);
    }

    /**
     * Create a new borrow request.
     */
    public function createRequest(CreateBorrowRequest $request): JsonResponse
    {
        $this->authorize('create', BorrowRequest::class);

        $user = $request->user();

        $borrowRequest = $this->workflowService->createRequest(
            requesterId: $user->id,
            departmentId: $request->input('department_id', $user->department_id),
            warehouseId: (int) $request->input('warehouse_id'),
            items: $request->input('items'),
            purpose: $request->input('purpose'),
            expectedReturnAt: $request->input('expected_return_at')
        );

        return response()->json([
            'message' => 'Tạo yêu cầu mượn thành công. Đã giữ chỗ tồn kho khả dụng.',
            'request' => $borrowRequest,
        ], 201);
    }

    /**
     * Show detailed request info.
     */
    public function showRequest(int $id): JsonResponse
    {
        $borrowRequest = BorrowRequest::with([
            'requester',
            'department',
            'warehouse',
            'approvedBy',
            'rejectedBy',
            'items.material.unit',
            'items.location',
            'issues.items.material',
            'issues.items.asset',
            'issues.issuedBy',
        ])->findOrFail($id);

        $this->authorize('view', $borrowRequest);

        return response()->json($borrowRequest);
    }

    /**
     * Approve a borrow request.
     */
    public function approveRequest(ApproveBorrowRequest $request, int $id): JsonResponse
    {
        $borrowRequest = BorrowRequest::with('items')->findOrFail($id);
        $this->authorize('approve', $borrowRequest);

        $updated = $this->workflowService->approveRequest(
            request: $borrowRequest,
            approverId: $request->user()->id,
            approvedQuantities: $request->input('approved_quantities')
        );

        return response()->json([
            'message' => 'Phê duyệt yêu cầu thành công.',
            'request' => $updated,
        ]);
    }

    /**
     * Reject a borrow request.
     */
    public function rejectRequest(RejectBorrowRequest $request, int $id): JsonResponse
    {
        $borrowRequest = BorrowRequest::with('items')->findOrFail($id);
        $this->authorize('reject', $borrowRequest);

        $updated = $this->workflowService->rejectRequest(
            request: $borrowRequest,
            rejectorId: $request->user()->id,
            reason: $request->input('reason')
        );

        return response()->json([
            'message' => 'Đã từ chối yêu cầu mượn và hoàn trả tồn kho dự lưu.',
            'request' => $updated,
        ]);
    }

    /**
     * Cancel a pending borrow request.
     */
    public function cancelRequest(Request $request, int $id): JsonResponse
    {
        $borrowRequest = BorrowRequest::with('items')->findOrFail($id);
        $this->authorize('cancel', $borrowRequest);

        // Requester or admin can cancel
        $user = $request->user();
        $isAdmin = $user->roles->contains(fn ($r) => in_array($r->code, ['ADMIN', 'MANAGER'], true));
        if ($borrowRequest->requester_id !== $user->id && ! $isAdmin) {
            return response()->json([
                'message' => 'Bạn không có quyền hủy yêu cầu của người khác.',
            ], 403);
        }

        $updated = $this->workflowService->cancelRequest(
            request: $borrowRequest,
            cancellerId: $user->id,
            reason: $request->input('reason')
        );

        return response()->json([
            'message' => 'Đã hủy yêu cầu mượn thành công và hoàn trả tồn kho giữ chỗ.',
            'request' => $updated,
        ]);
    }

    /**
     * Warehouse keeper issues materials to requester.
     */
    public function issueMaterials(IssueBorrowRequest $request, int $id): JsonResponse
    {
        $borrowRequest = BorrowRequest::findOrFail($id);
        $this->authorize('issue', $borrowRequest);

        $issue = $this->workflowService->issueMaterials(
            request: $borrowRequest,
            issuedBy: $request->user()->id,
            issueItems: $request->input('items'),
            note: $request->input('note')
        );

        return response()->json([
            'message' => 'Xuất kho và bàn giao vật tư thành công.',
            'issue' => $issue,
        ], 201);
    }

    /**
     * List all borrow issues (actual outbound deliveries).
     */
    public function listIssues(Request $request): JsonResponse
    {
        $issues = BorrowIssue::with([
            'borrowRequest.requester',
            'borrowRequest.warehouse',
            'issuedBy',
            'items.material.unit',
            'items.asset',
        ])
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->latest('issued_at')
            ->paginate((int) $request->query('per_page', 15));

        // Append computed remaining quantity
        $issues->getCollection()->each(function (BorrowIssue $issue) {
            $issue->items->each(function ($item) {
                $item->remaining_quantity = $item->remaining_quantity;
                $item->is_fully_returned = $item->is_fully_returned;
            });
        });

        return response()->json($issues);
    }

    /**
     * Process return of borrowed items.
     */
    public function processReturn(ReturnBorrowRequest $request, int $issueId): JsonResponse
    {
        $issue = BorrowIssue::with('borrowRequest')->findOrFail($issueId);
        $this->authorize('return', $issue->borrowRequest);

        $receipt = $this->workflowService->processReturn(
            issue: $issue,
            returnedBy: $issue->borrowRequest->requester_id,
            receivedBy: $request->user()->id,
            returnItems: $request->input('items'),
            note: $request->input('note')
        );

        return response()->json([
            'message' => 'Tiếp nhận trả vật tư thành công.',
            'receipt' => $receipt,
        ], 201);
    }

    /**
     * List all return receipts.
     */
    public function listReturns(Request $request): JsonResponse
    {
        $returns = ReturnReceipt::with([
            'borrowIssue.borrowRequest',
            'returnedBy',
            'receivedBy',
            'items.material.unit',
            'items.asset',
        ])
            ->latest('returned_at')
            ->paginate((int) $request->query('per_page', 15));

        return response()->json($returns);
    }

    /**
     * Show detailed borrow issue.
     */
    public function showIssue(int $id): JsonResponse
    {
        $issue = BorrowIssue::with([
            'borrowRequest.requester',
            'borrowRequest.department',
            'borrowRequest.warehouse',
            'issuedBy',
            'items.material.unit',
            'items.asset',
            'returnReceipts.items',
            'returnReceipts.returnedBy',
            'returnReceipts.receivedBy',
        ])->findOrFail($id);

        $issue->items->each(function ($item) {
            $item->remaining_quantity = $item->remaining_quantity;
            $item->is_fully_returned = $item->is_fully_returned;
        });

        return response()->json($issue);
    }

    /**
     * Show detailed return receipt.
     */
    public function showReturn(int $id): JsonResponse
    {
        $return = ReturnReceipt::with([
            'borrowIssue.borrowRequest',
            'returnedBy',
            'receivedBy',
            'items.material.unit',
            'items.asset',
            'items.borrowIssueItem',
        ])->findOrFail($id);

        return response()->json($return);
    }
}
