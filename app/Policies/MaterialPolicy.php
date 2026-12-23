<?php

namespace App\Policies;

use App\Models\Material;
use App\Models\User;

class MaterialPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('MATERIAL_VIEW');
    }

    public function view(User $user, Material $material): bool
    {
        return $user->hasPermission('MATERIAL_VIEW');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('MATERIAL_CREATE');
    }

    public function update(User $user, Material $material): bool
    {
        return $user->hasPermission('MATERIAL_UPDATE');
    }

    public function delete(User $user, Material $material): bool
    {
        return $user->hasPermission('MATERIAL_UPDATE');
    }
}
