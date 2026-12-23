import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  RefreshCw,
  TrendingUp,
  Warehouse,
  Wrench,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '../components/ui'
import { apiClient } from '../lib/api'
import type { DashboardCharts, DashboardKpis } from '../types'

const defaultKpis: DashboardKpis = {
  total_materials: 1284,
  total_available_stock: 8620,
  pending_requests: 24,
  open_incidents: 6,
  in_progress_incidents: 2,
  low_stock_count: 5,
}

const defaultCharts: DashboardCharts = {
  movement_trend: [
    { month: '05/2026', nhap: 120, xuat: 85, muon: 30 },
    { month: '06/2026', nhap: 180, xuat: 140, muon: 45 },
    { month: '07/2026', nhap: 95, xuat: 110, muon: 28 },
    { month: '08/2026', nhap: 220, xuat: 160, muon: 60 },
    { month: '09/2026', nhap: 150, xuat: 130, muon: 42 },
    { month: '10/2026', nhap: 190, xuat: 175, muon: 55 },
  ],
  categories: [
    { name: 'Thiết bị đo', count: 32 },
    { name: 'Vật tư điện', count: 28 },
    { name: 'Bảo hộ LĐ', count: 22 },
    { name: 'Văn phòng phẩm', count: 18 },
  ],
  stock_alerts: [
    { id: 1, code: 'MT-004', name: 'Bút thử điện', unit: 'Cái', current: 4, min: 10, percentage: 40 },
    { id: 2, code: 'MT-008', name: 'Đèn LED 20W', unit: 'Bóng', current: 2, min: 10, percentage: 20 },
    { id: 3, code: 'MT-002', name: 'Dây điện 2.5mm', unit: 'Mét', current: 150, min: 200, percentage: 75 },
  ],
  top_borrowed: [
    { material_id: 1, material_name: 'Máy đo nhiệt độ điện tử', unit: 'Cái', total_borrowed: 45 },
    { material_id: 2, material_name: 'Máy khoan bê tông Bosch', unit: 'Bộ', total_borrowed: 38 },
    { material_id: 3, material_name: 'Đồng hồ vạn năng Fluke', unit: 'Cái', total_borrowed: 29 },
  ],
}

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4']

export default function DashboardPage() {
  const { data: kpis = defaultKpis, isLoading: kpisLoading, refetch: refetchKpis } = useQuery<DashboardKpis>({
    queryKey: ['dashboard-kpis'],
    queryFn: async () => {
      try {
        return await apiClient.get<DashboardKpis>('/dashboard/kpis')
      } catch {
        return defaultKpis
      }
    },
  })

  const { data: charts = defaultCharts, isLoading: chartsLoading, refetch: refetchCharts } = useQuery<DashboardCharts>({
    queryKey: ['dashboard-charts'],
    queryFn: async () => {
      try {
        return await apiClient.get<DashboardCharts>('/dashboard/charts')
      } catch {
        return defaultCharts
      }
    },
  })

  const handleRefresh = () => {
    refetchKpis()
    refetchCharts()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
            <LayoutDashboard className="h-3.5 w-3.5 text-blue-500" />
            Trung tâm giám sát & Báo cáo
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Dashboard Kho Vận</h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${kpisLoading || chartsLoading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total materials */}
        <Card className="p-5 transition hover:shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tổng danh mục</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {kpis.total_materials.toLocaleString('vi-VN')}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
              <Boxes className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-emerald-600">
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Hoạt động bình thường</span>
          </div>
        </Card>

        {/* Total available stock */}
        <Card className="p-5 transition hover:shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tồn kho khả dụng</p>
              <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                {Number(kpis.total_available_stock).toLocaleString('vi-VN')}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
              <Warehouse className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-slate-500">
            <span>Sẵn sàng xuất mượn</span>
          </div>
        </Card>

        {/* Pending requests */}
        <Card className="p-5 transition hover:shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Yêu cầu chờ duyệt</p>
              <p className="mt-2 text-3xl font-bold text-amber-600 dark:text-amber-400">
                {kpis.pending_requests}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
              <ClipboardList className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-amber-600">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Cần phê duyệt từ thủ kho/trưởng phòng</span>
          </div>
        </Card>

        {/* Incidents & Low stock */}
        <Card className="p-5 transition hover:shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sự cố & Tồn kho thấp</p>
              <p className="mt-2 text-3xl font-bold text-rose-600 dark:text-rose-400">
                {kpis.open_incidents} / {kpis.low_stock_count}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
              <Wrench className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs font-medium text-rose-500">
            <ArrowDownRight className="h-3.5 w-3.5" />
            <span>{kpis.open_incidents} sự cố mở, {kpis.low_stock_count} vật tư dưới định mức</span>
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Area Chart - Nhập / Xuất / Mượn */}
        <Card className="col-span-2 p-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Biến động luân chuyển kho</p>
              <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">Xu hướng Nhập - Xuất - Mượn (6 tháng)</h3>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Nhập kho
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Xuất/Trả
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Mượn
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={charts.movement_trend} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
              <defs>
                <linearGradient id="colorNhap" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorXuat" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorMuon" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  fontSize: '13px',
                }}
              />
              <Area type="monotone" dataKey="nhap" stroke="#3b82f6" strokeWidth={2.5} fill="url(#colorNhap)" name="Nhập kho" />
              <Area type="monotone" dataKey="xuat" stroke="#10b981" strokeWidth={2.5} fill="url(#colorXuat)" name="Xuất/Trả" />
              <Area type="monotone" dataKey="muon" stroke="#f59e0b" strokeWidth={2.5} fill="url(#colorMuon)" name="Mượn" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Pie/Donut Chart - Phân bổ danh mục */}
        <Card className="p-5">
          <div className="mb-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Cơ cấu danh mục</p>
            <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">Phân bổ vật tư</h3>
          </div>
          <ResponsiveContainer width="100%" height={170}>
            <PieChart>
              <Pie
                data={charts.categories}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={4}
                dataKey="count"
              >
                {charts.categories.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '13px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 space-y-2">
            {charts.categories.slice(0, 4).map((item, i) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="truncate text-slate-600 dark:text-slate-300">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white">{item.count} loại</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom row: Low Stock alerts & Top borrowed */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Low Stock Alerts */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-500">Cảnh báo tức thời</p>
              <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">Vật tư sắp hết / Tồn thấp</h3>
            </div>
            <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
              {charts.stock_alerts.length} cảnh báo
            </span>
          </div>
          <div className="space-y-3.5">
            {charts.stock_alerts.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">Không có vật tư nào dưới định mức an toàn.</p>
            ) : (
              charts.stock_alerts.slice(0, 4).map((alert) => (
                <div key={alert.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{alert.name}</span>
                    <span className={`text-xs font-bold ${alert.percentage < 50 ? 'text-rose-600' : 'text-amber-600'}`}>
                      {alert.current} / {alert.min} {alert.unit} ({alert.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-2 rounded-full transition-all ${alert.percentage < 50 ? 'bg-rose-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min(alert.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Top Borrowed Materials */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">Tần suất sử dụng</p>
              <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">Top vật tư được mượn nhiều nhất</h3>
            </div>
            <TrendingUp className="h-5 w-5 text-blue-500" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {charts.top_borrowed.map((item, idx) => (
              <div key={item.material_id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{item.material_name}</p>
                    <p className="text-xs text-slate-400">Đơn vị: {item.unit ?? 'Cái'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{item.total_borrowed}</span>
                  <span className="ml-1 text-xs text-slate-400">lượt</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
