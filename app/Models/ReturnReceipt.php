<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReturnReceipt extends Model
{
    use HasFactory;

    protected $fillable = [
        'return_code',
        'borrow_issue_id',
        'returned_by',
        'received_by',
        'returned_at',
        'status',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'returned_at' => 'datetime',
        ];
    }

    public function borrowIssue(): BelongsTo
    {
        return $this->belongsTo(BorrowIssue::class);
    }

    public function returnedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'returned_by');
    }

    public function receivedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ReturnReceiptItem::class);
    }
}
