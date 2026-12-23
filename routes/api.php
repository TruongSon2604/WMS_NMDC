<?php

use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BorrowWorkflowController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\IncidentController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\MaterialController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| WMS RESTful API Routes (v1)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // Authentication Public Route
    Route::post('/auth/login', [AuthController::class, 'login']);

    // Protected Routes (Sanctum)
    Route::middleware('auth:sanctum')->group(function () {

        // ==========================================
        // Auth & Profile
        // ==========================================
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/change-password', [AuthController::class, 'changePassword']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);

        // ==========================================
        // Dashboard & Analytics
        // ==========================================
        Route::middleware('permission:REPORT_VIEW')->group(function () {
            Route::get('/dashboard/kpis', [DashboardController::class, 'kpis']);
            Route::get('/dashboard/charts', [DashboardController::class, 'charts']);
        });

        // ==========================================
        // Master Data & Catalog
        // ==========================================
        Route::middleware('permission:MATERIAL_VIEW')->group(function () {
            Route::get('/departments', [MasterDataController::class, 'departments']);
            Route::get('/warehouses', [MasterDataController::class, 'warehouses']);
            Route::get('/warehouses/{warehouseId}/locations', [MasterDataController::class, 'warehouseLocations']);
            Route::get('/categories', [MasterDataController::class, 'categories']);
            Route::get('/units', [MasterDataController::class, 'units']);
            Route::get('/assets', [MasterDataController::class, 'assets']);
            Route::get('/assets/{id}', [MasterDataController::class, 'showAsset']);
            Route::get('/materials', [MaterialController::class, 'index']);
            Route::get('/materials/{id}', [MaterialController::class, 'show']);
        });

        Route::middleware('permission:MATERIAL_CREATE')->group(function () {
            Route::post('/departments', [MasterDataController::class, 'storeDepartment']);
            Route::post('/warehouses', [MasterDataController::class, 'storeWarehouse']);
            Route::post('/warehouses/{warehouseId}/locations', [MasterDataController::class, 'storeLocation']);
            Route::post('/categories', [MasterDataController::class, 'storeCategory']);
            Route::post('/units', [MasterDataController::class, 'storeUnit']);
            Route::post('/assets', [MasterDataController::class, 'storeAsset']);
            Route::post('/materials', [MaterialController::class, 'store']);
            Route::post('/master-data/departments/import', [MasterDataController::class, 'importDepartments']);
            Route::post('/master-data/warehouses/import', [MasterDataController::class, 'importWarehouses']);
            Route::post('/master-data/categories/import', [MasterDataController::class, 'importCategories']);
            Route::post('/master-data/units/import', [MasterDataController::class, 'importUnits']);
        });

        Route::middleware('permission:MATERIAL_UPDATE')->group(function () {
            Route::put('/departments/{id}', [MasterDataController::class, 'updateDepartment']);
            Route::delete('/departments/{id}', [MasterDataController::class, 'destroyDepartment']);
            Route::put('/warehouses/{id}', [MasterDataController::class, 'updateWarehouse']);
            Route::delete('/warehouses/{id}', [MasterDataController::class, 'destroyWarehouse']);
            Route::put('/locations/{id}', [MasterDataController::class, 'updateLocation']);
            Route::delete('/locations/{id}', [MasterDataController::class, 'destroyLocation']);
            Route::put('/categories/{id}', [MasterDataController::class, 'updateCategory']);
            Route::delete('/categories/{id}', [MasterDataController::class, 'destroyCategory']);
            Route::put('/units/{id}', [MasterDataController::class, 'updateUnit']);
            Route::delete('/units/{id}', [MasterDataController::class, 'destroyUnit']);
            Route::put('/assets/{id}', [MasterDataController::class, 'updateAsset']);
            Route::delete('/assets/{id}', [MasterDataController::class, 'destroyAsset']);
            Route::put('/materials/{id}', [MaterialController::class, 'update']);
            Route::delete('/materials/{id}', [MaterialController::class, 'destroy']);
        });

        // ==========================================
        // Inventory Management: Balances, Imports, Movements, Transfers & Audits
        // ==========================================
        Route::middleware('permission:MATERIAL_VIEW')->prefix('inventory')->group(function () {
            Route::get('/balances', [InventoryController::class, 'balances']);
            Route::get('/movements', [InventoryController::class, 'movements']);
            Route::get('/low-stock', [InventoryController::class, 'lowStock']);
            Route::get('/summary', [InventoryController::class, 'summary']);
        });

        Route::middleware('permission:MATERIAL_UPDATE')->prefix('inventory')->group(function () {
            Route::post('/import', [InventoryController::class, 'import']);
            Route::post('/transfer', [InventoryController::class, 'transfer']);
            Route::post('/adjust', [InventoryController::class, 'adjust']);
        });

        // ==========================================
        // Borrow, Issue & Return Lifecycle
        // ==========================================
        Route::middleware('permission:MATERIAL_VIEW')->group(function () {
            Route::get('/borrow-requests', [BorrowWorkflowController::class, 'listRequests']);
            Route::get('/borrow-requests/{id}', [BorrowWorkflowController::class, 'showRequest']);
            Route::get('/borrow-issues', [BorrowWorkflowController::class, 'listIssues']);
            Route::get('/borrow-issues/{id}', [BorrowWorkflowController::class, 'showIssue']);
            Route::get('/return-receipts', [BorrowWorkflowController::class, 'listReturns']);
            Route::get('/return-receipts/{id}', [BorrowWorkflowController::class, 'showReturn']);
        });

        Route::middleware('permission:BORROW_CREATE')->group(function () {
            Route::post('/borrow-requests', [BorrowWorkflowController::class, 'createRequest']);
        });

        Route::middleware('permission:BORROW_APPROVE')->group(function () {
            Route::post('/borrow-requests/{id}/approve', [BorrowWorkflowController::class, 'approveRequest']);
        });

        Route::middleware('permission:BORROW_REJECT')->group(function () {
            Route::post('/borrow-requests/{id}/reject', [BorrowWorkflowController::class, 'rejectRequest']);
        });

        Route::middleware('permission:BORROW_ISSUE')->group(function () {
            Route::post('/borrow-requests/{id}/issue', [BorrowWorkflowController::class, 'issueMaterials']);
        });

        Route::middleware('permission:RETURN_APPROVE')->group(function () {
            Route::post('/borrow-issues/{id}/return', [BorrowWorkflowController::class, 'processReturn']);
        });

        Route::middleware('permission:BORROW_CREATE')->group(function () {
            Route::post('/borrow-requests/{id}/cancel', [BorrowWorkflowController::class, 'cancelRequest']);
        });

        // ==========================================
        // Material Incidents
        // ==========================================
        Route::middleware('permission:MATERIAL_VIEW')->group(function () {
            Route::get('/incidents', [IncidentController::class, 'index']);
        });

        Route::middleware('permission:MATERIAL_UPDATE')->group(function () {
            Route::post('/incidents', [IncidentController::class, 'store']);
            Route::post('/incidents/{id}/resolve', [IncidentController::class, 'resolve']);
        });

        // ==========================================
        // In-app Notifications
        // ==========================================
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);

        // ==========================================
        // User Management & RBAC
        // ==========================================
        Route::middleware('permission:USER_MANAGE')->group(function () {
            Route::apiResource('users', UserController::class);
            Route::get('/roles', [UserController::class, 'roles']);
            Route::get('/permissions', [UserController::class, 'permissions']);
        });

        // ==========================================
        // Audit Logs (System Activity Trail)
        // ==========================================
        Route::middleware('permission:REPORT_VIEW')->group(function () {
            Route::get('/audit-logs', [AuditLogController::class, 'index']);
        });
    });
});
