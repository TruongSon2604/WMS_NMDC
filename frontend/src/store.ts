import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ─── Auth Store ─────────────────────────────────────────────────────────────

type AuthState = {
  token: string | null
  user: { name: string; role: string; email: string } | null
  setToken: (token: string | null) => void
  setUser: (user: AuthState['user']) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setToken: (token) => set({ token }),
      setUser: (user) => set({ user }),
      clearAuth: () => set({ token: null, user: null }),
    }),
    { name: 'wms-auth' },
  ),
)

// ─── UI Store ────────────────────────────────────────────────────────────────

type UIState = {
  sidebarOpen: boolean
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  collapseSidebar: () => void
  expandSidebar: () => void
  theme: 'light' | 'dark'
  toggleTheme: () => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      collapseSidebar: () => set({ sidebarCollapsed: true }),
      expandSidebar: () => set({ sidebarCollapsed: false }),
      theme: 'light',
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
    }),
    { name: 'wms-ui' },
  ),
)

// ─── Notification Store ───────────────────────────────────────────────────────

type NotifState = {
  unreadCount: number
  setUnreadCount: (n: number) => void
  decrementUnread: () => void
}

export const useNotifStore = create<NotifState>((set) => ({
  unreadCount: 2,
  setUnreadCount: (n) => set({ unreadCount: n }),
  decrementUnread: () => set((s) => ({ unreadCount: Math.max(0, s.unreadCount - 1) })),
}))
