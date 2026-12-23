<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaterialIncident extends Model
{
    use HasFactory;

    protected $fillable = [
        'material_id',
        'asset_id',
        'borrow_issue_item_id',
        'incident_type',
        'description',
        'estimated_cost',
        'compensation_amount',
        'status',
        'reported_by',
        'resolved_by',
        'reported_at',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'reported_at' => 'datetime',
            'resolved_at' => 'datetime',
            'estimated_cost' => 'decimal:2',
            'compensation_amount' => 'decimal:2',
        ];
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(MaterialAsset::class, 'asset_id');
    }

    public function borrowIssueItem(): BelongsTo
    {
        return $this->belongsTo(BorrowIssueItem::class);
    }

    public function reportedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by');
    }

    public function resolvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
