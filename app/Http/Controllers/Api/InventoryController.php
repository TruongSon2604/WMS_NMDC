<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\ImportStockRequest;
use App\Models\InventoryBalance;
use App\Models\MaterialMovement;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    /**
     * Get inventory balances per warehouse and location.
     */
    public function balances(Request $request): JsonResponse
    {
        $balances = InventoryBalance::with(['material.unit', 'warehouse', 'location'])
            ->when($request->query('warehouse_id'), fn ($q, $v) => $q->where('warehouse_id', $v))
            ->when($request->query('material_id'), fn ($q, $v) => $q->where('material_id', $v))
            ->when($request->query('location_id'), fn ($q, $v) => $q->where('location_id', $v))
            ->where(function ($q) {
            $q->where('quantity', '>', 0)
              ->orWhere('reserved_quantity', '>', 0)
              ->orWhere('borrowed_quantity', '>', 0);
        })
            ->paginate((int) $request->query('per_page', 20));

        $balances->getCollection()->transform(function (InventoryBalance $b) {
            $b->available_quantity = $b->available_quantity;

            return $b;
        });

        return response()->json($balances);
    }

    /**
     * Inbound / Import stock into warehouse.
     */
    public function import(ImportStockRequest $request): JsonResponse
    {
        $balance = $this->inventoryService->importStock(
            materialId: (int) $request->input('material_id'),
            warehouseId: (int) $request->input('warehouse_id'),
            locationId: $request->input('location_id') ? (int) $request->input('location_id') : null,
            quantity: (float) $request->input('quantity'),
            performedBy: $request->user()->id,
            note: $request->input('note')
        );

        return response()->json([
            'message' => 'Nhập kho thành công.',
            'balance' => $balance->load(['material', 'warehouse', 'location']),
        ]);
    }

    /**
     * Get material movement ledger (audit trail).
     */
    public function movements(Request $request): JsonResponse
    {
        $movements = MaterialMovement::with(['material.unit', 'asset', 'warehouse', 'location', 'performedBy'])
            ->when($request->query('material_id'), fn ($q, $v) => $q->where('material_id', $v))
            ->when($request->query('warehouse_id'), fn ($q, $v) => $q->where('warehouse_id', $v))
            ->when($request->query('movement_type'), fn ($q, $v) => $q->where('movement_type', $v))
            ->when($request->query('performed_by'), fn ($q, $v) => $q->where('performed_by', $v))
            ->when($request->query('from_date'), fn ($q, $v) => $q->whereDate('occurred_at', '>=', $v))
            ->when($request->query('to_date'), fn ($q, $v) => $q->whereDate('occurred_at', '<=', $v))
            ->latest('occurred_at')
            ->paginate((int) $request->query('per_page', 25));

        return response()->json($movements);
    }

    /**
     * Transfer stock between warehouses / locations.
     */
    public function transfer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'material_id' => ['required', 'integer', 'exists:materials,id'],
            'from_warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'from_location_id' => ['nullable', 'integer', 'exists:warehouse_locations,id'],
            'to_warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'to_location_id' => ['nullable', 'integer', 'exists:warehouse_locations,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

    try {
        $result = $this->inventoryService->transferStock(
            materialId: (int) $validated['material_id'],
            fromWarehouseId: (int) $validated['from_warehouse_id'],
            fromLocationId: !empty($validated['from_location_id']) ? (int) $validated['from_location_id'] : null,
            toWarehouseId: (int) $validated['to_warehouse_id'],
            toLocationId: !empty($validated['to_location_id']) ? (int) $validated['to_location_id'] : null,
            quantity: (float) $validated['quantity'],
            performedBy: $request->user()->id,
            note: $validated['note'] ?? null
        );

        return response()->json([
            'message' => 'Điều chuyển vật tư thành công.',
            'transfer' => $result,
        ]);
        } catch (\RuntimeException $e) {
        return response()->json([
            'success' => false,
            'message' => $e->getMessage(),
        ], 422);
    }
    }

    /**
     * Adjust inventory stock after inventory count / discrepancy check.
     */
    public function adjust(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'material_id' => ['required', 'integer', 'exists:materials,id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'location_id' => ['nullable', 'integer', 'exists:warehouse_locations,id'],
            'actual_quantity' => ['required', 'numeric', 'gte:0'],
            'reason' => ['required', 'string', 'max:100'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $balance = $this->inventoryService->adjustStock(
            materialId: (int) $validated['material_id'],
            warehouseId: (int) $validated['warehouse_id'],
            locationId: !empty($validated['location_id']) ? (int) $validated['location_id'] : null,
            actualQuantity: (float) $validated['actual_quantity'],
            reason: $validated['reason'],
            performedBy: $request->user()->id,
            note: $validated['note'] ?? null
        );

        return response()->json([
            'message' => 'Điều chỉnh kiểm kê tồn kho thành công.',
            'balance' => $balance,
        ]);
    }

    /**
     * Get low stock warning list.
     */
    public function lowStock(Request $request): JsonResponse
    {
        $materials = \App\Models\Material::where('min_stock', '>', 0)
            ->with(['category', 'unit', 'inventoryBalances.warehouse'])
            ->get()
            ->map(function ($material) {
                $material->total_physical = $material->total_physical_quantity;
                $material->total_available = $material->total_available_quantity;
                $material->deficit = max(0, $material->min_stock - $material->total_physical);

                return $material;
            })
            ->filter(fn ($m) => $m->total_physical <= $m->min_stock)
            ->values();

        return response()->json([
            'total_low_stock' => $materials->count(),
            'items' => $materials,
        ]);
    }

    /**
     * Get inventory totals by warehouse.
     */
    public function summary(): JsonResponse
    {
        $warehouses = \App\Models\Warehouse::withCount('locations')->get()->map(function ($wh) {
            $balances = InventoryBalance::where('warehouse_id', $wh->id)->get();
            $totalQty = $balances->sum('quantity');
            $totalReserved = $balances->sum('reserved_quantity');
            $totalBorrowed = $balances->sum('borrowed_quantity');
            $totalAvailable = $balances->sum(fn ($b) => max(0, $b->quantity - $b->reserved_quantity));

            return [
                'warehouse_id' => $wh->id,
                'code' => $wh->code,
                'name' => $wh->name,
                'locations_count' => $wh->locations_count,
                'total_quantity' => (float) $totalQty,
                'total_reserved' => (float) $totalReserved,
                'total_borrowed' => (float) $totalBorrowed,
                'total_available' => (float) $totalAvailable,
            ];
        });

        return response()->json($warehouses);
    }
}
