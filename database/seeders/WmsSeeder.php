<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Material;
use App\Models\MaterialAsset;
use App\Models\MaterialCategory;
use App\Models\MaterialUnit;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WarehouseLocation;
use App\Services\InventoryService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class WmsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Permissions
        $permissions = [
            'MATERIAL_VIEW' => 'Xem danh sách vật tư',
            'MATERIAL_CREATE' => 'Tạo mới vật tư',
            'MATERIAL_UPDATE' => 'Cập nhật vật tư',
            'BORROW_CREATE' => 'Tạo yêu cầu mượn',
            'BORROW_APPROVE' => 'Phê duyệt yêu cầu mượn',
            'BORROW_REJECT' => 'Từ chối yêu cầu mượn',
            'BORROW_ISSUE' => 'Xuất kho giao vật tư',
            'RETURN_CREATE' => 'Tạo phiếu trả vật tư',
            'RETURN_APPROVE' => 'Xác nhận nhận lại vật tư',
            'REPORT_VIEW' => 'Xem báo cáo thống kê',
            'USER_MANAGE' => 'Quản lý người dùng và phân quyền',
        ];

        $permissionModels = [];
        foreach ($permissions as $code => $name) {
            $permissionModels[$code] = Permission::firstOrCreate(['code' => $code], ['name' => $name]);
        }

        // 2. Roles
        $adminRole = Role::firstOrCreate(['code' => 'ADMIN'], ['name' => 'Quản trị viên']);
        $warehouseRole = Role::firstOrCreate(['code' => 'WAREHOUSE'], ['name' => 'Thủ kho']);
        $managerRole = Role::firstOrCreate(['code' => 'MANAGER'], ['name' => 'Trưởng bộ phận']);
        $employeeRole = Role::firstOrCreate(['code' => 'EMPLOYEE'], ['name' => 'Nhân viên']);

        $adminRole->permissions()->sync(array_values(array_map(fn ($m) => $m->id, $permissionModels)));
        $warehouseRole->permissions()->sync([
            $permissionModels['MATERIAL_VIEW']->id,
            $permissionModels['MATERIAL_CREATE']->id,
            $permissionModels['MATERIAL_UPDATE']->id,
            $permissionModels['BORROW_ISSUE']->id,
            $permissionModels['RETURN_CREATE']->id,
            $permissionModels['RETURN_APPROVE']->id,
            $permissionModels['REPORT_VIEW']->id,
        ]);
        $managerRole->permissions()->sync([
            $permissionModels['MATERIAL_VIEW']->id,
            $permissionModels['BORROW_CREATE']->id,
            $permissionModels['BORROW_APPROVE']->id,
            $permissionModels['BORROW_REJECT']->id,
            $permissionModels['REPORT_VIEW']->id,
        ]);
        $employeeRole->permissions()->sync([
            $permissionModels['MATERIAL_VIEW']->id,
            $permissionModels['BORROW_CREATE']->id,
            $permissionModels['RETURN_CREATE']->id,
        ]);

        // 3. Departments
        $it = Department::firstOrCreate(['code' => 'IT'], ['name' => 'Phòng Công nghệ Thông tin']);
        $dev = Department::firstOrCreate(['code' => 'IT_DEV'], ['name' => 'Tổ Phát triển Phần mềm', 'parent_id' => $it->id]);
        $qa = Department::firstOrCreate(['code' => 'IT_QA'], ['name' => 'Tổ Đảm bảo Chất lượng', 'parent_id' => $it->id]);

        $production = Department::firstOrCreate(['code' => 'PROD'], ['name' => 'Khối Sản xuất']);
        $line1 = Department::firstOrCreate(['code' => 'PROD_L1'], ['name' => 'Dây chuyền 1', 'parent_id' => $production->id]);
        $maintenance = Department::firstOrCreate(['code' => 'PROD_MAINT'], ['name' => 'Tổ Bảo trì & Cơ điện', 'parent_id' => $production->id]);

        // 4. Users
        $defaultPassword = Hash::make('password');

        $admin = User::firstOrCreate(['username' => 'admin'], [
            'full_name' => 'Hệ thống Quản trị',
            'email' => 'admin@wms.local',
            'phone' => '0901000001',
            'password' => $defaultPassword,
            'department_id' => $it->id,
            'status' => 'ACTIVE',
        ]);
        $admin->roles()->sync([$adminRole->id]);

        $warehouseKeeper = User::firstOrCreate(['username' => 'thukho'], [
            'full_name' => 'Nguyễn Văn Kho (Thủ kho)',
            'email' => 'warehouse@wms.local',
            'phone' => '0901000002',
            'password' => $defaultPassword,
            'department_id' => $maintenance->id,
            'status' => 'ACTIVE',
        ]);
        $warehouseKeeper->roles()->sync([$warehouseRole->id]);

        $manager = User::firstOrCreate(['username' => 'truongphong'], [
            'full_name' => 'Trần Quản Lý (Trưởng phòng)',
            'email' => 'manager@wms.local',
            'phone' => '0901000003',
            'password' => $defaultPassword,
            'department_id' => $production->id,
            'status' => 'ACTIVE',
        ]);
        $manager->roles()->sync([$managerRole->id]);

        $employee = User::firstOrCreate(['username' => 'nhanvien'], [
            'full_name' => 'Lê Nhân Viên (Kỹ thuật viên)',
            'email' => 'employee@wms.local',
            'phone' => '0901000004',
            'password' => $defaultPassword,
            'department_id' => $line1->id,
            'status' => 'ACTIVE',
        ]);
        $employee->roles()->sync([$employeeRole->id]);

        // 5. Material Units
        $unitPcs = MaterialUnit::firstOrCreate(['code' => 'PCS'], ['name' => 'Cái']);
        $unitBox = MaterialUnit::firstOrCreate(['code' => 'BOX'], ['name' => 'Hộp']);
        $unitRoll = MaterialUnit::firstOrCreate(['code' => 'ROLL'], ['name' => 'Cuộn']);
        $unitSet = MaterialUnit::firstOrCreate(['code' => 'SET'], ['name' => 'Bộ']);
        $unitMeter = MaterialUnit::firstOrCreate(['code' => 'METER'], ['name' => 'Mét']);

        // 6. Material Categories
        $catEquipment = MaterialCategory::firstOrCreate(['code' => 'EQUIPMENT'], ['name' => 'Thiết bị & Máy móc']);
        $catTools = MaterialCategory::firstOrCreate(['code' => 'TOOLS'], ['name' => 'Dụng cụ cầm tay', 'parent_id' => $catEquipment->id]);
        $catMeters = MaterialCategory::firstOrCreate(['code' => 'METERS'], ['name' => 'Thiết bị đo lường', 'parent_id' => $catEquipment->id]);

        $catConsumable = MaterialCategory::firstOrCreate(['code' => 'CONSUMABLE'], ['name' => 'Vật tư tiêu hao']);
        $catCables = MaterialCategory::firstOrCreate(['code' => 'CABLES'], ['name' => 'Dây điện & Cáp', 'parent_id' => $catConsumable->id]);
        $catGloves = MaterialCategory::firstOrCreate(['code' => 'GLOVES'], ['name' => 'Đồ bảo hộ lao động', 'parent_id' => $catConsumable->id]);

        // 7. Warehouses & Locations
        $warehouseA = Warehouse::firstOrCreate(['code' => 'KHO-A'], [
            'name' => 'Kho Thiết bị & Dụng cụ A',
            'address' => 'Xưởng 1, Khu Công Nghiệp Tân Bình, TP.HCM',
            'status' => 'ACTIVE',
        ]);

        $warehouseB = Warehouse::firstOrCreate(['code' => 'KHO-B'], [
            'name' => 'Kho Vật tư tiêu hao B',
            'address' => 'Xưởng 2, Khu Công Nghiệp Tân Bình, TP.HCM',
            'status' => 'ACTIVE',
        ]);

        $locA1 = WarehouseLocation::firstOrCreate(['warehouse_id' => $warehouseA->id, 'code' => 'A-01'], ['name' => 'Kệ A1 - Thiết bị điện']);
        $locA2 = WarehouseLocation::firstOrCreate(['warehouse_id' => $warehouseA->id, 'code' => 'A-02'], ['name' => 'Kệ A2 - Thiết bị đo']);
        $locB1 = WarehouseLocation::firstOrCreate(['warehouse_id' => $warehouseB->id, 'code' => 'B-01'], ['name' => 'Kệ B1 - Cáp điện']);
        $locB2 = WarehouseLocation::firstOrCreate(['warehouse_id' => $warehouseB->id, 'code' => 'B-02'], ['name' => 'Kệ B2 - Bảo hộ']);

        // 8. Materials
        $drill = Material::firstOrCreate(['code' => 'VT-KHOAN-01'], [
            'name' => 'Máy khoan bê tông Bosch GSB 550',
            'category_id' => $catTools->id,
            'unit_id' => $unitPcs->id,
            'description' => 'Máy khoan động lực 550W kèm phụ kiện',
            'min_stock' => 2,
            'track_serial' => true,
            'status' => 'ACTIVE',
        ]);

        $multimeter = Material::firstOrCreate(['code' => 'VT-DONGHO-01'], [
            'name' => 'Đồng hồ vạn năng số Fluke 101',
            'category_id' => $catMeters->id,
            'unit_id' => $unitPcs->id,
            'description' => 'Đồng hồ đo điện áp, dòng điện tử chuẩn công nghiệp',
            'min_stock' => 1,
            'track_serial' => true,
            'status' => 'ACTIVE',
        ]);

        $cable = Material::firstOrCreate(['code' => 'VT-DAYDIEN-01'], [
            'name' => 'Dây điện đơn Cadivi 2.5 mm²',
            'category_id' => $catCables->id,
            'unit_id' => $unitRoll->id,
            'description' => 'Cuộn 100m dây đồng bọc nhựa PVC',
            'min_stock' => 5,
            'track_serial' => false,
            'status' => 'ACTIVE',
        ]);

        $gloves = Material::firstOrCreate(['code' => 'VT-GANGTAY-01'], [
            'name' => 'Găng tay sợi phủ cao su chống trượt',
            'category_id' => $catGloves->id,
            'unit_id' => $unitBox->id,
            'description' => 'Hộp 50 đôi găng tay bảo hộ lao động',
            'min_stock' => 10,
            'track_serial' => false,
            'status' => 'ACTIVE',
        ]);

        // 9. Material Assets (for Serialized Tools)
        $drillAssets = [
            ['asset_code' => 'MD001-001', 'serial_number' => 'BSH-2026-001'],
            ['asset_code' => 'MD001-002', 'serial_number' => 'BSH-2026-002'],
            ['asset_code' => 'MD001-003', 'serial_number' => 'BSH-2026-003'],
        ];

        foreach ($drillAssets as $item) {
            MaterialAsset::firstOrCreate(['asset_code' => $item['asset_code']], [
                'material_id' => $drill->id,
                'serial_number' => $item['serial_number'],
                'warehouse_id' => $warehouseA->id,
                'location_id' => $locA1->id,
                'status' => 'AVAILABLE',
                'condition_status' => 'GOOD',
                'acquired_at' => '2026-01-15',
            ]);
        }

        $meterAssets = [
            ['asset_code' => 'DH001-001', 'serial_number' => 'FLK-8801'],
            ['asset_code' => 'DH001-002', 'serial_number' => 'FLK-8802'],
        ];

        foreach ($meterAssets as $item) {
            MaterialAsset::firstOrCreate(['asset_code' => $item['asset_code']], [
                'material_id' => $multimeter->id,
                'serial_number' => $item['serial_number'],
                'warehouse_id' => $warehouseA->id,
                'location_id' => $locA2->id,
                'status' => 'AVAILABLE',
                'condition_status' => 'GOOD',
                'acquired_at' => '2026-02-01',
            ]);
        }

        // 10. Initial Stock Inbound via InventoryService
        $inventoryService = app(InventoryService::class);

        // Kho A: 3 máy khoan, 2 đồng hồ
        $inventoryService->importStock(
            materialId: $drill->id,
            warehouseId: $warehouseA->id,
            locationId: $locA1->id,
            quantity: 3,
            performedBy: $warehouseKeeper->id,
            note: 'Nhập kho ban đầu cho Máy khoan Bosch'
        );

        $inventoryService->importStock(
            materialId: $multimeter->id,
            warehouseId: $warehouseA->id,
            locationId: $locA2->id,
            quantity: 2,
            performedBy: $warehouseKeeper->id,
            note: 'Nhập kho ban đầu cho Đồng hồ vạn năng Fluke'
        );

        // Kho B: 20 cuộn dây điện, 50 hộp găng tay
        $inventoryService->importStock(
            materialId: $cable->id,
            warehouseId: $warehouseB->id,
            locationId: $locB1->id,
            quantity: 20,
            performedBy: $warehouseKeeper->id,
            note: 'Nhập kho ban đầu cho Dây điện Cadivi'
        );

        $inventoryService->importStock(
            materialId: $gloves->id,
            warehouseId: $warehouseB->id,
            locationId: $locB2->id,
            quantity: 50,
            performedBy: $warehouseKeeper->id,
            note: 'Nhập kho ban đầu cho Găng tay bảo hộ'
        );
    }
}
