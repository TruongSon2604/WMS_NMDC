import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Bell, Check, CheckCircle, Info, XCircle } from 'lucide-react'
import { Button } from '../components/ui'
import { apiClient } from '../lib/api'
import { useNotifStore } from '../store'
import type { NotificationItem } from '../types'

const defaultNotifications: NotificationItem[] = [
  { id: 1, title: 'Yêu cầu mượn cần duyệt', message: 'BR-2026-001 đang chờ phê duyệt từ quản lý kho.', type: 'warning', is_read: false, created_at: '5 phút trước' },
  { id: 2, title: 'Cảnh báo tồn kho thấp', message: 'Bút thử điện và Dây điện 2.5mm đã xuống dưới mức định mức an toàn.', type: 'error', is_read: false, created_at: '25 phút trước' },
  { id: 3, title: 'Phiếu xuất kho hoàn tất', message: 'Phiếu BR-2026-002 đã được bàn giao thành công cho kỹ thuật viên.', type: 'success', is_read: true, created_at: '1 giờ trước' },
  { id: 4, title: 'Điều chuyển kho hoàn tất', message: '2 máy khoan đã được điều chuyển từ Kho A sang Kho B.', type: 'info', is_read: true, created_at: '3 giờ trước' },
]

export default function NotificationsPage() {
  const queryClient = useQueryClient()
  const { setUnreadCount } = useNotifStore()

  const { data: notifData } = useQuery<{ unread_count: number; notifications: { data: NotificationItem[] } }>({
    queryKey: ['notifications'],
    queryFn: async () => {
      try {
        const res = await apiClient.get<any>('/notifications')
        if (res?.unread_count !== undefined) {
          setUnreadCount(res.unread_count)
        }
        return res
      } catch {
        return {
          unread_count: 2,
          notifications: { data: defaultNotifications },
        }
      }
    },
  })

  const rawList: NotificationItem[] =
    notifData?.notifications?.data ?? defaultNotifications

  const markReadMutation = useMutation({
    mutationFn: (id: number) => apiClient.post(`/notifications/${id}/read`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: () => apiClient.post('/notifications/read-all', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      setUnreadCount(0)
    },
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
            <Bell className="h-3.5 w-3.5 text-blue-500" />
            Hộp thư hệ thống
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Thông Báo Vận Hành</h2>
        </div>
        <Button
          variant="secondary"
          icon={<Check className="h-4 w-4" />}
          onClick={() => markAllReadMutation.mutate()}
          disabled={markAllReadMutation.isPending}
        >
          Đánh dấu đã đọc tất cả
        </Button>
      </div>

      <div className="space-y-3">
        {rawList.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">Không có thông báo nào.</p>
        ) : (
          rawList.map((n) => {
            const isRead = n.is_read
            let icon = <Info className="h-5 w-5 text-blue-500" />
            let borderCls = 'border-l-blue-500'
            if (n.type === 'error' || n.type === 'BORROW_REJECTED') {
              icon = <XCircle className="h-5 w-5 text-rose-500" />
              borderCls = 'border-l-rose-500'
            } else if (n.type === 'warning' || n.type?.includes('PENDING')) {
              icon = <AlertTriangle className="h-5 w-5 text-amber-500" />
              borderCls = 'border-l-amber-500'
            } else if (n.type === 'success' || n.type === 'BORROW_APPROVED') {
              icon = <CheckCircle className="h-5 w-5 text-emerald-500" />
              borderCls = 'border-l-emerald-500'
            }

            return (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 rounded-xl border border-l-4 p-4 transition ${borderCls} ${
                  isRead
                    ? 'border-slate-200 bg-white opacity-70 dark:border-slate-800 dark:bg-slate-900'
                    : 'border-slate-300 bg-blue-50/40 shadow-sm dark:border-slate-700 dark:bg-slate-800/80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{icon}</div>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{n.title}</p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                    <span className="mt-2 block text-xs text-slate-400">{n.created_at}</span>
                  </div>
                </div>

                {!isRead && (
                  <button
                    type="button"
                    onClick={() => markReadMutation.mutate(n.id)}
                    className="shrink-0 rounded-lg p-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-slate-700"
                    title="Đánh dấu đã đọc"
                  >
                    Đã đọc
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
