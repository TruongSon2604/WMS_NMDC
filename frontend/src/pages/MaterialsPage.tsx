import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import { Boxes, Edit, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card, Input, Select, statusBadgeMap, statusLabelMap } from '../components/ui'
import { apiClient } from '../lib/api'
import { materialSchema, type MaterialFormValues } from '../schemas'
import type { Material, MaterialCategory, MaterialUnit } from '../types'

const defaultMaterials: Material[] = [
  // { id: 1, code: 'VT-KHOAN-01', name: 'Máy khoan bê tông Bosch GSB 550', category: { id: 1, name: 'Dụng cụ điện' }, unit: { id: 1, name: 'Bộ' }, min_stock: 2, status: 'ACTIVE', total_physical: 10, total_available: 8 },
  // { id: 2, code: 'VT-DONGHO-01', name: 'Đồng hồ vạn năng Fluke 101', category: { id: 2, name: 'Thiết bị đo' }, unit: { id: 2, name: 'Cái' }, min_stock: 3, status: 'ACTIVE', total_physical: 5, total_available: 5 },
  // { id: 3, code: 'VT-DAYDIEN-01', name: 'Dây cáp điện Cadivi 2.5mm', category: { id: 3, name: 'Vật tư điện' }, unit: { id: 3, name: 'Mét' }, min_stock: 200, status: 'LOW_STOCK', total_physical: 150, total_available: 150 },
  // { id: 4, code: 'VT-GIAYA4-01', name: 'Giấy in Double A A4 70gsm', category: { id: 4, name: 'Văn phòng phẩm' }, unit: { id: 4, name: 'Ram' }, min_stock: 20, status: 'ACTIVE', total_physical: 50, total_available: 45 },
  // { id: 5, code: 'VT-KHAUTRANG-01', name: 'Khẩu trang 3M N95 9001', category: { id: 5, name: 'Bảo hộ lao động' }, unit: { id: 5, name: 'Hộp' }, min_stock: 10, status: 'ACTIVE', total_physical: 30, total_available: 30 },
]

