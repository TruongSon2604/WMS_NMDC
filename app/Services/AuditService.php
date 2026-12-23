<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;

class AuditService
{
    /**
     * Record a system audit log.
     *
     * @param  array<string, mixed>|null  $oldData
     * @param  array<string, mixed>|null  $newData
     */
    public static function log(
        ?int $userId,
        string $action,
        string $entityType,
        ?int $entityId = null,
        ?array $oldData = null,
        ?array $newData = null,
        ?string $ipAddress = null
    ): AuditLog {
        return AuditLog::create([
            'user_id' => $userId,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'old_data' => $oldData,
            'new_data' => $newData,
            'ip_address' => $ipAddress,
            'created_at' => now(),
        ]);
    }

    /**
     * Helper to log Eloquent model state transitions.
     */
    public static function logModelChange(
        ?int $userId,
        string $action,
        Model $model,
        ?array $oldData = null,
        ?string $ipAddress = null
    ): AuditLog {
        return self::log(
            userId: $userId,
            action: $action,
            entityType: class_basename($model),
            entityId: $model->getKey(),
            oldData: $oldData,
            newData: $model->toArray(),
            ipAddress: $ipAddress
        );
    }
}
