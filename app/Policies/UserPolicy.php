<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('USER_MANAGE');
    }

    public function view(User $user, User $model): bool
    {
        return $user->hasPermission('USER_MANAGE') || $user->id === $model->id;
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('USER_MANAGE');
    }

    public function update(User $user, User $model): bool
    {
        return $user->hasPermission('USER_MANAGE') || $user->id === $model->id;
    }

    public function delete(User $user, User $model): bool
    {
        return $user->hasPermission('USER_MANAGE') && $user->id !== $model->id;
    }
}