export default function MaterialsPage() {
  const queryClient = useQueryClient()
  const [quickFilter, setQuickFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)

  // 1. Fetch Materials
  const { data: materialsData, isLoading } = useQuery<{ data: Material[] } | Material[]>({
    queryKey: ['materials'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/materials?per_page=100')
      } catch {
        return defaultMaterials
      }
    },
  })

  // 2. Fetch Categories & Units for Select Dropdowns
  const { data: categories = [] } = useQuery<MaterialCategory[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      try {
        return await apiClient.get<MaterialCategory[]>('/categories')
      } catch {
        return [
          // { id: 1, code: 'DC', name: 'Dụng cụ điện', status: 'ACTIVE' },
          // { id: 2, code: 'DO', name: 'Thiết bị đo', status: 'ACTIVE' },
          // { id: 3, code: 'DIEN', name: 'Vật tư điện', status: 'ACTIVE' },
          // { id: 4, code: 'VP', name: 'Văn phòng phẩm', status: 'ACTIVE' },
          // { id: 5, code: 'BH', name: 'Bảo hộ lao động', status: 'ACTIVE' },
        ]
      }
    },
  })

  const { data: units = [] } = useQuery<MaterialUnit[]>({
    queryKey: ['units'],
    queryFn: async () => {
      try {
        return await apiClient.get<MaterialUnit[]>('/units')
      } catch {
        return [
          // { id: 1, code: 'BO', name: 'Bộ' },
          // { id: 2, code: 'CAI', name: 'Cái' },
          // { id: 3, code: 'M', name: 'Mét' },
          // { id: 4, code: 'RAM', name: 'Ram' },
          // { id: 5, code: 'HOP', name: 'Hộp' },
        ]
      }
    },
  })

  const rawList = Array.isArray(materialsData)
    ? materialsData
    : (materialsData as any)?.data ?? defaultMaterials

  const materialsList: Material[] = rawList.map((m: any) => ({
    ...m,
    total_physical: m.total_physical ?? m.total_physical_quantity ?? m.stock ?? 0,
    total_available: m.total_available ?? m.total_available_quantity ?? m.available ?? 0,
  }))

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MaterialFormValues>({
    resolver: zodResolver(materialSchema),
    defaultValues: { status: 'ACTIVE', min_stock: 0 },
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: MaterialFormValues) => apiClient.post('/materials', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      setModalOpen(false)
      reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi tạo vật tư'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: MaterialFormValues }) =>
      apiClient.put(`/materials/${id}`, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      setModalOpen(false)
      setEditingMaterial(null)
      reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi cập nhật vật tư'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/materials/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
    },
    onError: (err: any) => alert(err.message || 'Lỗi khi xóa vật tư'),
  })

  const handleOpenCreate = () => {
    setEditingMaterial(null)
    reset({
      code: '',
      name: '',
      category_id: categories[0]?.id ?? 1,
      unit_id: units[0]?.id ?? 1,
      min_stock: 0,
      description: '',
      status: 'ACTIVE',
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (material: Material) => {
    setEditingMaterial(material)
    reset({
      code: material.code,
      name: material.name,
      category_id: material.category_id ?? (material.category?.id as any) ?? 1,
      unit_id: material.unit_id ?? (material.unit?.id as any) ?? 1,
      min_stock: material.min_stock,
      description: material.description ?? '',
      status: material.status,
    })
    setModalOpen(true)
  }

  const handleDelete = (material: Material) => {
    if (confirm(`Bạn có chắc chắn muốn xóa vật tư "${material.name}" (${material.code})?`)) {
      deleteMutation.mutate(material.id)
    }
  }

  const onSubmit = (values: MaterialFormValues) => {
    if (editingMaterial) {
      updateMutation.mutate({ id: editingMaterial.id, values })
    } else {
      createMutation.mutate(values)
    }
  }

  // AG Grid Columns
  const colDefs = useMemo<ColDef<Material>[]>(
    () => [
      {
        headerName: 'Mã vật tư',
        field: 'code',
        width: 140,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">{value}</span>
        ),
      },
      {
        headerName: 'Tên vật tư',
        field: 'name',
        flex: 2,
        cellRenderer: ({ data }: { data?: Material }) => (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-100">{data?.name}</p>
            {data?.description && <p className="text-[11px] text-slate-400 truncate">{data.description}</p>}
          </div>
        ),
      },
      {
        headerName: 'Danh mục',
        width: 150,
        valueGetter: ({ data }: { data?: Material }) => data?.category?.name ?? 'Chưa phân loại',
      },
      {
        headerName: 'Đơn vị',
        width: 90,
        valueGetter: ({ data }: { data?: Material }) => data?.unit?.name ?? 'Cái',
      },
      {
        headerName: 'Tồn thực tế',
        field: 'total_physical',
        width: 120,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-bold text-slate-900 dark:text-white">{Number(value ?? 0).toLocaleString('vi-VN')}</span>
        ),
      },
      {
        headerName: 'Khả dụng',
        field: 'total_available',
        width: 120,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">{Number(value ?? 0).toLocaleString('vi-VN')}</span>
        ),
      },
      {
        headerName: 'Định mức min',
        field: 'min_stock',
        width: 120,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-bold text-orange-600 dark:text-orange-400">{Number(value ?? 0).toLocaleString('vi-VN')}</span>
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
        headerName: 'Hành động',
        width: 120,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: Material }) =>
          data ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleOpenEdit(data)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                title="Sửa"
              >
                <Edit className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(data)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/30"
                title="Xóa"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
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
            <Boxes className="h-3.5 w-3.5 text-blue-500" />
            Danh mục & Định mức tồn kho
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Quản lý Vật tư</h2>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={handleOpenCreate}>
          Thêm vật tư mới
        </Button>
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            placeholder="Tìm nhanh theo tên, mã, danh mục, đơn vị..."
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Tổng số:</span>
            <strong className="text-sm font-bold text-slate-900 dark:text-white">{materialsList.length} vật tư</strong>
          </div>
        </div>
      </Card>

      {/* AG Grid */}
      <Card>
        <AgTable<Material>
          rowData={materialsList}
          columnDefs={colDefs}
          height={500}
          quickFilterText={quickFilter}
        />
      </Card>

      {/* Modal Add / Edit */}
      <Modal
        open={modalOpen}
        title={editingMaterial ? `Sửa vật tư: ${editingMaterial.name}` : 'Thêm vật tư mới'}
        onClose={() => {
          setModalOpen(false)
          setEditingMaterial(null)
          reset()
        }}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Mã vật tư *"
              placeholder="VD: VT-KHOAN-02"
              {...register('code')}
              error={errors.code?.message}
            />
            <Input
              label="Tên vật tư *"
              placeholder="VD: Máy khoan bê tông Bosch"
              {...register('name')}
              error={errors.name?.message}
            />
            <Select
              label="Nhóm vật tư *"
              {...register('category_id')}
              error={errors.category_id?.message}
              options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
            />
            <Select
              label="Đơn vị tính *"
              {...register('unit_id')}
              error={errors.unit_id?.message}
              options={units.map((u) => ({ value: String(u.id), label: u.name }))}
            />
            <Input
              label="Tồn kho an toàn tối thiểu (Min stock)"
              type="number"
              min="0"
              {...register('min_stock')}
              error={errors.min_stock?.message}
            />
            <Select
              label="Trạng thái *"
              {...register('status')}
              options={[
                { value: 'ACTIVE', label: 'Hoạt động bình thường' },
                { value: 'LOW_STOCK', label: 'Tồn kho thấp' },
                { value: 'OUT_OF_STOCK', label: 'Hết hàng' },
              ]}
            />
          </div>
          <Input
            label="Mô tả / Ghi chú kỹ thuật"
            placeholder="Thông số kỹ thuật, bảo hành, ghi chú..."
            {...register('description')}
          />
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setModalOpen(false)
                setEditingMaterial(null)
                reset()
              }}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}>
              {isSubmitting || createMutation.isPending || updateMutation.isPending
                ? 'Đang lưu...'
                : editingMaterial
                  ? 'Cập nhật'
                  : 'Tạo vật tư'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
