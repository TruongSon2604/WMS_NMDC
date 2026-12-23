<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BorrowRequest;
use App\Models\InventoryBalance;
use App\Models\Material;
use App\Models\MaterialCategory;
use App\Models\MaterialIncident;
use App\Models\MaterialMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    /**
     * Get system summary KPIs.
     */
    public function kpis(): JsonResponse
    {
        $totalMaterials = Material::count();

        // Total available quantity = sum of max(0, quantity - reserved_quantity)
        $totalAvailable = InventoryBalance::all()->sum(function ($b) {
            return max(0, (float) $b->quantity - (float) $b->reserved_quantity);
        });

        $pendingRequests = BorrowRequest::where('status', 'PENDING')->count();
        $openIncidents = MaterialIncident::where('status', 'OPEN')->count();
        $inProgressIncidents = MaterialIncident::where('status', 'IN_PROGRESS')->count();

        // Low stock count: materials whose total physical quantity is <= min_stock (and min_stock > 0)
        $lowStockCount = Material::where('min_stock', '>', 0)
            ->get()
            ->filter(fn (Material $m) => $m->total_physical_quantity <= (float) $m->min_stock)
            ->count();

        return response()->json([
            'total_materials' => $totalMaterials,
            'total_available_stock' => (float) $totalAvailable,
            'pending_requests' => $pendingRequests,
            'open_incidents' => $openIncidents,
            'in_progress_incidents' => $inProgressIncidents,
            'low_stock_count' => $lowStockCount,
        ]);
    }

    /**
     * Get chart data for dashboard visualization (Recharts / ECharts).
     */
    public function charts(Request $request): JsonResponse
    {
        // 1. Monthly Movements (Last 6 months)
        $sixMonthsAgo = Carbon::now()->subMonths(5)->startOfMonth();
        $movements = MaterialMovement::where('occurred_at', '>=', $sixMonthsAgo)->get();

        // Format month keys
        $monthlyData = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = Carbon::now()->subMonths($i)->format('Y-m');
            $label = Carbon::now()->subMonths($i)->format('m/Y');
            $monthlyData[$m] = [
                'month' => $label,
                'nhap' => 0,
                'xuat' => 0,
                'muon' => 0,
            ];
        }

        foreach ($movements as $mov) {
            $month = Carbon::parse($mov->occurred_at)->format('Y-m');
            if (isset($monthlyData[$month])) {
                $qty = abs((float) $mov->quantity);
                if ($mov->movement_type === 'IMPORT' || $mov->movement_type === 'TRANSFER_IN') {
                    $monthlyData[$month]['nhap'] += $qty;
                } elseif (in_array($mov->movement_type, ['BORROW', 'ISSUE'], true)) {
                    $monthlyData[$month]['muon'] += $qty;
                } elseif (in_array($mov->movement_type, ['RETURN', 'DAMAGE', 'TRANSFER_OUT'], true)) {
                    $monthlyData[$month]['xuat'] += $qty;
                }
            }
        }

        // 2. Category Distribution
        $categories = MaterialCategory::withCount('materials')->get()->map(function ($cat) {
            return [
                'name' => $cat->name,
                'count' => $cat->materials_count,
            ];
        });

        // 3. Stock Alerts (Materials near or below min_stock)
        $stockAlerts = Material::where('min_stock', '>', 0)
            ->with('unit')
            ->get()
            ->map(function (Material $m) {
                $physical = (float) $m->total_physical_quantity;
                $min = (float) $m->min_stock;
                $pct = $min > 0 ? round(($physical / $min) * 100, 1) : 100;

                return [
                    'id' => $m->id,
                    'code' => $m->code,
                    'name' => $m->name,
                    'unit' => $m->unit?->name,
                    'current' => $physical,
                    'min' => $min,
                    'percentage' => $pct,
                ];
            })
            ->filter(fn ($item) => $item['percentage'] <= 100)
            ->sortBy('percentage')
            ->values()
            ->take(10);

        // 4. Top Borrowed Materials
        $topBorrowed = MaterialMovement::whereIn('movement_type', ['BORROW', 'ISSUE'])
            ->with('material.unit')
            ->get()
            ->groupBy('material_id')
            ->map(function ($items, $matId) {
                $first = $items->first();
                $total = $items->sum(fn ($i) => abs((float) $i->quantity));

                return [
                    'material_id' => $matId,
                    'material_name' => $first?->material?->name,
                    'unit' => $first?->material?->unit?->name,
                    'total_borrowed' => (float) $total,
                ];
            })
            ->sortByDesc('total_borrowed')
            ->values()
            ->take(5);

        return response()->json([
            'movement_trend' => array_values($monthlyData),
            'categories' => $categories,
            'stock_alerts' => $stockAlerts,
            'top_borrowed' => $topBorrowed,
        ]);
    }
}
