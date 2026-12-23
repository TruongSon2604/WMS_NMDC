<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Material;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MaterialController extends Controller
{
    /**
     * Display a listing of materials with inventory calculations.
     */
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Material::class);

        $query = Material::with(['category', 'unit', 'inventoryBalances'])
            ->when($request->query('search'), function ($q, $search) {
                $q->where(function ($sq) use ($search) {
                    $sq->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%");
                });
            })
            ->when($request->query('category_id'), fn ($q, $v) => $q->where('category_id', $v))
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v));

        $materials = $query->paginate((int) $request->query('per_page', 15));

        // Append computed stock attributes
        $materials->getCollection()->transform(function (Material $material) {
            $material->total_physical = $material->total_physical_quantity;
            $material->total_available = $material->total_available_quantity;

            return $material;
        });

        return response()->json($materials);
    }

    /**
     * Display detailed material info including assets and balances per warehouse.
     */
    public function show(int $id): JsonResponse
    {
        $material = Material::with([
            'category',
            'unit',
            'assets.warehouse',
            'assets.location',
            'inventoryBalances.warehouse',
            'inventoryBalances.location',
        ])->findOrFail($id);

        $this->authorize('view', $material);

        $material->total_physical = $material->total_physical_quantity;
        $material->total_available = $material->total_available_quantity;

        return response()->json($material);
    }

    /**
     * Store a newly created material.
     */
    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Material::class);

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:100', 'unique:materials,code'],
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'integer', 'exists:material_categories,id'],
            'unit_id' => ['required', 'integer', 'exists:material_units,id'],
            'description' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'min_stock' => ['nullable', 'numeric', 'gte:0'],
            'track_serial' => ['nullable', 'boolean'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $material = Material::create($validated);

        return response()->json([
            'message' => 'Tạo vật tư thành công.',
            'material' => $material->load(['category', 'unit']),
        ], 201);
    }

    /**
     * Update an existing material.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $material = Material::findOrFail($id);
        $this->authorize('update', $material);

        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:100', 'unique:materials,code,'.$material->id],
            'name' => ['sometimes', 'string', 'max:255'],
            'category_id' => ['sometimes', 'integer', 'exists:material_categories,id'],
            'unit_id' => ['sometimes', 'integer', 'exists:material_units,id'],
            'description' => ['nullable', 'string'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'min_stock' => ['nullable', 'numeric', 'gte:0'],
            'track_serial' => ['nullable', 'boolean'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $material->update($validated);

        return response()->json([
            'message' => 'Cập nhật vật tư thành công.',
            'material' => $material->load(['category', 'unit']),
        ]);
    }

    /**
     * Remove the specified material (Soft Delete).
     */
    public function destroy(int $id): JsonResponse
    {
        $material = Material::findOrFail($id);
        $this->authorize('delete', $material);
        $material->delete();

        return response()->json([
            'message' => 'Đã xóa vật tư thành công.',
        ]);
    }
}
