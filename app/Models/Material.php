<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Material extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'code',
        'name',
        'category_id',
        'unit_id',
        'description',
        'image_url',
        'min_stock',
        'track_serial',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'min_stock' => 'decimal:3',
            'track_serial' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(MaterialCategory::class, 'category_id');
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(MaterialUnit::class, 'unit_id');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(MaterialAsset::class);
    }

    public function inventoryBalances(): HasMany
    {
        return $this->hasMany(InventoryBalance::class);
    }

    public function movements(): HasMany
    {
        return $this->hasMany(MaterialMovement::class);
    }

    public function incidents(): HasMany
    {
        return $this->hasMany(MaterialIncident::class);
    }

    public function getTotalPhysicalQuantityAttribute(): float
    {
        return (float) $this->inventoryBalances()->sum('quantity');
    }

    public function getTotalAvailableQuantityAttribute(): float
    {
        return (float) $this->inventoryBalances()
            ->selectRaw('COALESCE(SUM(quantity - reserved_quantity), 0) as available')
            ->value('available');
    }
}
