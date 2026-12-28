import { Bell, Menu, Search, User as UserIcon, X } from 'lucide-react'
import { useState } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { Sidebar } from './components/Sidebar'
import { ProfileModal } from './components/ProfileModal'
import { useAuthStore, useNotifStore, useUIStore } from './store'

import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import MaterialsPage from './pages/MaterialsPage'
import InventoryPage from './pages/InventoryPage'
import BorrowRequestsPage from './pages/BorrowRequestsPage'
import IncidentsPage from './pages/IncidentsPage'
import NotificationsPage from './pages/NotificationsPage'
import MasterDataPage from './pages/MasterDataPage'
import UsersPage from './pages/UsersPage'
import AuditLogsPage from './pages/AuditLogsPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

// ─── Protected Route ─────────────────────────────────────────────────────────

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { token } = useAuthStore()
  const location = useLocation()
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  return <>{children}</>
}

// ─── Top Header ───────────────────────────────────────────────────────────────

function TopHeader({
  onMobileMenuToggle,
  onOpenProfile,
}: {
  onMobileMenuToggle: () => void
  onOpenProfile: () => void
}) {
  const { user } = useAuthStore()
  const { unreadCount } = useNotifStore()

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onMobileMenuToggle}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Global Search */}
        {/* <div className="relative hidden sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            placeholder="Tìm kiếm nhanh hệ thống... (⌘K)"
            className="w-32 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white xl:w-80"
          />
        </div> */}
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications bell */}
        <Link
          to="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          title="Thông báo"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm">
              {unreadCount}
            </span>
          )}
        </Link>

        {/* User avatar & Profile Trigger */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5 transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800"
          title="Thiết lập tài khoản cá nhân"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white">
            {user?.name?.slice(0, 2).toUpperCase() ?? 'AD'}
          </div>
          <div className="hidden pr-2 text-left sm:block">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">{user?.name ?? 'Admin'}</p>
            <p className="text-[10px] capitalize text-slate-400">{user?.role ?? 'Quản trị'}</p>
          </div>
        </button>
      </div>
    </header>
  )
}

// ─── App Shell ────────────────────────────────────────────────────────────────

function AppShell() {
  const { token } = useAuthStore()
  const { sidebarOpen } = useUIStore()
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const location = useLocation()
  const isLoginPage = location.pathname === '/login'

  if (isLoginPage) {
    return <Outlet />
  }

  if (!token) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Desktop sidebar */}
      <div className={`hidden lg:flex lg:flex-col ${sidebarOpen ? '' : 'lg:hidden'}`}>
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative flex h-full w-64 flex-col">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute right-4 top-5 z-50 flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopHeader
          onMobileMenuToggle={() => setMobileSidebarOpen(true)}
          onOpenProfile={() => setProfileModalOpen(true)}
        />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-screen-2xl px-4 py-6 lg:px-6">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Profile & Password Modal */}
      <ProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <DashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="/materials"
              element={
                <RequireAuth>
                  <MaterialsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/inventory"
              element={
                <RequireAuth>
                  <InventoryPage />
                </RequireAuth>
              }
            />
            <Route
              path="/borrow-requests"
              element={
                <RequireAuth>
                  <BorrowRequestsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/incidents"
              element={
                <RequireAuth>
                  <IncidentsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/notifications"
              element={
                <RequireAuth>
                  <NotificationsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/master-data"
              element={
                <RequireAuth>
                  <MasterDataPage />
                </RequireAuth>
              }
            />
            <Route
              path="/users"
              element={
                <RequireAuth>
                  <UsersPage />
                </RequireAuth>
              }
            />
            <Route
              path="/audit-logs"
              element={
                <RequireAuth>
                  <AuditLogsPage />
                </RequireAuth>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
