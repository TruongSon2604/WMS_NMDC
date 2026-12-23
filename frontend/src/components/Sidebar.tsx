import {
  Bell,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore, useUIStore } from '../store'
import logoKL from '../assets/logoKL.png';

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Vật tư', to: '/materials', icon: Boxes },
  { label: 'Tồn kho & Kiểm kê', to: '/inventory', icon: Warehouse },
  { label: 'Mượn trả vật tư', to: '/borrow-requests', icon: ClipboardList },
  { label: 'Sự cố & Hỏng hóc', to: '/incidents', icon: Wrench },
  { label: 'Master Data', to: '/master-data', icon: Database },
  { label: 'Người dùng & Quyền', to: '/users', icon: Users },
  { label: 'Nhật ký kiểm toán', to: '/audit-logs', icon: History },
  { label: 'Thông báo', to: '/notifications', icon: Bell },
]

export function Sidebar() {
  const { sidebarCollapsed, collapseSidebar, expandSidebar, theme, toggleTheme } = useUIStore()
  const { clearAuth } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    clearAuth()
    navigate('/login')
  }

  return (
    <aside
      className={`group relative flex h-full flex-col border-r border-slate-200 bg-slate-900 text-slate-100 transition-all duration-300 ease-in-out dark:border-slate-800 ${
        sidebarCollapsed ? 'w-[68px]' : 'w-64'
      }`}
    >
      {/* Toggle button */}
      <button
        type="button"
        onClick={() => (sidebarCollapsed ? expandSidebar() : collapseSidebar())}
        className="absolute -right-3 top-6 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
        title={sidebarCollapsed ? 'Mở rộng' : 'Thu gọn'}
      >
        {sidebarCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>

      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 ${sidebarCollapsed ? 'justify-center px-0' : ''}`}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
          {/* <Warehouse className="h-5 w-5 text-white" /> */}
          <img src={logoKL} alt="Logo" className="" />
        </div>
        {!sidebarCollapsed && (
          <div className="overflow-hidden">
            <p className="text-[9px] font-bold uppercase tracking-widest text-blue-400">ENGINE MANUFACTURING</p>
            <h1 className="truncate text-sm font-bold text-white">EngineWorks WMS</h1>
          </div>
        )}
      </div>

      <div className="mx-3 h-px bg-slate-800" />

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
        {navItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={sidebarCollapsed ? label : undefined}
            className={({ isActive }) =>
              `group/link flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
              } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`h-4 w-4 shrink-0 transition ${isActive ? 'text-white' : 'text-slate-400 group-hover/link:text-slate-200'}`} />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mx-3 h-px bg-slate-800" />

      {/* Bottom actions */}
      <div className={`flex flex-col gap-1 px-2 py-3 ${sidebarCollapsed ? 'items-center' : ''}`}>
        <button
          type="button"
          onClick={toggleTheme}
          title="Đổi theme"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
        >
          {theme === 'light' ? <Moon className="h-4 w-4 shrink-0" /> : <Sun className="h-4 w-4 shrink-0" />}
          {!sidebarCollapsed && <span>{theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}</span>}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title="Đăng xuất"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!sidebarCollapsed && <span>Đăng xuất</span>}
        </button>
      </div>
    </aside>
  )
}
