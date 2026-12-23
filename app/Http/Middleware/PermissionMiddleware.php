<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class PermissionMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  array<string>  $permissions
     */
    public function handle(Request $request, Closure $next, string ...$permissions): mixed
    {
        $user = $request->user();

        if (! $user) {
            abort(401, 'Unauthenticated.');
        }

        $requiredPermissions = collect($permissions)
            ->flatMap(fn (string $permission) => explode(',', $permission))
            ->map(fn (string $permission) => trim($permission))
            ->filter()
            ->all();

        if ($requiredPermissions === []) {
            return $next($request);
        }

        $isAdmin = $user->hasRole('ADMIN');
        $hasPermission = collect($requiredPermissions)
            ->every(fn (string $permission) => $isAdmin || $user->hasPermission($permission));

        if (! $hasPermission) {
            abort(403, 'Bạn không có quyền thực hiện hành động này.');
        }

        return $next($request);
    }
}
