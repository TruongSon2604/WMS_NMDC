import React, { useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    ArrowUpRight,
    Bell,
    Boxes,
    ClipboardList,
    Database,
    LayoutDashboard,
    LogIn,
    MapPinned,
    Menu,
    PackageSearch,
    ShieldCheck,
    Warehouse,
    Wrench,
} from 'lucide-react';

import { apiRequest, getAuthToken } from './lib/api';
import { masterDataCards, mockBorrowRequests, mockIncidents, mockInventory, mockKpis, mockMaterials, mockNotifications } from './data/mockData';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60,
            refetchOnWindowFocus: false,
        },
    },
});

const NAV_ITEMS = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Vật tư', to: '/materials', icon: Boxes },
    { label: 'Tồn kho', to: '/inventory', icon: Warehouse },
    { label: 'Yêu cầu mượn', to: '/borrow-requests', icon: ClipboardList },
    { label: 'Sự cố', to: '/incidents', icon: Wrench },
    { label: 'Master Data', to: '/master-data', icon: Database },
    { label: 'Thông báo', to: '/notifications', icon: Bell },
];

const statusClassMap = {
    ACTIVE: 'status-active',
    PENDING: 'status-pending',
    APPROVED: 'status-approved',
    ISSUED: 'status-issued',
    OPEN: 'status-open',
    RESOLVED: 'status-resolved',
};

