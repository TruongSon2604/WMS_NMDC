<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Incident\ReportIncidentRequest;
use App\Models\MaterialIncident;
use App\Services\BorrowWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IncidentController extends Controller
{
    public function __construct(
        protected BorrowWorkflowService $workflowService
    ) {}

    /**
     * List all material incidents.
     */
    public function index(Request $request): JsonResponse
    {
        $incidents = MaterialIncident::with(['material.unit', 'asset', 'reportedBy', 'resolvedBy'])
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->when($request->query('incident_type'), fn ($q, $v) => $q->where('incident_type', $v))
            ->when($request->query('material_id'), fn ($q, $v) => $q->where('material_id', $v))
            ->latest('reported_at')
            ->paginate((int) $request->query('per_page', 15));

        return response()->json($incidents);
    }

    /**
     * Report a material incident.
     */
    public function store(ReportIncidentRequest $request): JsonResponse
    {
        $incident = $this->workflowService->recordIncident(
            materialId: (int) $request->input('material_id'),
            assetId: $request->input('asset_id') ? (int) $request->input('asset_id') : null,
            borrowIssueItemId: $request->input('borrow_issue_item_id') ? (int) $request->input('borrow_issue_item_id') : null,
            incidentType: $request->input('incident_type'),
            description: $request->input('description'),
            estimatedCost: $request->input('estimated_cost') ? (float) $request->input('estimated_cost') : null,
            compensationAmount: $request->input('compensation_amount') ? (float) $request->input('compensation_amount') : null,
            reportedBy: $request->user()->id
        );

        return response()->json([
            'message' => 'Ghi nhận sự cố thành công.',
            'incident' => $incident->load(['material', 'asset', 'reportedBy']),
        ], 201);
    }

    /**
     * Mark an incident as resolved.
     */
    public function resolve(Request $request, int $id): JsonResponse
    {
        $incident = MaterialIncident::findOrFail($id);

        $incident->status = 'RESOLVED';
        $incident->resolved_by = $request->user()->id;
        $incident->resolved_at = now();
        $incident->save();

        return response()->json([
            'message' => 'Đã xử lý sự cố thành công.',
            'incident' => $incident->load(['material', 'asset', 'resolvedBy']),
        ]);
    }
}
