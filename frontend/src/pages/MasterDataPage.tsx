import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import {
  Boxes,
  Building,
  Database,
  Layers,
  Plus,
  Scale,
  Trash2,
  Upload,
  Warehouse,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Button, Card, Input, Select } from '../components/ui'
import { apiClient } from '../lib/api'
import {
  categorySchema,
  departmentSchema,
  unitSchema,
  warehouseSchema,
  type CategoryFormValues,
  type DepartmentFormValues,
  type UnitFormValues,
  type WarehouseFormValues,
} from '../schemas'
import type { Department, MaterialAsset, MaterialCategory, MaterialUnit, Warehouse as WarehouseType } from '../types'

export default function MasterDataPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'departments' | 'warehouses' | 'categories' | 'units' | 'assets'>('departments')
  const [modalOpen, setModalOpen] = useState(false)
  const [quickFilter, setQuickFilter] = useState('')

  // 1. Data queries
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      try {
        return await apiClient.get<Department[]>('/departments')
      } catch {
        return [
          // { id: 1, code: 'PB-KT', name: 'Phòng Kỹ Thuật', status: 'ACTIVE' },
          // { id: 2, code: 'PB-SX', name: 'Phòng Sản Xuất', status: 'ACTIVE' },
          // { id: 3, code: 'PB-KHO', name: 'Bộ Phận Kho Vận', status: 'ACTIVE' },
        ]
      }
    },
  })

  const { data: warehouses = [] } = useQuery<WarehouseType[]>({
    queryKey: ['warehouses'],
    queryFn: async () => {
      try {
        return await apiClient.get<WarehouseType[]>('/warehouses')
      } catch {
        return [
          //{ id: 1, code: 'KHO-A', name: 'Kho Trung Tâm (Kho A)', address: 'Số 1 Đại Cồ Việt', status: 'ACTIVE' },
          //{ id: 2, code: 'KHO-B', name: 'Kho Vật Tư Điện (Kho B)', address: 'Số 2 Giải Phóng', status: 'ACTIVE' },
        ]
      }
    },
  })

  const { data: categories = [] } = useQuery<MaterialCategory[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      try {
        return await apiClient.get<MaterialCategory[]>('/categories')
      } catch {
        return [
          // { id: 1, code: 'DC', name: 'Dụng cụ điện', status: 'ACTIVE' },
          // { id: 2, code: 'DO', name: 'Thiết bị đo lường', status: 'ACTIVE' },
          // { id: 3, code: 'DIEN', name: 'Vật tư điện lạnh', status: 'ACTIVE' },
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
        ]
      }
    },
  })

  const { data: assetsData } = useQuery<{ data: MaterialAsset[] } | MaterialAsset[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/assets?per_page=100')
      } catch {
        return []
      }
    },
  })

  const assets: MaterialAsset[] = Array.isArray(assetsData)
    ? assetsData
    : (assetsData as any)?.data ?? []

  // Forms
  const deptForm = useForm<DepartmentFormValues>({ resolver: zodResolver(departmentSchema) })
  const whForm = useForm<WarehouseFormValues>({ resolver: zodResolver(warehouseSchema) })
  const catForm = useForm<CategoryFormValues>({ resolver: zodResolver(categorySchema) })
  const unitForm = useForm<UnitFormValues>({ resolver: zodResolver(unitSchema) })

  // Mutations
  const createDeptMutation = useMutation({
    mutationFn: (values: DepartmentFormValues) => apiClient.post('/departments', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      setModalOpen(false)
      deptForm.reset()
    },
  })

  const deleteDeptMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/departments/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['departments'] }),
  })

  const createWhMutation = useMutation({
    mutationFn: (values: WarehouseFormValues) => apiClient.post('/warehouses', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] })
      setModalOpen(false)
      whForm.reset()
    },
  })

  const deleteWhMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/warehouses/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['warehouses'] }),
  })

  const createCatMutation = useMutation({
    mutationFn: (values: CategoryFormValues) => apiClient.post('/categories', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setModalOpen(false)
      catForm.reset()
    },
  })

  const deleteCatMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/categories/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })

  const createUnitMutation = useMutation({
    mutationFn: (values: UnitFormValues) => apiClient.post('/units', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] })
      setModalOpen(false)
      unitForm.reset()
    },
  })

  const deleteUnitMutation = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/units/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['units'] }),
  })

  // Columns for Departments
  const deptCols = useMemo<ColDef<Department>[]>(
    () => [
      { headerName: 'Mã phòng ban', field: 'code', width: 150 },
      { headerName: 'Tên phòng ban', field: 'name', flex: 2 },
      { headerName: 'Trạng thái', field: 'status', width: 140 },
      {
        headerName: 'Xóa',
        width: 90,
        cellRenderer: ({ data }: { data?: Department }) =>
          data ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Xóa phòng ban ${data.name}?`)) deleteDeptMutation.mutate(data.id)
              }}
              className="text-rose-500 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null,
      },
    ],
    [],
  )

  // Columns for Warehouses
  const whCols = useMemo<ColDef<WarehouseType>[]>(
    () => [
      { headerName: 'Mã kho', field: 'code', width: 140 },
      { headerName: 'Tên kho', field: 'name', flex: 1.5 },
      { headerName: 'Địa chỉ kho', field: 'address', flex: 2 },
      { headerName: 'Trạng thái', field: 'status', width: 120 },
      {
        headerName: 'Xóa',
        width: 90,
        cellRenderer: ({ data }: { data?: WarehouseType }) =>
          data ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Xóa kho ${data.name}?`)) deleteWhMutation.mutate(data.id)
              }}
              className="text-rose-500 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null,
      },
    ],
    [],
  )

  // Columns for Categories
  const catCols = useMemo<ColDef<MaterialCategory>[]>(
    () => [
      { headerName: 'Mã nhóm', field: 'code', width: 140 },
      { headerName: 'Tên nhóm vật tư', field: 'name', flex: 2 },
      { headerName: 'Trạng thái', field: 'status', width: 140 },
      {
        headerName: 'Xóa',
        width: 90,
        cellRenderer: ({ data }: { data?: MaterialCategory }) =>
          data ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Xóa nhóm ${data.name}?`)) deleteCatMutation.mutate(data.id)
              }}
              className="text-rose-500 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null,
      },
    ],
    [],
  )

  // Columns for Units
  const unitCols = useMemo<ColDef<MaterialUnit>[]>(
    () => [
      { headerName: 'Mã đơn vị', field: 'code', width: 140 },
      { headerName: 'Tên đơn vị tính', field: 'name', flex: 2 },
      {
        headerName: 'Xóa',
        width: 90,
        cellRenderer: ({ data }: { data?: MaterialUnit }) =>
          data ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Xóa đơn vị ${data.name}?`)) deleteUnitMutation.mutate(data.id)
              }}
              className="text-rose-500 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null,
      },
    ],
    [],
  )

  // Columns for Assets
  const assetCols = useMemo<ColDef<MaterialAsset>[]>(
    () => [
      { headerName: 'Mã tài sản / Barcode', field: 'asset_code', width: 160 },
      { headerName: 'Serial Number', field: 'serial_number', width: 160 },
      { headerName: 'Vật tư', field: 'material.name', flex: 2 },
      { headerName: 'Kho hiện tại', field: 'warehouse.name', flex: 1.5 },
      { headerName: 'Tình trạng', field: 'condition_status', width: 130 },
      { headerName: 'Trạng thái', field: 'status', width: 130 },
    ],
    [],
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
            <Database className="h-3.5 w-3.5 text-blue-500" />
            Thiết lập danh mục cơ sở
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Master Data Quản Trị</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Thêm mới
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        {[
          { key: 'departments', label: 'Phòng ban', icon: Building, count: departments.length },
          { key: 'warehouses', label: 'Kho bãi', icon: Warehouse, count: warehouses.length },
          { key: 'categories', label: 'Nhóm vật tư', icon: Boxes, count: categories.length },
          { key: 'units', label: 'Đơn vị tính', icon: Scale, count: units.length },
          { key: 'assets', label: 'Tài sản Serial/Barcode', icon: Layers, count: assets.length },
        ].map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key as any)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === key
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800'
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <input
          value={quickFilter}
          onChange={(e) => setQuickFilter(e.target.value)}
          placeholder={`Tìm nhanh trong bảng ${activeTab}...`}
          className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
      </Card>

      {/* AG Grid */}
      <Card>
        {activeTab === 'departments' && (
          <AgTable<Department> rowData={departments} columnDefs={deptCols} height={460} quickFilterText={quickFilter} />
        )}
        {activeTab === 'warehouses' && (
          <AgTable<WarehouseType> rowData={warehouses} columnDefs={whCols} height={460} quickFilterText={quickFilter} />
        )}
        {activeTab === 'categories' && (
          <AgTable<MaterialCategory> rowData={categories} columnDefs={catCols} height={460} quickFilterText={quickFilter} />
        )}
        {activeTab === 'units' && (
          <AgTable<MaterialUnit> rowData={units} columnDefs={unitCols} height={460} quickFilterText={quickFilter} />
        )}
        {activeTab === 'assets' && (
          <AgTable<MaterialAsset> rowData={assets} columnDefs={assetCols} height={460} quickFilterText={quickFilter} />
        )}
      </Card>

      {/* Modals for Create */}
      {activeTab === 'departments' && (
        <Modal open={modalOpen} title="Thêm phòng ban mới" onClose={() => setModalOpen(false)}>
          <form onSubmit={deptForm.handleSubmit((v) => createDeptMutation.mutate(v))} className="space-y-4">
            <Input label="Mã phòng ban *" placeholder="PB-SX..." {...deptForm.register('code')} />
            <Input label="Tên phòng ban *" placeholder="Phòng Sản Xuất..." {...deptForm.register('name')} />
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu phòng ban</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'warehouses' && (
        <Modal open={modalOpen} title="Thêm kho mới" onClose={() => setModalOpen(false)}>
          <form onSubmit={whForm.handleSubmit((v) => createWhMutation.mutate(v))} className="space-y-4">
            <Input label="Mã kho *" placeholder="KHO-C..." {...whForm.register('code')} />
            <Input label="Tên kho *" placeholder="Kho Phụ Kiện..." {...whForm.register('name')} />
            <Input label="Địa chỉ kho" placeholder="Khu công nghiệp..." {...whForm.register('address')} />
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu kho</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'categories' && (
        <Modal open={modalOpen} title="Thêm nhóm vật tư mới" onClose={() => setModalOpen(false)}>
          <form onSubmit={catForm.handleSubmit((v) => createCatMutation.mutate(v))} className="space-y-4">
            <Input label="Mã nhóm *" placeholder="CAT-01..." {...catForm.register('code')} />
            <Input label="Tên nhóm vật tư *" placeholder="Dụng cụ cầm tay..." {...catForm.register('name')} />
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu nhóm vật tư</Button>
            </div>
          </form>
        </Modal>
      )}

      {activeTab === 'units' && (
        <Modal open={modalOpen} title="Thêm đơn vị tính mới" onClose={() => setModalOpen(false)}>
          <form onSubmit={unitForm.handleSubmit((v) => createUnitMutation.mutate(v))} className="space-y-4">
            <Input label="Mã đơn vị *" placeholder="KG / THUNG..." {...unitForm.register('code')} />
            <Input label="Tên đơn vị tính *" placeholder="Kilogram / Thùng..." {...unitForm.register('name')} />
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Hủy</Button>
              <Button type="submit">Lưu đơn vị tính</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