function AppShell() {
    const location = useLocation();
    const token = getAuthToken();

    const showSidebar = token && location.pathname !== '/login';

    return (
        <div className="min-h-screen bg-slate-100">
            {showSidebar ? (
                <div className="flex min-h-screen">
                    <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-slate-900 p-5 text-slate-100 lg:block">
                        <div className="mb-8 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                                <Warehouse className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-[0.22em] text-slate-400">WMS</p>
                                <h1 className="text-lg font-semibold">Warehouse OS</h1>
                            </div>
                        </div>

                        <nav className="space-y-2">
                            {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                                            isActive
                                                ? 'bg-cyan-500/20 text-cyan-200 shadow-inner'
                                                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                        }`
                                    }
                                >
                                    <Icon className="h-4 w-4" />
                                    {label}
                                </NavLink>
                            ))}
                        </nav>

                        <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-800 p-4">
                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Hoạt động</p>
                            <p className="mt-2 text-xl font-semibold text-white">86%</p>
                            <p className="mt-1 text-sm text-slate-300">Độ bao phủ kho đang hoạt động</p>
                        </div>
                    </aside>

                    <div className="flex-1">
                        <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
                            <div className="flex items-center justify-between px-5 py-4 lg:px-8">
                                <div className="flex items-center gap-3">
                                    <button className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden">
                                        <Menu className="h-4 w-4" />
                                    </button>
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Hệ thống</p>
                                        <h2 className="text-lg font-semibold text-slate-900">Quản lý kho & mượn vật tư</h2>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button className="relative rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50">
                                        <Bell className="h-4 w-4" />
                                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                                            3
                                        </span>
                                    </button>
                                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-100 text-sm font-semibold text-cyan-700">
                                            AD
                                        </div>
                                        <div className="hidden sm:block">
                                            <p className="text-sm font-semibold text-slate-900">Admin</p>
                                            <p className="text-xs text-slate-500">Quản trị</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </header>

                        <main className="px-5 py-6 lg:px-8">
                            <Outlet />
                        </main>
                    </div>
                </div>
            ) : (
                <Outlet />
            )}
        </div>
    );
}

function LoginPage() {
    const handleLogin = (event) => {
        event.preventDefault();
        localStorage.setItem('wms_token', 'demo-token');
        window.location.href = '/dashboard';
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#e0f2fe,_#f8fafc_35%,_#e2e8f0_100%)] p-6">
            <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl lg:grid-cols-2">
                <div className="bg-slate-900 p-8 text-white lg:p-12">
                    <div className="mb-10 flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300">
                            <Warehouse className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs uppercase tracking-[0.25em] text-slate-400">WMS</p>
                            <h1 className="text-2xl font-semibold">Warehouse OS</h1>
                        </div>
                    </div>

                    <h2 className="text-3xl font-semibold leading-tight">
                        Quản lý kho, vật tư và mượn trả trong một hệ thống.
                    </h2>
                    <p className="mt-4 max-w-md text-slate-300">
                        Giúp vận hành kho, duyệt yêu cầu, kiểm soát tồn kho và theo dõi sự cố theo thời gian thực.
                    </p>

                    <div className="mt-10 space-y-4">
                        <FeatureTile icon={PackageSearch} title="Tồn kho minh bạch" text="Theo dõi quantity, reserved, borrowed và vị trí kho rõ ràng." />
                        <FeatureTile icon={ClipboardList} title="Workflow mượn trả" text="Tạo, duyệt, xuất kho, nhận trả và lưu lịch sử hành động." />
                        <FeatureTile icon={ShieldCheck} title="Kiểm soát quyền" text="Phân quyền theo role và permission để tránh thao tác sai." />
                    </div>
                </div>

                <div className="flex items-center justify-center p-8 lg:p-12">
                    <form onSubmit={handleLogin} className="w-full max-w-md space-y-6">
                        <div>
                            <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-700">Đăng nhập</p>
                            <h3 className="mt-2 text-3xl font-semibold text-slate-900">Chào mừng quay lại</h3>
                        </div>

                        <div className="space-y-4">
                            <label className="block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Tên đăng nhập</span>
                                <input
                                    defaultValue="admin"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-cyan-500 focus:bg-white"
                                />
                            </label>

                            <label className="block">
                                <span className="mb-1 block text-sm font-medium text-slate-700">Mật khẩu</span>
                                <input
                                    type="password"
                                    defaultValue="password"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-cyan-500 focus:bg-white"
                                />
                            </label>
                        </div>

                        <button
                            type="submit"
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                        >
                            <LogIn className="h-4 w-4" />
                            Đăng nhập
                        </button>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                            Tài khoản demo: <span className="font-semibold">admin / password</span>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

function FeatureTile({ icon: Icon, title, text }) {
    return (
        <div className="flex gap-3 rounded-2xl border border-slate-700 bg-slate-800/50 p-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                <Icon className="h-5 w-5" />
            </div>
            <div>
                <h3 className="font-semibold text-white">{title}</h3>
                <p className="mt-1 text-sm text-slate-300">{text}</p>
            </div>
        </div>
    );
}

function DashboardPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Tổng quan kho" action="Cập nhật 5 phút trước" />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {mockKpis.map((item) => (
                    <div key={item.label} className="kpi-card">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm text-slate-500">{item.label}</p>
                                <p className="mt-3 text-3xl font-semibold text-slate-900">{item.value}</p>
                            </div>
                            <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700">
                                {item.trend}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.8fr_1fr]">
                <div className="card p-5">
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-slate-900">Xu hướng kho</h3>
                        <span className="text-sm text-slate-500">Tháng này</span>
                    </div>
                    <div className="h-64 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-4">
                        <div className="flex h-full items-end gap-3">
                            {[42, 58, 46, 75, 68, 88, 94].map((value, index) => (
                                <div key={index} className="flex-1 rounded-t-xl bg-gradient-to-t from-cyan-500 to-sky-300" style={{ height: `${value}%` }} />
                            ))}
                        </div>
                    </div>
                </div>

                <div className="card p-5">
                    <h3 className="text-lg font-semibold text-slate-900">Yêu cầu cần chú ý</h3>
                    <div className="mt-4 space-y-3">
                        {mockBorrowRequests.slice(0, 3).map((request) => (
                            <div key={request.id} className="rounded-xl border border-slate-200 p-3">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="font-medium text-slate-900">{request.code}</p>
                                    <span className={`status-badge ${statusClassMap[request.status]}`}>{request.status}</span>
                                </div>
                                <p className="mt-2 text-sm text-slate-600">{request.requester}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function MaterialsPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Quản lý vật tư" action="Thêm vật tư" />

            <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                            <tr>
                                <th className="px-4 py-3 font-medium">Mã</th>
                                <th className="px-4 py-3 font-medium">Tên vật tư</th>
                                <th className="px-4 py-3 font-medium">Nhóm</th>
                                <th className="px-4 py-3 font-medium">ĐVT</th>
                                <th className="px-4 py-3 font-medium">Tồn kho</th>
                                <th className="px-4 py-3 font-medium">Khả dụng</th>
                                <th className="px-4 py-3 font-medium">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                            {mockMaterials.map((item) => (
                                <tr key={item.id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-medium text-slate-900">{item.code}</td>
                                    <td className="px-4 py-3 text-slate-700">{item.name}</td>
                                    <td className="px-4 py-3 text-slate-600">{item.category}</td>
                                    <td className="px-4 py-3 text-slate-600">{item.unit}</td>
                                    <td className="px-4 py-3 text-slate-700">{item.stock}</td>
                                    <td className="px-4 py-3 text-slate-700">{item.available}</td>
                                    <td className="px-4 py-3">
                                        <span className={`status-badge ${statusClassMap[item.status]}`}>{item.status}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function InventoryPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Tồn kho & movement ledger" action="Nhập kho" />

            <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                            <tr>
                                <th className="px-4 py-3 font-medium">Vật tư</th>
                                <th className="px-4 py-3 font-medium">Kho</th>
                                <th className="px-4 py-3 font-medium">Vị trí</th>
                                <th className="px-4 py-3 font-medium">Số lượng</th>
                                <th className="px-4 py-3 font-medium">Reserved</th>
                                <th className="px-4 py-3 font-medium">Borrowed</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                            {mockInventory.map((item) => (
                                <tr key={item.material} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-medium text-slate-900">{item.material}</td>
                                    <td className="px-4 py-3 text-slate-700">{item.warehouse}</td>
                                    <td className="px-4 py-3 text-slate-600">{item.location}</td>
                                    <td className="px-4 py-3 text-slate-700">{item.qty}</td>
                                    <td className="px-4 py-3 text-slate-600">{item.reserved}</td>
                                    <td className="px-4 py-3 text-slate-600">{item.borrowed}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function BorrowRequestsPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Yêu cầu mượn" action="Tạo mới" />

            <div className="grid gap-4 lg:grid-cols-3">
                {mockBorrowRequests.map((request) => (
                    <div key={request.id} className="card p-5">
                        <div className="flex items-center justify-between gap-3">
                            <p className="font-semibold text-slate-900">{request.code}</p>
                            <span className={`status-badge ${statusClassMap[request.status]}`}>{request.status}</span>
                        </div>
                        <div className="mt-4 space-y-2 text-sm text-slate-600">
                            <p>Người yêu cầu: {request.requester}</p>
                            <p>Kho: {request.warehouse}</p>
                            <p>Số vật tư: {request.items}</p>
                        </div>
                        <button className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-3 py-2 text-sm font-medium text-white">
                            Xem chi tiết
                            <ArrowUpRight className="h-4 w-4" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

function IncidentsPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Sự cố vật tư" action="Báo sự cố" />

            <div className="card overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                        <tr>
                            <th className="px-4 py-3 font-medium">Vật tư</th>
                            <th className="px-4 py-3 font-medium">Loại sự cố</th>
                            <th className="px-4 py-3 font-medium">Người báo</th>
                            <th className="px-4 py-3 font-medium">Trạng thái</th>
                            <th className="px-4 py-3 font-medium">Thời gian</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                        {mockIncidents.map((incident) => (
                            <tr key={incident.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 text-slate-800">{incident.material}</td>
                                <td className="px-4 py-3 text-slate-700">{incident.type}</td>
                                <td className="px-4 py-3 text-slate-700">{incident.reporter}</td>
                                <td className="px-4 py-3">
                                    <span className={`status-badge ${statusClassMap[incident.status]}`}>{incident.status}</span>
                                </td>
                                <td className="px-4 py-3 text-slate-500">{incident.time}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function NotificationsPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Thông báo" action="Đánh dấu đã đọc" />

            <div className="space-y-3">
                {mockNotifications.map((notification) => (
                    <div key={notification.id} className={`card p-4 ${notification.read ? 'opacity-70' : ''}`}>
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="font-semibold text-slate-900">{notification.title}</p>
                                <p className="mt-1 text-sm text-slate-600">{notification.message}</p>
                            </div>
                            <span className="text-xs text-slate-500">{notification.time}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function MasterDataPage() {
    return (
        <div className="space-y-6">
            <SectionHeader title="Master Data" action="Import Excel" />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {masterDataCards.map((item) => (
                    <div key={item.label} className="kpi-card">
                        <p className="text-sm text-slate-500">{item.label}</p>
                        <p className="mt-3 text-3xl font-semibold text-slate-900">{item.count}</p>
                    </div>
                ))}
            </div>

            <div className="card p-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-900">Các nhóm dữ liệu</h3>
                    <button className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                        Xuất dữ liệu
                    </button>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {['Phòng ban', 'Kho', 'Nhóm vật tư', 'Đơn vị vật tư'].map((item) => (
                        <div key={item} className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
                            <p className="text-sm font-medium text-slate-700">{item}</p>
                            <p className="mt-2 text-xs text-slate-500">Cập nhật lần cuối: 1 ngày trước</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SectionHeader({ title, action }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div>
                <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Overview</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900">{title}</h2>
            </div>
            <button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
                {action}
            </button>
        </div>
    );
}

function App() {
    const token = getAuthToken();

    return (
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <Routes>
                    <Route element={<AppShell />}>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/" element={token ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/materials" element={<MaterialsPage />} />
                        <Route path="/inventory" element={<InventoryPage />} />
                        <Route path="/borrow-requests" element={<BorrowRequestsPage />} />
                        <Route path="/incidents" element={<IncidentsPage />} />
                        <Route path="/notifications" element={<NotificationsPage />} />
                        <Route path="/master-data" element={<MasterDataPage />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </QueryClientProvider>
    );
}

ReactDOM.createRoot(document.getElementById('app')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);

