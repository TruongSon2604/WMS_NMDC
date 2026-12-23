import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import { KeyRound, Plus, Shield, Trash2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card, Input, Select } from '../components/ui'
import { apiClient } from '../lib/api'
import { userSchema, type UserFormValues } from '../schemas'
import type { AppUser, Department } from '../types'

const defaultUsers: AppUser[] = [
 ]

export default function UsersPage() {
  const queryClient = useQueryClient()
  const [quickFilter, setQuickFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [rolesModalOpen, setRolesModalOpen] = useState(false)

  // 1. Data queries
  const { data: usersData } = useQuery<{ data: AppUser[] } | AppUser[]>({
    queryKey: ['users'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/users?per_page=100')
      } catch {
        return defaultUsers
      }
    },
  })

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      try {
        return await apiClient.get<Department[]>('/departments')
      } catch {
        return []
      }
    },
  })

  const { data: roles = [] } = useQuery<any[]>({
    queryKey: ['roles'],
    queryFn: async () => {
      try {
        return await apiClient.get<any[]>('/roles')
      } catch {
        return [
          { id: 1, code: 'ADMIN', name: 'Quản trị viên', description: 'Toàn quyền cấu hình và vận hành hệ thống' },
          { id: 2, code: 'MANAGER', name: 'Trưởng phòng / Quản lý', description: 'Phê duyệt phiếu mượn và xem báo cáo' },
          { id: 3, code: 'WAREHOUSE', name: 'Thủ kho', description: 'Xuất nhập kho, điều chuyển, kiểm kê và nhận trả' },
          { id: 4, code: 'STAFF', name: 'Nhân viên', description: 'Tạo phiếu yêu cầu mượn vật tư và báo sự cố' },
        ]
      }
    },
  })

  const users: AppUser[] = Array.isArray(usersData)
    ? usersData
    : (usersData as any)?.data ?? defaultUsers

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: { status: 'ACTIVE' },
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: UserFormValues) => apiClient.post('/users', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setModalOpen(false)
      reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi tạo người dùng'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      alert('Đã xóa người dùng thành công!')
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi xóa người dùng'),
  })

  // Columns
  const colDefs = useMemo<ColDef<AppUser>[]>(
    () => [
      {
        headerName: 'Tài khoản',
        field: 'username',
        width: 150,
        cellRenderer: ({ data }: { data?: AppUser }) => (
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 font-bold text-xs text-blue-700">
              {data?.username?.slice(0, 2).toUpperCase()}
            </div>
            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">{data?.username}</span>
          </div>
        ),
      },
      {
        headerName: 'Họ và tên',
        field: 'full_name',
        flex: 1.5,
      },
      {
        headerName: 'Email liên hệ',
        field: 'email',
        flex: 1.5,
      },
      {
        headerName: 'Số điện thoại',
        field: 'phone',
        width: 130,
        cellRenderer: ({ value }: { value: string }) => value ?? '-',
      },
      {
        headerName: 'Phòng ban',
        field: 'department.name',
        flex: 1.2,
        cellRenderer: ({ data }: { data?: AppUser }) => data?.department?.name ?? 'Tự do',
      },
      {
        headerName: 'Vai trò (Roles)',
        field: 'roles',
        width: 160,
        cellRenderer: ({ data }: { data?: AppUser }) => {
          const rolesList = data?.roles ?? []
          return (
            <div className="flex flex-wrap gap-1">
              {rolesList.map((r: any) => {
                const code = typeof r === 'string' ? r : r.code
                return (
                  <Badge key={code} variant={code === 'ADMIN' ? 'danger' : code === 'MANAGER' ? 'warning' : 'info'}>
                    {code}
                  </Badge>
                )
              })}
            </div>
          )
        },
      },
      {
        headerName: 'Xóa',
        width: 80,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: AppUser }) =>
          data && data.username !== 'admin' ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Bạn có chắc muốn xóa tài khoản "${data.username}"?`)) {
                  deleteMutation.mutate(data.id)
                }
              }}
              className="text-rose-500 hover:text-rose-700"
              title="Xóa tài khoản"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null,
      },
    ],
    [],
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
            <Users className="h-3.5 w-3.5 text-blue-500" />
            Quản trị nhân sự & Phân quyền
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Danh Sách Người Dùng & RBAC</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon={<Shield className="h-4 w-4" />} onClick={() => setRolesModalOpen(true)}>
            Xem nhóm vai trò
          </Button>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Thêm tài khoản
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            placeholder="Tìm theo username, họ tên, email, phòng ban..."
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Tổng nhân sự:</span>
            <strong className="text-sm font-bold text-slate-900 dark:text-white">{users.length} tài khoản</strong>
          </div>
        </div>
      </Card>

      {/* AG Grid */}
      <Card>
        <AgTable<AppUser>
          rowData={users}
          columnDefs={colDefs}
          height={500}
          quickFilterText={quickFilter}
        />
      </Card>

      {/* Create Modal */}
      <Modal open={modalOpen} title="Tạo tài khoản người dùng mới" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Tên đăng nhập *" placeholder="VD: nguyen_van_a" {...register('username')} error={errors.username?.message} />
            <Input label="Họ và tên *" placeholder="VD: Nguyễn Văn A" {...register('full_name')} error={errors.full_name?.message} />
            <Input label="Email liên hệ *" type="email" placeholder="VD: a@wms.com" {...register('email')} error={errors.email?.message} />
            <Input label="Số điện thoại" placeholder="0988..." {...register('phone')} />
            <Input label="Mật khẩu khởi tạo *" type="password" placeholder="••••••••" {...register('password')} error={errors.password?.message} />
            <Select
              label="Phòng ban trực thuộc"
              {...register('department_id')}
              options={[
                { value: '', label: '-- Chọn phòng ban --' },
                ...departments.map((d) => ({ value: String(d.id), label: d.name })),
              ]}
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
              {isSubmitting || createMutation.isPending ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Roles Modal */}
      <Modal open={rolesModalOpen} title="Danh sách Vai trò & Quyền hạn (RBAC)" onClose={() => setRolesModalOpen(false)}>
        <div className="space-y-3">
          {roles.map((r: any) => (
            <div key={r.code} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-blue-500" />
                <h4 className="font-bold text-slate-900 dark:text-white">{r.name}</h4>
                <Badge variant="purple">{r.code}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{r.description}</p>
            </div>
          ))}
          <div className="flex justify-end pt-2">
            <Button variant="secondary" onClick={() => setRolesModalOpen(false)}>Đóng</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
