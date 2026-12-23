<?php

namespace Tests\Feature;

use App\Models\BorrowRequest;
use App\Models\Department;
use App\Models\InventoryBalance;
use App\Models\Material;
use App\Models\MaterialCategory;
use App\Models\MaterialUnit;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\WmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NewWmsFeaturesTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(WmsSeeder::class);

        $this->admin = User::where('username', 'admin')->first();
        $this->adminToken = $this->admin->createToken('admin-test')->plainTextToken;
    }

    public function test_dashboard_kpis_and_charts_endpoints(): void
    {
        $kpiResponse = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/dashboard/kpis');

        $kpiResponse->assertStatus(200)
            ->assertJsonStructure([
                'total_materials',
                'total_available_stock',
                'pending_requests',
                'open_incidents',
                'in_progress_incidents',
                'low_stock_count',
            ]);

        $chartResponse = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/dashboard/charts');

        $chartResponse->assertStatus(200)
            ->assertJsonStructure([
                'movement_trend',
                'categories',
                'stock_alerts',
                'top_borrowed',
            ]);
    }

    public function test_inventory_transfer_and_adjustment(): void
    {
        $warehouseA = Warehouse::where('code', 'KHO-A')->first();
        $warehouseB = Warehouse::where('code', 'KHO-B')->first();
        $drill = Material::where('code', 'VT-KHOAN-01')->first();

        // Initial balance at Warehouse A
        $initialSource = InventoryBalance::where('material_id', $drill->id)
            ->where('warehouse_id', $warehouseA->id)
            ->first();

        $initialQty = (float) $initialSource->quantity;

        // 1. Transfer 2 units from A to B
        $transferResponse = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/inventory/transfer', [
                'material_id' => $drill->id,
                'from_warehouse_id' => $warehouseA->id,
                'to_warehouse_id' => $warehouseB->id,
                'quantity' => 2,
                'note' => 'Điều chuyển thử nghiệm',
            ]);

        $transferResponse->assertStatus(200);

        $this->assertEquals($initialQty - 2, (float) $initialSource->fresh()->quantity);

        $destBalance = InventoryBalance::where('material_id', $drill->id)
            ->where('warehouse_id', $warehouseB->id)
            ->first();
        $this->assertNotNull($destBalance);
        $this->assertGreaterThanOrEqual(2, (float) $destBalance->quantity);

        // 2. Adjust inventory at Warehouse A (audit counting)
        $adjustResponse = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/inventory/adjust', [
                'material_id' => $drill->id,
                'warehouse_id' => $warehouseA->id,
                'actual_quantity' => 15,
                'reason' => 'Kiểm kê định kỳ tháng 10',
                'note' => 'Đã đối soát thực tế',
            ]);

        $adjustResponse->assertStatus(200);
        $this->assertEquals(15, (float) $initialSource->fresh()->quantity);

        // 3. Low stock and Summary endpoints
        $lowStockResponse = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/inventory/low-stock');
        $lowStockResponse->assertStatus(200)
            ->assertJsonStructure(['total_low_stock', 'items']);

        $summaryResponse = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/inventory/summary');
        $summaryResponse->assertStatus(200);
    }

    public function test_cancel_borrow_request_releases_reserved_stock(): void
    {
        $employee = User::where('username', 'nhanvien')->first();
        $empToken = $employee->createToken('emp')->plainTextToken;

        $warehouseA = Warehouse::where('code', 'KHO-A')->first();
        $drill = Material::where('code', 'VT-KHOAN-01')->first();

        $balanceBefore = InventoryBalance::where('material_id', $drill->id)
            ->where('warehouse_id', $warehouseA->id)
            ->first();
        $reservedBefore = (float) $balanceBefore->reserved_quantity;

        // 1. Create borrow request
        $createRes = $this->withHeader('Authorization', 'Bearer '.$empToken)
            ->postJson('/api/v1/borrow-requests', [
                'warehouse_id' => $warehouseA->id,
                'purpose' => 'Làm mẫu',
                'items' => [
                    [
                        'material_id' => $drill->id,
                        'requested_quantity' => 3,
                    ],
                ],
            ]);

        $createRes->assertStatus(201);
        $requestId = $createRes->json('request.id');

        // Check stock reserved
        $this->assertEquals($reservedBefore + 3, (float) $balanceBefore->fresh()->reserved_quantity);

        // 2. Cancel request
        $cancelRes = $this->withHeader('Authorization', 'Bearer '.$empToken)
            ->postJson("/api/v1/borrow-requests/{$requestId}/cancel", [
                'reason' => 'Không còn nhu cầu',
            ]);

        $cancelRes->assertStatus(200);
        $this->assertEquals('CANCELLED', BorrowRequest::find($requestId)->status);
        $this->assertEquals($reservedBefore, (float) $balanceBefore->fresh()->reserved_quantity);
    }

    public function test_master_data_crud(): void
    {
        // 1. Department CRUD
        $deptRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/departments', [
                'code' => 'PB-TEST-99',
                'name' => 'Phòng Thử Nghiệm',
            ]);
        $deptRes->assertStatus(201);
        $deptId = $deptRes->json('department.id');

        $updateDeptRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->putJson("/api/v1/departments/{$deptId}", [
                'name' => 'Phòng Thử Nghiệm Cập Nhật',
            ]);
        $updateDeptRes->assertStatus(200);
        $this->assertEquals('Phòng Thử Nghiệm Cập Nhật', Department::find($deptId)->name);

        $delDeptRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->deleteJson("/api/v1/departments/{$deptId}");
        $delDeptRes->assertStatus(200);

        // 2. Warehouse & Location CRUD
        $whRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/warehouses', [
                'code' => 'KHO-TEST-99',
                'name' => 'Kho Test Mới',
                'address' => 'Hà Nội',
            ]);
        $whRes->assertStatus(201);
        $whId = $whRes->json('warehouse.id');

        $locRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson("/api/v1/warehouses/{$whId}/locations", [
                'code' => 'A-01-01',
                'name' => 'Kệ A Tầng 1',
            ]);
        $locRes->assertStatus(201);
        $locId = $locRes->json('location.id');

        $delWhRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->deleteJson("/api/v1/warehouses/{$whId}");
        $delWhRes->assertStatus(200);

        // 3. Category CRUD
        $catRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/categories', [
                'code' => 'CAT-TEST-99',
                'name' => 'Danh mục mới',
            ]);
        $catRes->assertStatus(201);
        $catId = $catRes->json('category.id');

        $delCatRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->deleteJson("/api/v1/categories/{$catId}");
        $delCatRes->assertStatus(200);

        // 4. Unit CRUD
        $unitRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/units', [
                'code' => 'UNIT-TEST',
                'name' => 'Thùng lớn',
            ]);
        $unitRes->assertStatus(201);
        $unitId = $unitRes->json('unit.id');

        $delUnitRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->deleteJson("/api/v1/units/{$unitId}");
        $delUnitRes->assertStatus(200);
    }

    public function test_user_management_and_audit_logs(): void
    {
        // 1. Create user
        $userRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->postJson('/api/v1/users', [
                'username' => 'user_test_99',
                'full_name' => 'Người Dùng Test',
                'email' => 'test99@wms.com',
                'phone' => '0988776655',
                'password' => 'password123',
                'status' => 'ACTIVE',
            ]);
        $userRes->assertStatus(201);
        $newUserId = $userRes->json('user.id');

        // 2. List & Show user
        $listRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/users?search=user_test_99');
        $listRes->assertStatus(200);

        $showRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson("/api/v1/users/{$newUserId}");
        $showRes->assertStatus(200)
            ->assertJsonPath('username', 'user_test_99');

        // 3. Roles and Permissions
        $rolesRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/roles');
        $rolesRes->assertStatus(200);

        $permRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/permissions');
        $permRes->assertStatus(200);

        // 4. Audit Logs
        $auditRes = $this->withHeader('Authorization', 'Bearer '.$this->adminToken)
            ->getJson('/api/v1/audit-logs');
        $auditRes->assertStatus(200);
    }
}
