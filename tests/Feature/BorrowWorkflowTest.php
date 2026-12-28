<?php

namespace Tests\Feature;

use App\Models\BorrowIssue;
use App\Models\BorrowRequest;
use App\Models\InventoryBalance;
use App\Models\Material;
use App\Models\MaterialAsset;
use App\Models\MaterialMovement;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\WmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BorrowWorkflowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(WmsSeeder::class);
    }

    public function test_full_borrow_and_return_lifecycle(): void
    {
        $employee = User::where('username', 'nhanvien')->first();
        $manager = User::where('username', 'truongphong')->first();
        $keeper = User::where('username', 'thukho')->first();

        $warehouseA = Warehouse::where('code', 'KHO-A')->first();
        $drill = Material::where('code', 'VT-KHOAN-01')->first();

        // 1. Employee creates a borrow request for 2 drills
        $reqResponse = $this->actingAs($employee)
            ->postJson('/api/v1/borrow-requests', [
                'warehouse_id' => $warehouseA->id,
                'purpose' => 'Bảo trì máy móc chuyền 1',
                'items' => [
                    [
                        'material_id' => $drill->id,
                        'requested_quantity' => 2,
                        'note' => 'Cần 2 máy khoan pin',
                    ],
                ],
            ]);

        $reqResponse->assertStatus(201);
        $requestId = $reqResponse->json('request.id');

        // Check that 2 drills have been RESERVED in inventory
        $balance = InventoryBalance::where('material_id', $drill->id)
            ->where('warehouse_id', $warehouseA->id)
            ->first();
        $this->assertEquals(3, (float) $balance->quantity);
        $this->assertEquals(2, (float) $balance->reserved_quantity);
        $this->assertEquals(1, $balance->available_quantity);

        // 2. Manager approves the borrow request
        $approveResponse = $this->actingAs($manager)
            ->postJson("/api/v1/borrow-requests/{$requestId}/approve");

        $approveResponse->assertStatus(200)
            ->assertJsonPath('request.status', 'APPROVED');

        // 3. Warehouse keeper issues the 2 drills with specific serialized assets
        $asset1 = MaterialAsset::where('asset_code', 'MD001-001')->first();
        $asset2 = MaterialAsset::where('asset_code', 'MD001-002')->first();

        $issueResponse = $this->actingAs($keeper)
            ->postJson("/api/v1/borrow-requests/{$requestId}/issue", [
                'items' => [
                    [
                        'material_id' => $drill->id,
                        'asset_id' => $asset1->id,
                        'quantity' => 1,
                    ],
                    [
                        'material_id' => $drill->id,
                        'asset_id' => $asset2->id,
                        'quantity' => 1,
                    ],
                ],
            ]);

        $issueResponse->assertStatus(201);
        $issueId = $issueResponse->json('issue.id');

        // Check that assets are now BORROWED
        $this->assertEquals('BORROWED', $asset1->fresh()->status);
        $this->assertEquals('BORROWED', $asset2->fresh()->status);

        // Check Inventory Balance: physical stock was 3, now 1; borrowed is 2; reserved is 0
        $balance->refresh();
        $this->assertEquals(1, (float) $balance->quantity);
        $this->assertEquals(0, (float) $balance->reserved_quantity);
        $this->assertEquals(2, (float) $balance->borrowed_quantity);

        // Verify movement ledger recorded BORROW entries
        $borrowMovementCount = MaterialMovement::where('reference_type', 'BorrowIssue')
            ->where('reference_id', $issueId)
            ->count();
        $this->assertEquals(2, $borrowMovementCount);

        // 4. Employee returns 1 drill (MD001-001) in GOOD condition
        $issue = BorrowIssue::with('items')->find($issueId);
        $firstItem = $issue->items->where('asset_id', $asset1->id)->first();

        $return1Response = $this->actingAs($keeper)
            ->postJson("/api/v1/borrow-issues/{$issueId}/return", [
                'items' => [
                    [
                        'borrow_issue_item_id' => $firstItem->id,
                        'quantity' => 1,
                        'condition_status' => 'GOOD',
                    ],
                ],
            ]);

        $return1Response->assertStatus(201);

        // Check partial return status
        $this->assertEquals('PARTIALLY_RETURNED', $issue->fresh()->status);
        $this->assertEquals('AVAILABLE', $asset1->fresh()->status);

        // Physical quantity increased to 2, borrowed decreased to 1
        $balance->refresh();
        $this->assertEquals(2, (float) $balance->quantity);
        $this->assertEquals(1, (float) $balance->borrowed_quantity);

        // 5. Employee returns second drill (MD001-002) in DAMAGED condition
        $secondItem = $issue->items->where('asset_id', $asset2->id)->first();

        $return2Response = $this->actingAs($keeper)
            ->postJson("/api/v1/borrow-issues/{$issueId}/return", [
                'items' => [
                    [
                        'borrow_issue_item_id' => $secondItem->id,
                        'quantity' => 1,
                        'condition_status' => 'DAMAGED',
                    ],
                ],
            ]);

        $return2Response->assertStatus(201);

        // Check full return completion
        $this->assertEquals('RETURNED', $issue->fresh()->status);
        $this->assertEquals('RETURNED', BorrowRequest::find($requestId)->status);
        $this->assertEquals('DAMAGED', $asset2->fresh()->status);

        // Physical usable quantity remains 2 (because 2nd one is damaged), borrowed is 0
        $balance->refresh();
        $this->assertEquals(2, (float) $balance->quantity);
        $this->assertEquals(0, (float) $balance->borrowed_quantity);
    }

    public function test_cannot_overborrow_exceeding_available_inventory(): void
    {
        $employee = User::where('username', 'nhanvien')->first();
        $token = $employee->createToken('emp')->plainTextToken;

        $warehouseA = Warehouse::where('code', 'KHO-A')->first();
        $drill = Material::where('code', 'VT-KHOAN-01')->first();

        // Warehouse A only has 3 drills in stock. Requesting 10 must fail
        $response = $this->actingAs($employee)
            ->postJson('/api/v1/borrow-requests', [
                'warehouse_id' => $warehouseA->id,
                'items' => [
                    [
                        'material_id' => $drill->id,
                        'requested_quantity' => 10,
                    ],
                ],
            ]);

        $response->assertStatus(500); // Handled by exception or 422
        $this->assertDatabaseMissing('borrow_requests', [
            'requester_id' => $employee->id,
            'warehouse_id' => $warehouseA->id,
        ]);
    }

    public function test_can_create_multi_item_borrow_request_with_specific_locations(): void
    {
        $employee = User::where('username', 'nhanvien')->first();
        $warehouseA = Warehouse::where('code', 'KHO-A')->first();
        $drill = Material::where('code', 'VT-KHOAN-01')->first();
        $multimeter = Material::where('code', 'VT-DONGHO-01')->first();

        $loc1 = $warehouseA->locations()->first();
        $loc2 = $warehouseA->locations()->create([
            'code' => 'A-EXTRA-01',
            'name' => 'Kệ phụ thử nghiệm',
            'status' => 'ACTIVE',
        ]);

        // Put specific stock at loc2 for multimeter
        InventoryBalance::updateOrCreate(
            [
                'material_id' => $multimeter->id,
                'warehouse_id' => $warehouseA->id,
                'location_id' => $loc2->id,
            ],
            [
                'quantity' => 5,
                'reserved_quantity' => 0,
                'borrowed_quantity' => 0,
                'version' => 0,
            ]
        );

        $response = $this->actingAs($employee)
            ->postJson('/api/v1/borrow-requests', [
                'warehouse_id' => $warehouseA->id,
                'purpose' => 'Mượn nhiều vật tư tại nhiều vị trí',
                'expected_return_at' => now()->addDays(5)->toDateString(),
                'items' => [
                    [
                        'material_id' => $drill->id,
                        'location_id' => $loc1->id,
                        'requested_quantity' => 1,
                        'note' => 'Lấy từ kệ chính',
                    ],
                    [
                        'material_id' => $multimeter->id,
                        'location_id' => $loc2->id,
                        'requested_quantity' => 2,
                        'note' => 'Lấy từ kệ phụ',
                    ],
                ],
            ]);

        $response->assertStatus(201)
            ->assertJsonCount(2, 'request.items')
            ->assertJsonPath('request.items.0.location.id', $loc1->id)
            ->assertJsonPath('request.items.1.location.id', $loc2->id);

        $this->assertEquals(
            2.0,
            (float) InventoryBalance::where('material_id', $multimeter->id)
                ->where('warehouse_id', $warehouseA->id)
                ->where('location_id', $loc2->id)
                ->value('reserved_quantity')
        );

        // Canceling must release reserved stock back to the exact selected locations
        $requestId = $response->json('request.id');
        $cancelResponse = $this->actingAs($employee)
            ->postJson("/api/v1/borrow-requests/{$requestId}/cancel", [
                'reason' => 'Test release theo vị trí',
            ]);

        $cancelResponse->assertStatus(200);
        $this->assertEquals(
            0.0,
            (float) InventoryBalance::where('material_id', $multimeter->id)
                ->where('warehouse_id', $warehouseA->id)
                ->where('location_id', $loc2->id)
                ->value('reserved_quantity')
        );
    }
}
