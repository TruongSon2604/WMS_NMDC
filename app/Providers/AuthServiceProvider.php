<?php

namespace App\Providers;

use App\Models\BorrowRequest;
use App\Models\Department;
use App\Models\Material;
use App\Models\MaterialCategory;
use App\Models\MaterialUnit;
use App\Models\Notification;
use App\Models\User;
use App\Models\Warehouse;
use App\Policies\BorrowRequestPolicy;
use App\Policies\MasterDataPolicy;
use App\Policies\MaterialPolicy;
use App\Policies\NotificationPolicy;
use App\Policies\UserPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as BaseAuthServiceProvider;
use Illuminate\Support\Facades\Gate;

class AuthServiceProvider extends BaseAuthServiceProvider
{
    /**
     * The policy mappings for the application.
     *
     * @var array<class-string, class-string>
     */
    protected $policies = [
        BorrowRequest::class => BorrowRequestPolicy::class,
        Department::class => MasterDataPolicy::class,
        Material::class => MaterialPolicy::class,
        MaterialCategory::class => MasterDataPolicy::class,
        MaterialUnit::class => MasterDataPolicy::class,
        Notification::class => NotificationPolicy::class,
        User::class => UserPolicy::class,
        Warehouse::class => MasterDataPolicy::class,
    ];

    /**
     * Register any authentication / authorization services.
     */
    public function boot(): void
    {
        $this->registerPolicies();

        Gate::before(function (?User $user, string $ability): ?bool {
            if ($user && $user->hasRole('ADMIN')) {
                return true;
            }

            return null;
        });
    }
}
