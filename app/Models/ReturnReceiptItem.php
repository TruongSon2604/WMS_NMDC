<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnReceiptItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'return_receipt_id',
        'borrow_issue_item_id',
        'material_id',
        'asset_id',
        'quantity',
        'condition_status',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
        ];
    }

    public function returnReceipt(): BelongsTo
    {
        return $this->belongsTo(ReturnReceipt::class);
    }

    public function borrowIssueItem(): BelongsTo
    {
        return $this->belongsTo(BorrowIssueItem::class);
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(MaterialAsset::class, 'asset_id');
    }
}
