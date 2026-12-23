import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import { CheckCircle2, Plus, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card, Input, Select, statusBadgeMap, statusLabelMap } from '../components/ui'
import { apiClient } from '../lib/api'
import { incidentSchema, type IncidentFormValues } from '../schemas'
import type { Incident, Material } from '../types'

const defaultIncidents: Incident[] = [
  // {
  //   id: 1,
  //   material_id: 1,
  //   incident_type: 'Hỏng hóc động cơ',
  //   description: 'Máy khoan Bosch bị kẹt đầu kẹp mang ranh và có mùi khét khi vận hành',
  //   estimated_cost: 350000,
  //   status: 'OPEN',
  //   priority: 'HIGH',
  //   reported_at: '2026-10-29 11:20',
  //   material: { id: 1, code: 'VT-KHOAN-01', name: 'Máy khoan bê tông Bosch', min_stock: 2, status: 'ACTIVE' },
  //   reported_by_user: { id: 1, username: 'nhanvien', full_name: 'Nguyễn Văn A', email: 'a@wms.com' },
  // },
  // {
  //   id: 2,
  //   material_id: 2,
  //   incident_type: 'Đứt dây que đo',
  //   description: 'Que đo màu đỏ của đồng hồ vạn năng bị đứt ngầm',
  //   estimated_cost: 80000,
  //   status: 'RESOLVED',
  //   priority: 'LOW',
  //   reported_at: '2026-10-25 15:45',
  //   material: { id: 2, code: 'VT-DONGHO-01', name: 'Đồng hồ vạn năng Fluke', min_stock: 3, status: 'ACTIVE' },
  //   reported_by_user: { id: 2, username: 'thukho', full_name: 'Trần Thủ Kho', email: 'tk@wms.com' },
  // },
]

export default function IncidentsPage() {
  const queryClient = useQueryClient()
  const [quickFilter, setQuickFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  // 1. Data queries
  const { data: incidentsData } = useQuery<{ data: Incident[] } | Incident[]>({
    queryKey: ['incidents'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/incidents?per_page=100')
      } catch {
        return defaultIncidents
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

  const incidents: Incident[] = Array.isArray(incidentsData)
    ? incidentsData
    : (incidentsData as any)?.data ?? defaultIncidents

  const materials: Material[] = Array.isArray(materialsData)
    ? materialsData
    : (materialsData as any)?.data ?? []

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentSchema),
    defaultValues: { estimated_cost: 0 },
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: IncidentFormValues) => apiClient.post('/incidents', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      setModalOpen(false)
      reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi ghi nhận sự cố'),
  })

  const resolveMutation = useMutation({
    mutationFn: (id: number) => apiClient.post(`/incidents/${id}/resolve`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      alert('Đã xử lý sự cố thành công!')
    },
    onError: (err: any) => alert(err.message || 'Lỗi xử lý sự cố'),
  })

  // Columns
  const colDefs = useMemo<ColDef<Incident>[]>(
    () => [
      {
        headerName: 'Vật tư liên quan',
        field: 'material.name',
        flex: 2,
        cellRenderer: ({ data }: { data?: Incident }) => (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-100">{data?.material?.name}</p>
            <p className="font-mono text-[11px] text-slate-400">{data?.material?.code}</p>
          </div>
        ),
      },
      {
        headerName: 'Loại sự cố',
        field: 'incident_type',
        width: 160,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="font-medium text-slate-700 dark:text-slate-200">{value}</span>
        ),
      },
      {
        headerName: 'Mô tả chi tiết',
        field: 'description',
        flex: 2.5,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="truncate text-slate-600 dark:text-slate-300">{value ?? '-'}</span>
        ),
      },
      {
        headerName: 'Chi phí ước tính',
        field: 'estimated_cost',
        width: 140,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-semibold text-slate-900 dark:text-white">
            {value ? `${Number(value).toLocaleString('vi-VN')} đ` : '-'}
          </span>
        ),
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
        headerName: 'Thao tác',
        width: 140,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: Incident }) =>
          data && data.status !== 'RESOLVED' ? (
            <button
              type="button"
              onClick={() => resolveMutation.mutate(data.id)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã xử lý xong
            </button>
          ) : (
            <span className="text-xs text-slate-400">Đã hoàn tất</span>
          ),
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
            <Wrench className="h-3.5 w-3.5 text-rose-500" />
            Giám sát chất lượng & Hỏng hóc
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Báo cáo Sự Cố Vật Tư</h2>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Báo cáo sự cố mới
        </Button>
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            placeholder="Tìm theo vật tư, loại sự cố, mô tả..."
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Tổng số:</span>
            <strong className="text-sm font-bold text-slate-900 dark:text-white">{incidents.length} sự cố</strong>
          </div>
        </div>
      </Card>

      {/* AG Grid */}
      <Card>
        <AgTable<Incident>
          rowData={incidents}
          columnDefs={colDefs}
          height={500}
          quickFilterText={quickFilter}
        />
      </Card>

      {/* Modal: Report Incident */}
      <Modal open={modalOpen} title="Báo cáo sự cố vật tư / thiết bị" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <Select
            label="Chọn vật tư gặp sự cố *"
            {...register('material_id')}
            error={errors.material_id?.message}
            options={materials.map((m) => ({ value: String(m.id), label: `${m.name} (${m.code})` }))}
          />
          <Input
            label="Loại sự cố *"
            placeholder="VD: Hỏng hóc cơ khí / Cháy cuộn dây / Rơi vỡ..."
            {...register('incident_type')}
            error={errors.incident_type?.message}
          />
          <Input
            label="Mô tả hiện trạng và nguyên nhân *"
            placeholder="Mô tả chi tiết tình trạng..."
            {...register('description')}
            error={errors.description?.message}
          />
          <Input
            label="Chi phí ước tính sửa chữa (VNĐ)"
            type="number"
            min="0"
            {...register('estimated_cost')}
          />
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
              {isSubmitting || createMutation.isPending ? 'Đang gửi...' : 'Ghi nhận sự cố'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
