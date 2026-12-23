<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  array<string>  $roles
     */
    public function handle(Request $request, Closure $next, string ...$roles): mixed
    {
        $user = $request->user();

        if (! $user) {
            abort(401, 'Unauthenticated.');
        }

        $requiredRoles = collect($roles)
            ->flatMap(fn (string $role) => explode(',', $role))
            ->map(fn (string $role) => trim($role))
            ->filter()
            ->all();

        if ($requiredRoles === []) {
            return $next($request);
        }

        $hasRole = collect($requiredRoles)
            ->some(fn (string $role) => $user->hasRole($role) || $user->hasRole('ADMIN'));

        if (! $hasRole) {
            abort(403, 'Bạn không có quyền truy cập theo vai trò này.');
        }

        return $next($request);
    }
}
