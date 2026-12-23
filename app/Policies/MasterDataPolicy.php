<?php

namespace App\Policies;

use App\Models\Department;
use App\Models\MaterialCategory;
use App\Models\MaterialUnit;
use App\Models\User;
use App\Models\Warehouse;

class MasterDataPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('MATERIAL_VIEW');
    }

    public function view(User $user, Department|Warehouse|MaterialCategory|MaterialUnit $model): bool
    {
        return $user->hasPermission('MATERIAL_VIEW');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('MATERIAL_UPDATE') || $user->hasPermission('MATERIAL_CREATE');
    }

    public function update(User $user, Department|Warehouse|MaterialCategory|MaterialUnit $model): bool
    {
        return $user->hasPermission('MATERIAL_UPDATE');
    }

    public function delete(User $user, Department|Warehouse|MaterialCategory|MaterialUnit $model): bool
    {
        return $user->hasPermission('MATERIAL_UPDATE');
    }
}
