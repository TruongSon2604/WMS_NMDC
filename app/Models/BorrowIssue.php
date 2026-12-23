<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BorrowIssue extends Model
{
    use HasFactory;

    protected $fillable = [
        'issue_code',
        'borrow_request_id',
        'issued_by',
        'issued_at',
        'status',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'issued_at' => 'datetime',
        ];
    }

    public function borrowRequest(): BelongsTo
    {
        return $this->belongsTo(BorrowRequest::class);
    }

    public function issuedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(BorrowIssueItem::class);
    }

    public function returnReceipts(): HasMany
    {
        return $this->hasMany(ReturnReceipt::class);
    }
}
