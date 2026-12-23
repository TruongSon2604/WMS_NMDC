<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class MaterialAsset extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'material_id',
        'asset_code',
        'serial_number',
        'warehouse_id',
        'location_id',
        'status',
        'condition_status',
        'acquired_at',
    ];

    protected function casts(): array
    {
        return [
            'acquired_at' => 'date',
        ];
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(WarehouseLocation::class, 'location_id');
    }

    public function borrowIssueItems(): HasMany
    {
        return $this->hasMany(BorrowIssueItem::class, 'asset_id');
    }

    public function incidents(): HasMany
    {
        return $this->hasMany(MaterialIncident::class, 'asset_id');
    }

    public function movements(): HasMany
    {
        return $this->hasMany(MaterialMovement::class, 'asset_id');
    }
}
