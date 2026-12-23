<?php

namespace App\Services;

use App\Models\Department;
use App\Models\MaterialCategory;
use App\Models\MaterialUnit;
use App\Models\Warehouse;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class MasterDataImportService
{
    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array{entity: string, total: int, created: int, updated: int}
     */
    public function importDepartments(array $records, ?int $userId = null): array
    {
        return $this->importEntity(
            entity: 'departments',
            records: $records,
            callback: function (array $record) {
                $code = $this->normalizeCode($record, 'code', 'department_code');
                $name = $this->normalizeText($record, 'name', 'department_name');
                $status = $this->normalizeStatus($record, 'status');

                $parentId = null;
                if (isset($record['parent_id']) && $record['parent_id'] !== '') {
                    $parentId = (int) $record['parent_id'];
                } elseif (! empty($record['parent_code'] ?? null)) {
                    $parent = Department::where('code', trim((string) $record['parent_code']))->first();
                    if (! $parent) {
                        throw new RuntimeException("Department parent code '{$record['parent_code']}' không tồn tại.");
                    }

                    $parentId = $parent->id;
                }

                $department = Department::updateOrCreate(
                    ['code' => $code],
                    [
                        'name' => $name,
                        'parent_id' => $parentId,
                        'status' => $status,
                    ]
                );

                return $department;
            },
            userId: $userId,
            action: 'IMPORT_DEPARTMENTS'
        );
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array{entity: string, total: int, created: int, updated: int}
     */
    public function importWarehouses(array $records, ?int $userId = null): array
    {
        return $this->importEntity(
            entity: 'warehouses',
            records: $records,
            callback: function (array $record) {
                $code = $this->normalizeCode($record, 'code', 'warehouse_code');
                $name = $this->normalizeText($record, 'name', 'warehouse_name');
                $address = trim((string) ($record['address'] ?? '')) ?: null;
                $status = $this->normalizeStatus($record, 'status');

                $warehouse = Warehouse::updateOrCreate(
                    ['code' => $code],
                    [
                        'name' => $name,
                        'address' => $address,
                        'status' => $status,
                    ]
                );

                return $warehouse;
            },
            userId: $userId,
            action: 'IMPORT_WAREHOUSES'
        );
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array{entity: string, total: int, created: int, updated: int}
     */
    public function importCategories(array $records, ?int $userId = null): array
    {
        return $this->importEntity(
            entity: 'categories',
            records: $records,
            callback: function (array $record) {
                $code = $this->normalizeCode($record, 'code', 'category_code');
                $name = $this->normalizeText($record, 'name', 'category_name');
                $status = $this->normalizeStatus($record, 'status');

                $parentId = null;
                if (isset($record['parent_id']) && $record['parent_id'] !== '') {
                    $parentId = (int) $record['parent_id'];
                } elseif (! empty($record['parent_code'] ?? null)) {
                    $parent = MaterialCategory::where('code', trim((string) $record['parent_code']))->first();
                    if (! $parent) {
                        throw new RuntimeException("Material category parent code '{$record['parent_code']}' không tồn tại.");
                    }

                    $parentId = $parent->id;
                }

                $category = MaterialCategory::updateOrCreate(
                    ['code' => $code],
                    [
                        'name' => $name,
                        'parent_id' => $parentId,
                        'status' => $status,
                    ]
                );

                return $category;
            },
            userId: $userId,
            action: 'IMPORT_CATEGORIES'
        );
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return array{entity: string, total: int, created: int, updated: int}
     */
    public function importUnits(array $records, ?int $userId = null): array
    {
        return $this->importEntity(
            entity: 'units',
            records: $records,
            callback: function (array $record) {
                $code = $this->normalizeCode($record, 'code', 'unit_code');
                $name = $this->normalizeText($record, 'name', 'unit_name');

                $unit = MaterialUnit::updateOrCreate(
                    ['code' => $code],
                    ['name' => $name]
                );

                return $unit;
            },
            userId: $userId,
            action: 'IMPORT_UNITS'
        );
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @param  callable(array<string, mixed>): object  $callback
     * @return array{entity: string, total: int, created: int, updated: int}
     */
    protected function importEntity(
        string $entity,
        array $records,
        callable $callback,
        ?int $userId = null,
        string $action = 'IMPORT_MASTER_DATA'
    ): array {
        $total = 0;
        $created = 0;
        $updated = 0;

        return DB::transaction(function () use ($entity, $records, $callback, $userId, $action, &$total, &$created, &$updated) {
            foreach ($records as $index => $record) {
                $normalized = $this->normalizeFlatRecord($record, $index);
                $model = $callback($normalized);

                if ($model->wasRecentlyCreated) {
                    $created++;
                } else {
                    $updated++;
                }

                $total++;
            }

            AuditService::log(
                userId: $userId,
                action: $action,
                entityType: ucfirst($entity),
                newData: [
                    'entity' => $entity,
                    'total' => $total,
                    'created' => $created,
                    'updated' => $updated,
                ]
            );

            return [
                'entity' => $entity,
                'total' => $total,
                'created' => $created,
                'updated' => $updated,
            ];
        });
    }

    /**
     * @param  array<string, mixed>  $record
     * @return array<string, mixed>
     */
    protected function normalizeFlatRecord(array $record, int $index): array
    {
        $normalized = [];

        foreach ($record as $key => $value) {
            if (is_string($key)) {
                $normalized[strtolower(trim($key))] = is_string($value) ? trim($value) : $value;
            }
        }

        if (empty($normalized)) {
            throw new RuntimeException("Dòng #{$index} không có dữ liệu import.");
        }

        return $normalized;
    }

    /**
     * @param  array<string, mixed>  $record
     */
    protected function normalizeCode(array $record, string ...$keys): string
    {
        foreach ($keys as $key) {
            $value = $record[$key] ?? null;
            if ($value !== null && $value !== '') {
                $code = trim((string) $value);

                if ($code === '') {
                    continue;
                }

                return strtoupper($code);
            }
        }

        throw new RuntimeException('Mã dữ liệu không được để trống.');
    }

    /**
     * @param  array<string, mixed>  $record
     */
    protected function normalizeText(array $record, string ...$keys): string
    {
        foreach ($keys as $key) {
            $value = $record[$key] ?? null;
            if ($value !== null && $value !== '') {
                return trim((string) $value);
            }
        }

        throw new RuntimeException('Tên dữ liệu không được để trống.');
    }

    /**
     * @param  array<string, mixed>  $record
     */
    protected function normalizeStatus(array $record, string $key): string
    {
        $value = $record[$key] ?? 'ACTIVE';
        $status = strtoupper(trim((string) $value));

        return $status !== '' ? $status : 'ACTIVE';
    }
}
