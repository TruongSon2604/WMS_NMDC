<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\User;
use Box\Spout\Writer\Common\Creator\WriterEntityFactory;
use Database\Seeders\WmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class MasterDataImportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(WmsSeeder::class);
    }

    public function test_admin_can_import_master_data_records_in_bulk(): void
    {
        $admin = User::where('username', 'admin')->first();
        $token = $admin->createToken('admin')->plainTextToken;

        $departmentsResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/master-data/departments/import', [
                'items' => [
                    ['code' => 'ENG', 'name' => 'Phòng Kỹ thuật'],
                    ['code' => 'ENG_QA', 'name' => 'QA & Test', 'parent_code' => 'ENG'],
                ],
            ]);

        $departmentsResponse->assertStatus(200)
            ->assertJsonPath('summary.created', 2);

        $this->assertDatabaseHas('departments', ['code' => 'ENG', 'name' => 'Phòng Kỹ thuật']);
        $qaDepartment = Department::where('code', 'ENG_QA')->first();
        $this->assertNotNull($qaDepartment);
        $this->assertEquals(Department::where('code', 'ENG')->value('id'), $qaDepartment->parent_id);

        $unitsResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/master-data/units/import', [
                'items' => [
                    ['code' => 'EA2', 'name' => 'Cái mới'],
                    ['code' => 'SHEET', 'name' => 'Tấm'],
                ],
            ]);

        $unitsResponse->assertStatus(200)
            ->assertJsonPath('summary.created', 2);

        $this->assertDatabaseHas('material_units', ['code' => 'EA2', 'name' => 'Cái mới']);
        $this->assertDatabaseHas('material_units', ['code' => 'SHEET', 'name' => 'Tấm']);
    }

    public function test_admin_can_upload_excel_file_for_department_import(): void
    {
        $admin = User::where('username', 'admin')->first();
        $token = $admin->createToken('admin')->plainTextToken;

        $tempFile = tempnam(sys_get_temp_dir(), 'dept-import-');
        $xlsxPath = $tempFile.'.xlsx';
        unlink($tempFile);

        $writer = WriterEntityFactory::createXLSXWriter();
        $writer->openToFile($xlsxPath);
        $writer->addRow(WriterEntityFactory::createRowFromArray(['code', 'name', 'parent_code', 'status']));
        $writer->addRow(WriterEntityFactory::createRowFromArray(['MKT', 'Phòng Marketing', '', 'ACTIVE']));
        $writer->addRow(WriterEntityFactory::createRowFromArray(['MKT_CAMP', 'Tổ Chiến dịch', 'MKT', 'ACTIVE']));
        $writer->close();

        $excelFile = new UploadedFile(
            $xlsxPath,
            'departments.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->post('/api/v1/master-data/departments/import', ['file' => $excelFile]);

        $response->assertStatus(200)
            ->assertJsonPath('summary.total', 2);

        $this->assertDatabaseHas('departments', ['code' => 'MKT', 'name' => 'Phòng Marketing']);
        $this->assertDatabaseHas('departments', ['code' => 'MKT_CAMP', 'name' => 'Tổ Chiến dịch']);

        unlink($xlsxPath);
    }
}
