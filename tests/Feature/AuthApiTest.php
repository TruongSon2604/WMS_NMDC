<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\WmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(WmsSeeder::class);
    }

    public function test_user_can_login_and_receive_token(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'login' => 'admin',
            'password' => 'password',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'user' => [
                    'id',
                    'username',
                    'full_name',
                    'roles',
                    'permissions',
                ],
            ]);
    }

    public function test_user_cannot_login_with_invalid_password(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'login' => 'admin',
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['login']);
    }

    public function test_authenticated_user_can_fetch_profile_and_logout(): void
    {
        $user = User::where('username', 'admin')->first();

        $token = $user->createToken('test-token')->plainTextToken;

        $profileResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me');

        $profileResponse->assertStatus(200)
            ->assertJsonPath('user.username', 'admin');

        $logoutResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/logout');

        $logoutResponse->assertStatus(200)
            ->assertJsonPath('message', 'Đăng xuất thành công.');
    }

    public function test_employee_cannot_create_material_without_permission(): void
    {
        $user = User::where('username', 'nhanvien')->first();
        $token = $user->createToken('employee')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/materials', [
                'code' => 'VT-TEST-NEW',
                'name' => 'Vật tư thử nghiệm',
                'category_id' => 1,
                'unit_id' => 1,
            ]);

        $response->assertStatus(403)
            ->assertJsonPath('message', 'Bạn không có quyền thực hiện hành động này.');
    }

    public function test_manager_cannot_access_user_management_without_permission(): void
    {
        $user = User::where('username', 'truongphong')->first();
        $token = $user->createToken('manager')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/users');

        $response->assertStatus(403)
            ->assertJsonPath('message', 'Bạn không có quyền thực hiện hành động này.');
    }
}
