<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BorrowIssueItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'borrow_issue_id',
        'material_id',
        'asset_id',
        'quantity',
        'returned_quantity',
        'condition_status',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
            'returned_quantity' => 'decimal:3',
        ];
    }

    public function borrowIssue(): BelongsTo
    {
        return $this->belongsTo(BorrowIssue::class);
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(MaterialAsset::class, 'asset_id');
    }

    public function returnReceiptItems(): HasMany
    {
        return $this->hasMany(ReturnReceiptItem::class);
    }

    public function incidents(): HasMany
    {
        return $this->hasMany(MaterialIncident::class);
    }

    public function getRemainingQuantityAttribute(): float
    {
        return max(0, (float) ($this->quantity - $this->returned_quantity));
    }

    public function getIsFullyReturnedAttribute(): bool
    {
        return $this->returned_quantity >= $this->quantity;
    }
}
