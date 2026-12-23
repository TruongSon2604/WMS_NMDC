<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    /**
     * List audit logs with filters and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $logs = AuditLog::with('user:id,username,full_name')
            ->when($request->query('action'), fn ($q, $v) => $q->where('action', $v))
            ->when($request->query('entity_type'), fn ($q, $v) => $q->where('entity_type', $v))
            ->when($request->query('user_id'), fn ($q, $v) => $q->where('user_id', $v))
            ->when($request->query('from_date'), fn ($q, $v) => $q->whereDate('created_at', '>=', $v))
            ->when($request->query('to_date'), fn ($q, $v) => $q->whereDate('created_at', '<=', $v))
            ->latest('created_at')
            ->paginate((int) $request->query('per_page', 25));

        return response()->json($logs);
    }
}
