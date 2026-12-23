<?php

namespace App\Policies;

use App\Models\BorrowRequest;
use App\Models\User;

class BorrowRequestPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('BORROW_CREATE') || $user->hasPermission('BORROW_APPROVE') || $user->hasPermission('BORROW_ISSUE');
    }

    public function view(User $user, BorrowRequest $borrowRequest): bool
    {
        return $user->id === $borrowRequest->requester_id || $user->hasPermission('BORROW_APPROVE') || $user->hasPermission('BORROW_ISSUE');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('BORROW_CREATE');
    }

    public function approve(User $user, BorrowRequest $borrowRequest): bool
    {
        return $user->hasPermission('BORROW_APPROVE');
    }

    public function reject(User $user, BorrowRequest $borrowRequest): bool
    {
        return $user->hasPermission('BORROW_REJECT');
    }

    public function cancel(User $user, BorrowRequest $borrowRequest): bool
    {
        return $user->id === $borrowRequest->requester_id || $user->hasPermission('BORROW_APPROVE');
    }

    public function issue(User $user, BorrowRequest $borrowRequest): bool
    {
        return $user->hasPermission('BORROW_ISSUE');
    }

    public function return(User $user, BorrowRequest $borrowRequest): bool
    {
        return $user->hasPermission('RETURN_APPROVE');
    }
}
