import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import { Check, ClipboardList, Eye, PackageCheck, Plus, RotateCcw, X, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card, Input, Select, statusBadgeMap, statusLabelMap } from '../components/ui'
import { apiClient } from '../lib/api'
import { borrowRequestSchema, type BorrowRequestFormValues } from '../schemas'
import type { BorrowRequest, Department, Material, Warehouse } from '../types'

const defaultRequests: BorrowRequest[] = [
 
]

export default function BorrowRequestsPage() {
  const queryClient = useQueryClient()
  const [quickFilter, setQuickFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<BorrowRequest | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  // 1. Data queries
  const { data: requestsData } = useQuery<{ data: BorrowRequest[] } | BorrowRequest[]>({
    queryKey: ['borrow-requests'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/borrow-requests?per_page=100')
      } catch {
        return defaultRequests
      }
    },
  })

  const { data: materialsData } = useQuery<{ data: Material[] } | Material[]>({
    queryKey: ['materials'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/materials?per_page=100')
      } catch {
        return []
      }
    },
  })

  const { data: warehouses = [] } = useQuery<Warehouse[]>({
    queryKey: ['warehouses'],
    queryFn: async () => {
      try {
        return await apiClient.get<Warehouse[]>('/warehouses')
      } catch {
        return [{ id: 1, code: 'KHO-A', name: 'Kho Trung Tâm (Kho A)', status: 'ACTIVE' }]
      }
    },
  })

  const requests: BorrowRequest[] = Array.isArray(requestsData)
    ? requestsData
    : (requestsData as any)?.data ?? defaultRequests

  const materials: Material[] = Array.isArray(materialsData)
    ? materialsData
    : (materialsData as any)?.data ?? []

  // Create Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BorrowRequestFormValues>({
    resolver: zodResolver(borrowRequestSchema),
    defaultValues: { requested_quantity: 1 },
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: BorrowRequestFormValues) => {
      const payload = {
        warehouse_id: values.warehouse_id,
        department_id: values.department_id,
        purpose: values.purpose,
        expected_return_at: values.expected_return_at,
        items: [
          {
            material_id: values.material_id,
            requested_quantity: values.requested_quantity,
            note: values.note,
          },
        ],
      }
      return apiClient.post('/borrow-requests', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      setModalOpen(false)
      reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi tạo yêu cầu mượn'),
  })

  const approveMutation = useMutation({
    mutationFn: (id: number) => apiClient.post(`/borrow-requests/${id}/approve`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi duyệt yêu cầu'),
  })

  const rejectMutation = useMutation({
    mutationFn: (id: number) => {
      const reason = prompt('Nhập lý do từ chối yêu cầu mượn:')
      if (!reason) throw new Error('Cần có lý do từ chối.')
      return apiClient.post(`/borrow-requests/${id}/reject`, { reason })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi từ chối'),
  })

  const cancelMutation = useMutation({
    mutationFn: (id: number) => {
      if (!confirm('Bạn có chắc chắn muốn hủy phiếu mượn này? Tồn kho đã giữ chỗ sẽ được hoàn lại.')) {
        throw new Error('Hủy thao tác')
      }
      return apiClient.post(`/borrow-requests/${id}/cancel`, { reason: 'Người dùng tự hủy' })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
    },
    onError: (err: any) => {
      if (err.message !== 'Hủy thao tác') alert(err.message || 'Lỗi khi hủy phiếu')
    },
  })

  const issueMutation = useMutation({
    mutationFn: (request: BorrowRequest) => {
      if (!confirm(`Xác nhận xuất kho bàn giao vật tư cho phiếu ${request.request_code}?`)) {
        throw new Error('Hủy thao tác')
      }
      const issueItems = (request.items ?? []).map((it) => ({
        material_id: it.material_id,
        quantity: it.approved_quantity ?? it.requested_quantity,
        condition_status: 'GOOD',
      }))
      return apiClient.post(`/borrow-requests/${request.id}/issue`, {
        items: issueItems,
        note: 'Bàn giao trực tiếp tại quầy kho',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      alert('Đã xuất kho và bàn giao vật tư thành công!')
    },
    onError: (err: any) => {
      if (err.message !== 'Hủy thao tác') alert(err.message || 'Lỗi xuất kho')
    },
  })

  // Table Columns
  const colDefs = useMemo<ColDef<BorrowRequest>[]>(
    () => [
      {
        headerName: 'Mã phiếu',
        field: 'request_code',
        width: 140,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{value}</span>
        ),
      },
      {
        headerName: 'Người yêu cầu',
        field: 'requester.full_name',
        flex: 1.5,
        cellRenderer: ({ data }: { data?: BorrowRequest }) => (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-100">{data?.requester?.full_name}</p>
            <p className="text-xs text-slate-400">{data?.department?.name ?? 'Phòng ban'}</p>
          </div>
        ),
      },
      {
        headerName: 'Kho mượn',
        field: 'warehouse.name',
        flex: 1.2,
      },
      {
        headerName: 'Mục đích',
        field: 'purpose',
        flex: 2,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="truncate text-slate-600 dark:text-slate-300">{value ?? '-'}</span>
        ),
      },
      {
        headerName: 'Hẹn ngày trả',
        field: 'expected_return_at',
        width: 120,
      },
      {
        headerName: 'Trạng thái',
        field: 'status',
        width: 140,
        cellRenderer: ({ value }: { value: string }) => (
          <Badge variant={statusBadgeMap[value] ?? 'gray'}>{statusLabelMap[value] ?? value}</Badge>
        ),
      },
      {
        headerName: 'Thao tác nghiệp vụ',
        width: 220,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: BorrowRequest }) => {
          if (!data) return null
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedRequest(data)
                  setDetailModalOpen(true)
                }}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Xem chi tiết"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>

              {data.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => approveMutation.mutate(data.id)}
                    className="flex h-7 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40"
                    title="Phê duyệt"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Duyệt
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectMutation.mutate(data.id)}
                    className="flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40"
                    title="Từ chối"
                  >
                    <X className="h-3.5 w-3.5" />
                    Từ chối
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelMutation.mutate(data.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    title="Hủy phiếu"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              {data.status === 'APPROVED' && (
                <button
                  type="button"
                  onClick={() => issueMutation.mutate(data)}
                  className="flex h-7 items-center gap-1 rounded-lg bg-indigo-50 px-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/40"
                  title="Xuất kho bàn giao"
                >
                  <PackageCheck className="h-3.5 w-3.5" />
                  Xuất kho
                </button>
              )}
            </div>
          )
        },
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
            <ClipboardList className="h-3.5 w-3.5 text-blue-500" />
            Workflow Mượn & Thu hồi vật tư
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Phiếu Yêu Cầu Mượn</h2>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Tạo phiếu mượn mới
        </Button>
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            placeholder="Tìm theo mã phiếu, người yêu cầu, kho, mục đích..."
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Tổng số:</span>
            <strong className="text-sm font-bold text-slate-900 dark:text-white">{requests.length} phiếu</strong>
          </div>
        </div>
      </Card>

      {/* AG Grid */}
      <Card>
        <AgTable<BorrowRequest>
          rowData={requests}
          columnDefs={colDefs}
          height={500}
          quickFilterText={quickFilter}
        />
      </Card>

      {/* Create Modal */}
      <Modal open={modalOpen} title="Tạo phiếu yêu cầu mượn vật tư" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Kho cấp phát *"
              {...register('warehouse_id')}
              error={errors.warehouse_id?.message}
              options={warehouses.map((w) => ({ value: String(w.id), label: w.name }))}
            />
            <Input
              label="Ngày dự kiến hoàn trả *"
              type="date"
              {...register('expected_return_at')}
              error={errors.expected_return_at?.message}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Vật tư cần mượn *"
              {...register('material_id')}
              error={errors.material_id?.message}
              options={materials.map((m) => ({ value: String(m.id), label: `${m.name} (${m.code})` }))}
            />
            <Input
              label="Số lượng cần mượn *"
              type="number"
              step="any"
              min="1"
              {...register('requested_quantity')}
              error={errors.requested_quantity?.message}
            />
          </div>

          <Input
            label="Mục đích sử dụng *"
            placeholder="VD: Sửa chữa máy biến áp tại phân xưởng 2..."
            {...register('purpose')}
            error={errors.purpose?.message}
          />

          <Input
            label="Ghi chú thêm"
            placeholder="Kèm theo phụ kiện hoặc yêu cầu kiểm tra kỹ..."
            {...register('note')}
          />

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
              {isSubmitting || createMutation.isPending ? 'Đang gửi...' : 'Gửi yêu cầu mượn'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailModalOpen}
        title={`Chi tiết phiếu: ${selectedRequest?.request_code}`}
        onClose={() => setDetailModalOpen(false)}
      >
        {selectedRequest && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <div>
                <p className="text-xs text-slate-400">Người mượn</p>
                <p className="font-bold text-slate-800 dark:text-slate-100">{selectedRequest.requester?.full_name}</p>
                <p className="text-xs text-slate-400">{selectedRequest.requester?.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Kho mượn</p>
                <p className="font-bold text-slate-800 dark:text-slate-100">{selectedRequest.warehouse?.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Ngày yêu cầu</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedRequest.requested_at}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Ngày hẹn trả</p>
                <p className="font-semibold text-blue-600">{selectedRequest.expected_return_at ?? 'Chưa xác định'}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Mục đích</p>
              <p className="mt-1 rounded-lg border border-slate-100 p-2.5 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                {selectedRequest.purpose}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase mb-2">Danh sách vật tư mượn</p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 dark:divide-slate-800">
                {(selectedRequest.items ?? []).map((it) => (
                  <div key={it.id} className="flex items-center justify-between p-3">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{it.material?.name}</p>
                      <p className="text-xs text-slate-400">Mã: {it.material?.code}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-blue-600">SL: {it.requested_quantity}</span>
                      {it.approved_quantity && (
                        <p className="text-xs text-emerald-600">Đã duyệt: {it.approved_quantity}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3">
              <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
