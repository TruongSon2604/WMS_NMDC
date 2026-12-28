<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\MaterialAsset;
use App\Models\MaterialCategory;
use App\Models\MaterialUnit;
use App\Models\Warehouse;
use App\Models\WarehouseLocation;
use App\Services\MasterDataImportService;
use Box\Spout\Reader\Common\Creator\ReaderEntityFactory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class MasterDataController extends Controller
{
    public function __construct(
        protected MasterDataImportService $importService
    ) {}

    /**
     * Get list of departments (tree structure).
     */
    public function departments(): JsonResponse
    {
        $departments = Department::whereNull('parent_id')
            ->with('children')
            ->get();

        return response()->json($departments);
    }

    /**
     * Get list of warehouses and their locations.
     */
    public function warehouses(): JsonResponse
    {
        $warehouses = Warehouse::with('locations')->get();

        return response()->json($warehouses);
    }

    /**
     * Get list of material categories.
     */
    public function categories(): JsonResponse
    {
        $categories = MaterialCategory::whereNull('parent_id')
            ->with('children')
            ->get();

        return response()->json($categories);
    }

    /**
     * Get list of material units.
     */
    public function units(): JsonResponse
    {
        $units = MaterialUnit::all();

        return response()->json($units);
    }

    /**
     * Import departments from a JSON array or CSV/JSON file.
     */
    public function importDepartments(Request $request): JsonResponse
    {
        $items = $this->resolveImportItems($request);

        try {
            $summary = $this->importService->importDepartments($items, $request->user()?->id);

            return response()->json([
                'message' => 'Import phòng ban thành công.',
                'summary' => $summary,
            ]);
        } catch (\Throwable $th) {
            throw ValidationException::withMessages([
                'items' => [$th->getMessage()],
            ]);
        }
    }

    /**
     * Import warehouses from a JSON array or CSV/JSON file.
     */
    public function importWarehouses(Request $request): JsonResponse
    {
        $items = $this->resolveImportItems($request);

        try {
            $summary = $this->importService->importWarehouses($items, $request->user()?->id);

            return response()->json([
                'message' => 'Import kho thành công.',
                'summary' => $summary,
            ]);
        } catch (\Throwable $th) {
            throw ValidationException::withMessages([
                'items' => [$th->getMessage()],
            ]);
        }
    }

    /**
     * Import material categories from a JSON array or CSV/JSON file.
     */
    public function importCategories(Request $request): JsonResponse
    {
        $items = $this->resolveImportItems($request);

        try {
            $summary = $this->importService->importCategories($items, $request->user()?->id);

            return response()->json([
                'message' => 'Import nhóm vật tư thành công.',
                'summary' => $summary,
            ]);
        } catch (\Throwable $th) {
            throw ValidationException::withMessages([
                'items' => [$th->getMessage()],
            ]);
        }
    }

    /**
     * Import material units from a JSON array or CSV/JSON file.
     */
    public function importUnits(Request $request): JsonResponse
    {
        $items = $this->resolveImportItems($request);

        try {
            $summary = $this->importService->importUnits($items, $request->user()?->id);

            return response()->json([
                'message' => 'Import đơn vị vật tư thành công.',
                'summary' => $summary,
            ]);
        } catch (\Throwable $th) {
            throw ValidationException::withMessages([
                'items' => [$th->getMessage()],
            ]);
        }
    }

    /**
     * Get list of physical assets with filtering.
     */
    public function assets(Request $request): JsonResponse
    {
        $assets = MaterialAsset::with(['material', 'warehouse', 'location'])
            ->when($request->query('material_id'), fn ($q, $v) => $q->where('material_id', $v))
            ->when($request->query('warehouse_id'), fn ($q, $v) => $q->where('warehouse_id', $v))
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->paginate((int) $request->query('per_page', 20));

        return response()->json($assets);
    }

    // ==========================================
    // DEPARTMENT CRUD
    // ==========================================

    public function storeDepartment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:departments,code'],
            'name' => ['required', 'string', 'max:255'],
            'parent_id' => ['nullable', 'integer', 'exists:departments,id'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $department = Department::create($validated);

        return response()->json([
            'message' => 'Tạo phòng ban thành công.',
            'department' => $department,
        ], 201);
    }

    public function updateDepartment(Request $request, int $id): JsonResponse
    {
        $department = Department::findOrFail($id);

        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:50', 'unique:departments,code,'.$department->id],
            'name' => ['sometimes', 'string', 'max:255'],
            'parent_id' => ['nullable', 'integer', 'exists:departments,id'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $department->update($validated);

        return response()->json([
            'message' => 'Cập nhật phòng ban thành công.',
            'department' => $department,
        ]);
    }

    public function destroyDepartment(int $id): JsonResponse
    {
        $department = Department::findOrFail($id);
        $department->delete();

        return response()->json([
            'message' => 'Đã xóa phòng ban thành công.',
        ]);
    }

    // ==========================================
    // WAREHOUSE & LOCATION CRUD
    // ==========================================

    public function storeWarehouse(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:warehouses,code'],
            'name' => ['required', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $warehouse = Warehouse::create($validated);

        return response()->json([
            'message' => 'Tạo kho thành công.',
            'warehouse' => $warehouse,
        ], 201);
    }

    public function updateWarehouse(Request $request, int $id): JsonResponse
    {
        $warehouse = Warehouse::findOrFail($id);

        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:50', 'unique:warehouses,code,'.$warehouse->id],
            'name' => ['sometimes', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $warehouse->update($validated);

        return response()->json([
            'message' => 'Cập nhật kho thành công.',
            'warehouse' => $warehouse,
        ]);
    }

    public function destroyWarehouse(int $id): JsonResponse
    {
        $warehouse = Warehouse::findOrFail($id);
        $warehouse->delete();

        return response()->json([
            'message' => 'Đã xóa kho thành công.',
        ]);
    }

    public function warehouseLocations(int $warehouseId): JsonResponse
    {
        $locations = WarehouseLocation::where('warehouse_id', $warehouseId)->get();

        return response()->json($locations);
    }

    public function storeLocation(Request $request, int $warehouseId): JsonResponse
    {
        $warehouse = Warehouse::findOrFail($warehouseId);

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:100'],
            'name' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $exists = WarehouseLocation::where('warehouse_id', $warehouseId)
            ->where('code', $validated['code'])
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Mã vị trí đã tồn tại trong kho này.',
            ], 422);
        }

        $location = WarehouseLocation::create([
            'warehouse_id' => $warehouse->id,
            'code' => $validated['code'],
            'name' => $validated['name'] ?? null,
            'status' => $validated['status'] ?? 'ACTIVE',
        ]);

        return response()->json([
            'message' => 'Tạo vị trí kho thành công.',
            'location' => $location,
        ], 201);
    }

    public function updateLocation(Request $request, int $id): JsonResponse
    {
        $location = WarehouseLocation::findOrFail($id);

        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:100'],
            'name' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        if (isset($validated['code']) && $validated['code'] !== $location->code) {
            $exists = WarehouseLocation::where('warehouse_id', $location->warehouse_id)
                ->where('code', $validated['code'])
                ->where('id', '!=', $id)
                ->exists();

            if ($exists) {
                return response()->json([
                    'message' => 'Mã vị trí đã tồn tại trong kho này.',
                ], 422);
            }
        }

        $location->update($validated);

        return response()->json([
            'message' => 'Cập nhật vị trí kho thành công.',
            'location' => $location,
        ]);
    }

    public function destroyLocation(int $id): JsonResponse
    {
        $location = WarehouseLocation::findOrFail($id);
        $location->delete();

        return response()->json([
            'message' => 'Đã xóa vị trí kho thành công.',
        ]);
    }

    // ==========================================
    // CATEGORY CRUD
    // ==========================================

    public function storeCategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:material_categories,code'],
            'name' => ['required', 'string', 'max:255'],
            'parent_id' => ['nullable', 'integer', 'exists:material_categories,id'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $category = MaterialCategory::create($validated);

        return response()->json([
            'message' => 'Tạo nhóm vật tư thành công.',
            'category' => $category,
        ], 201);
    }

    public function updateCategory(Request $request, int $id): JsonResponse
    {
        $category = MaterialCategory::findOrFail($id);

        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:50', 'unique:material_categories,code,'.$category->id],
            'name' => ['sometimes', 'string', 'max:255'],
            'parent_id' => ['nullable', 'integer', 'exists:material_categories,id'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $category->update($validated);

        return response()->json([
            'message' => 'Cập nhật nhóm vật tư thành công.',
            'category' => $category,
        ]);
    }

    public function destroyCategory(int $id): JsonResponse
    {
        $category = MaterialCategory::findOrFail($id);
        $category->delete();

        return response()->json([
            'message' => 'Đã xóa nhóm vật tư thành công.',
        ]);
    }

    // ==========================================
    // UNIT CRUD
    // ==========================================

    public function storeUnit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:material_units,code'],
            'name' => ['required', 'string', 'max:100'],
        ]);

        $unit = MaterialUnit::create($validated);

        return response()->json([
            'message' => 'Tạo đơn vị vật tư thành công.',
            'unit' => $unit,
        ], 201);
    }

    public function updateUnit(Request $request, int $id): JsonResponse
    {
        $unit = MaterialUnit::findOrFail($id);

        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'max:30', 'unique:material_units,code,'.$unit->id],
            'name' => ['sometimes', 'string', 'max:100'],
        ]);

        $unit->update($validated);

        return response()->json([
            'message' => 'Cập nhật đơn vị vật tư thành công.',
            'unit' => $unit,
        ]);
    }

    public function destroyUnit(int $id): JsonResponse
    {
        $unit = MaterialUnit::findOrFail($id);
        $unit->delete();

        return response()->json([
            'message' => 'Đã xóa đơn vị vật tư thành công.',
        ]);
    }

    // ==========================================
    // ASSET CRUD
    // ==========================================

    public function storeAsset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'material_id' => ['required', 'integer', 'exists:materials,id'],
            'asset_code' => ['required', 'string', 'max:100', 'unique:material_assets,asset_code'],
            'serial_number' => ['nullable', 'string', 'max:255'],
            'warehouse_id' => ['nullable', 'integer', 'exists:warehouses,id'],
            'location_id' => ['nullable', 'integer', 'exists:warehouse_locations,id'],
            'status' => ['nullable', 'string', 'max:30'],
            'condition_status' => ['nullable', 'string', 'max:30'],
            'acquired_at' => ['nullable', 'date'],
        ]);

        $asset = MaterialAsset::create($validated);

        return response()->json([
            'message' => 'Thêm tài sản cá thể hóa thành công.',
            'asset' => $asset->load(['material', 'warehouse', 'location']),
        ], 201);
    }

    public function showAsset(int $id): JsonResponse
    {
        $asset = MaterialAsset::with(['material.unit', 'warehouse', 'location'])->findOrFail($id);

        return response()->json($asset);
    }

    public function updateAsset(Request $request, int $id): JsonResponse
    {
        $asset = MaterialAsset::findOrFail($id);

        $validated = $request->validate([
            'asset_code' => ['sometimes', 'string', 'max:100', 'unique:material_assets,asset_code,'.$asset->id],
            'serial_number' => ['nullable', 'string', 'max:255'],
            'warehouse_id' => ['nullable', 'integer', 'exists:warehouses,id'],
            'location_id' => ['nullable', 'integer', 'exists:warehouse_locations,id'],
            'status' => ['nullable', 'string', 'max:30'],
            'condition_status' => ['nullable', 'string', 'max:30'],
            'acquired_at' => ['nullable', 'date'],
        ]);

        $asset->update($validated);

        return response()->json([
            'message' => 'Cập nhật tài sản thành công.',
            'asset' => $asset->load(['material', 'warehouse', 'location']),
        ]);
    }

    public function destroyAsset(int $id): JsonResponse
    {
        $asset = MaterialAsset::findOrFail($id);
        $asset->delete();

        return response()->json([
            'message' => 'Đã xóa tài sản thành công.',
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function resolveImportItems(Request $request): array
    {
        //  dd([
        // 'content_type' => $request->header('Content-Type'),
        // 'all_input' => $request->all(),
        // 'has_file' => $request->hasFile('file'),
        // 'files' => array_keys($request->allFiles()),
        // ]);

        $items = $request->input('items', $request->input('records'));

        if (empty($items) && $request->hasFile('file')) {
            $items = $this->parseImportFile($request->file('file'));
        }

        if (empty($items)) {
            throw ValidationException::withMessages([
                'items' => ['Dữ liệu import không được để trống. Vui lòng gửi mảng items hoặc tải file CSV/JSON.'],
            ]);
        }

        return $items;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function parseImportFile($file): array
    {
        $path = $file->getRealPath();
        $extension = strtolower($file->getClientOriginalExtension());
        $mimeType = '';
        try {
            $mimeType = strtolower((string) $file->getMimeType());
        } catch (\Throwable) {
            $mimeType = strtolower((string) $file->getClientMimeType());
        }

        if ($extension === 'json' || str_contains($mimeType, 'json')) {
            $contents = file_get_contents($path);
            $decoded = json_decode((string) $contents, true);

            if (! is_array($decoded)) {
                throw ValidationException::withMessages([
                    'file' => ['File JSON không hợp lệ.'],
                ]);
            }

            return $decoded;
        }

        if ($extension === 'csv' || str_contains($mimeType, 'csv')) {
            return $this->parseCsvRows($path);
        }

        if (in_array($extension, ['xlsx', 'xls'], true) || str_contains($mimeType, 'sheet') || str_contains($mimeType, 'excel')) {
            return $this->parseExcelRows($path);
        }

        throw ValidationException::withMessages([
            'file' => ['Định dạng file không được hỗ trợ. Chỉ chấp nhận CSV, JSON hoặc file Excel .xlsx.'],
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function parseCsvRows(string $path): array
    {
        $handle = fopen($path, 'r');
        $header = null;
        $rows = [];

        while (($row = fgetcsv($handle)) !== false) {
            if ($header === null) {
                $header = array_map(fn ($value) => strtolower(trim((string) $value)), $row);

                continue;
            }

            $mapped = [];
            foreach ($row as $index => $value) {
                $mapped[$header[$index] ?? "col_{$index}"] = trim((string) $value);
            }

            if (array_filter($mapped, fn ($value) => $value !== '') !== []) {
                $rows[] = $mapped;
            }
        }

        fclose($handle);

        return $rows;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function parseExcelRows(string $path): array
    {
        // $reader = ReaderEntityFactory::createReaderFromFile($path);
        $reader = ReaderEntityFactory::createXLSXReader();
        $reader->open($path);

        $rows = [];

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $rowIndex => $row) {
                $cells = [];
                foreach ($row->getCells() as $columnIndex => $cell) {
                    $cells[$columnIndex] = $cell->getValue();
                }

                if ($rowIndex === 1) {
                    $header = array_map(fn ($value) => strtolower(trim((string) $value)), $cells);
                    $headerMap = $header;

                    continue;
                }

                $mapped = [];
                foreach ($cells as $index => $value) {
                    $key = $headerMap[$index] ?? "col_{$index}";
                    $mapped[$key] = is_scalar($value) ? trim((string) $value) : $value;
                }

                if (array_filter($mapped, fn ($value) => $value !== '' && $value !== null) !== []) {
                    $rows[] = $mapped;
                }
            }
        }

        $reader->close();

        return $rows;
    }
}
