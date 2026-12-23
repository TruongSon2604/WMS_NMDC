import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ClipboardCheck,
  History,
  Layers,
  Plus,
  Warehouse,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card, Input, Select } from '../components/ui'
import { apiClient } from '../lib/api'
import {
  adjustStockSchema,
  importStockSchema,
  transferStockSchema,
  type AdjustStockFormValues,
  type ImportStockFormValues,
  type TransferStockFormValues,
} from '../schemas'
import type { InventoryBalance, Material, MaterialMovement, Warehouse as WarehouseType , WarehouseLocation as WarehouseLocationType} from '../types'

// const defaultBalances: InventoryBalance[] = [
//   { id: 1, material_id: 1, warehouse_id: 1, location_id: 1, quantity: 10, reserved_quantity: 2, borrowed_quantity: 2, material: { id: 1, code: 'VT-KHOAN-01', name: 'Máy khoan bê tông Bosch', min_stock: 2, status: 'ACTIVE' }, warehouse: { id: 1, code: 'KHO-A', name: 'Kho Trung Tâm (Kho A)', status: 'ACTIVE' }, location: { id: 1, warehouse_id: 1, code: 'A-01', status: 'ACTIVE' } },
//   { id: 2, material_id: 2, warehouse_id: 1, location_id: 2, quantity: 5, reserved_quantity: 0, borrowed_quantity: 0, material: { id: 2, code: 'VT-DONGHO-01', name: 'Đồng hồ vạn năng Fluke 101', min_stock: 3, status: 'ACTIVE' }, warehouse: { id: 1, code: 'KHO-A', name: 'Kho Trung Tâm (Kho A)', status: 'ACTIVE' }, location: { id: 2, warehouse_id: 1, code: 'A-02', status: 'ACTIVE' } },
//   { id: 3, material_id: 3, warehouse_id: 2, location_id: 3, quantity: 150, reserved_quantity: 0, borrowed_quantity: 0, material: { id: 3, code: 'VT-DAYDIEN-01', name: 'Dây cáp điện Cadivi 2.5mm', min_stock: 200, status: 'LOW_STOCK' }, warehouse: { id: 2, code: 'KHO-B', name: 'Kho Vật Tư Điện (Kho B)', status: 'ACTIVE' }, location: { id: 3, warehouse_id: 2, code: 'B-01', status: 'ACTIVE' } },
// ]

export default function InventoryPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'balances' | 'movements' | 'low_stock' | 'summary'>('balances')
  const [quickFilter, setQuickFilter] = useState('')

  // Modals state
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [adjustModalOpen, setAdjustModalOpen] = useState(false)

  // 1. Data queries
  const { data: balancesData } = useQuery<{ data: InventoryBalance[] } | InventoryBalance[]>({
    queryKey: ['inventory-balances'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/inventory/balances?per_page=100')
      } catch {
        return []
      }
    },
  })

  const { data: movementsData } = useQuery<{ data: MaterialMovement[] } | MaterialMovement[]>({
    queryKey: ['inventory-movements'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/inventory/movements?per_page=100')
      } catch {
        return []
      }
    },
  })

  const { data: lowStockData } = useQuery<{ items: Material[] }>({
    queryKey: ['inventory-low-stock'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/inventory/low-stock')
      } catch {
        return { items: [] }
      }
    },
  })

  const { data: summaryData = [] } = useQuery<any[]>({
    queryKey: ['inventory-summary'],
    queryFn: async () => {
      try {
        return await apiClient.get<any[]>('/inventory/summary')
      } catch {
        return []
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

  const { data: warehouses = [] } = useQuery<WarehouseType[]>({
    queryKey: ['warehouses'],
    queryFn: async () => {
      try {
        return await apiClient.get<WarehouseType[]>('/warehouses')
      } catch {
        return [
          // { id: 1, code: 'KHO-A', name: 'Kho Trung Tâm (Kho A)', status: 'ACTIVE' },
          // { id: 2, code: 'KHO-B', name: 'Kho Vật Tư Điện (Kho B)', status: 'ACTIVE' },
        ]
      }
    },
  })

  const balances: InventoryBalance[] = Array.isArray(balancesData)
    ? balancesData
    : (balancesData as any)?.data ?? []

  const movements: MaterialMovement[] = Array.isArray(movementsData)
    ? movementsData
    : (movementsData as any)?.data ?? []

  const materials: Material[] = Array.isArray(materialsData)
    ? materialsData
    : (materialsData as any)?.data ?? []

  // Forms
  const importForm = useForm<ImportStockFormValues>({
    resolver: zodResolver(importStockSchema),
    defaultValues: { quantity: 1 },
  })

  const transferForm = useForm<TransferStockFormValues>({
    resolver: zodResolver(transferStockSchema),
    defaultValues: { quantity: 1 },
  })
  const fromWarehouseId = transferForm.watch('from_warehouse_id')
  const toWarehouseId = transferForm.watch('to_warehouse_id')
  const materialId = transferForm.watch('material_id')

  // GET vị trí kho nguồn
const { data: fromLocations = [] } = useQuery<WarehouseLocationType[]>({
  queryKey: ['warehouse-locations', fromWarehouseId],
  queryFn: async () => {
    return await apiClient.get<WarehouseLocationType[]>(
      `/warehouses/${fromWarehouseId}/locations`
    )
  },
  enabled: !!fromWarehouseId,
})

// GET vị trí kho đích
const { data: toLocations = [] } = useQuery<WarehouseLocationType[]>({
  queryKey: ['warehouse-locations', toWarehouseId],
  queryFn: async () => {
    return await apiClient.get<WarehouseLocationType[]>(
      `/warehouses/${toWarehouseId}/locations`
    )
  },
  enabled: !!toWarehouseId,
})
const availableFromLocations = useMemo(() => {
  if (!materialId || !fromWarehouseId) return []

  return fromLocations.filter((location) =>
    balances.some((balance) =>
      Number(balance.material_id) === Number(materialId) &&
      Number(balance.warehouse_id) === Number(fromWarehouseId) &&
      Number(balance.location_id) === Number(location.id) &&
      Number(balance.quantity) - Number(balance.reserved_quantity ?? 0) > 0
    )
  )
}, [fromLocations, balances, materialId, fromWarehouseId])


  const adjustForm = useForm<AdjustStockFormValues>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: { actual_quantity: 0 },
  })

  // Mutations
  const importMutation = useMutation({
    mutationFn: (values: ImportStockFormValues) => apiClient.post('/inventory/import', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      setImportModalOpen(false)
      importForm.reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi nhập kho'),
  })

  const transferMutation = useMutation({
    mutationFn: (values: TransferStockFormValues) => apiClient.post('/inventory/transfer', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-charts'] })
      setTransferModalOpen(false)
      transferForm.reset()
    },
    // onError: (err: any) => alert(err.message || 'Lỗi điều chuyển kho'),
    onError: (err: any) => {
  console.log('Transfer Error:', err);
  console.log('Error Message:', err.message);

  alert(err.message || 'Lỗi điều chuyển kho');
},
  })

  const adjustMutation = useMutation({
    mutationFn: (values: AdjustStockFormValues) => apiClient.post('/inventory/adjust', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      setAdjustModalOpen(false)
      adjustForm.reset()
    },
    onError: (err: any) => alert(err.message || 'Lỗi kiểm kê/điều chỉnh tồn kho'),
  })

  // Columns for Balances
  const balanceCols = useMemo<ColDef<InventoryBalance>[]>(
    () => [
      {
        headerName: 'Vật tư',
        field: 'material.name',
        flex: 2,
        cellRenderer: ({ data }: { data?: InventoryBalance }) => (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-100">{data?.material?.name}</p>
            <p className="font-mono text-[11px] text-slate-400">{data?.material?.code}</p>
          </div>
        ),
      },
      {
        headerName: 'Kho lưu trữ',
        field: 'warehouse.name',
        flex: 1.5,
      },
      {
        headerName: 'Vị trí kệ',
        field: 'location.code',
        width: 110,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-mono font-medium dark:bg-slate-800">
            {value ?? 'Kệ chung'}
          </span>
        ),
      },
      {
        headerName: 'Tồn thực tế',
        field: 'quantity',
        width: 120,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-bold text-slate-900 dark:text-white">{Number(value ?? 0).toLocaleString('vi-VN')}</span>
        ),
      },
      {
        headerName: 'Đang giữ chỗ',
        field: 'reserved_quantity',
        width: 120,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-semibold text-amber-600">{Number(value ?? 0).toLocaleString('vi-VN')}</span>
        ),
      },
      {
        headerName: 'Đang mượn',
        field: 'borrowed_quantity',
        width: 120,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-semibold text-blue-600">{Number(value ?? 0).toLocaleString('vi-VN')}</span>
        ),
      },
      {
        headerName: 'Khả dụng',
        width: 130,
        type: 'numericColumn',
        valueGetter: ({ data }: { data?: InventoryBalance }) =>
          data ? Math.max(0, data.quantity - data.reserved_quantity) : 0,
        cellRenderer: ({ value }: { value: number }) => (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {Number(value ?? 0).toLocaleString('vi-VN')}
          </span>
        ),
      },
    ],
    [],
  )

  // Columns for Movements
  const movementCols = useMemo<ColDef<MaterialMovement>[]>(
    () => [
      {
        headerName: 'Thời gian',
        field: 'occurred_at',
        width: 150,
      },
      {
        headerName: 'Loại dịch chuyển',
        field: 'movement_type',
        width: 140,
        cellRenderer: ({ value }: { value: string }) => {
          const map: Record<string, { label: string; cls: string }> = {
            IMPORT: { label: 'Nhập kho', cls: 'bg-emerald-100 text-emerald-700' },
            TRANSFER_IN: { label: 'Nhận chuyển kho', cls: 'bg-blue-100 text-blue-700' },
            TRANSFER_OUT: { label: 'Xuất chuyển kho', cls: 'bg-amber-100 text-amber-700' },
            BORROW: { label: 'Xuất mượn', cls: 'bg-indigo-100 text-indigo-700' },
            RETURN: { label: 'Tiếp nhận trả', cls: 'bg-violet-100 text-violet-700' },
            ADJUSTMENT: { label: 'Kiểm kê lệch', cls: 'bg-slate-200 text-slate-800' },
            DAMAGE: { label: 'Báo hỏng', cls: 'bg-rose-100 text-rose-700' },
          }
          const item = map[value] ?? { label: value, cls: 'bg-slate-100 text-slate-700' }
          return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}>{item.label}</span>
        },
      },
      {
        headerName: 'Vật tư',
        field: 'material.name',
        flex: 1.5,
      },
      {
        headerName: 'Kho',
        field: 'warehouse.name',
        flex: 1.2,
      },
      {
        headerName: 'Số lượng',
        field: 'quantity',
        width: 110,
        type: 'numericColumn',
        cellRenderer: ({ value }: { value: number }) => (
          <span className={`font-bold ${value > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {value > 0 ? `+${value}` : value}
          </span>
        ),
      },
      {
        headerName: 'Ghi chú / Chứng từ',
        field: 'note',
        flex: 2,
        cellRenderer: ({ value }: { value: string }) => <span className="text-xs text-slate-500">{value ?? '-'}</span>,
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
            <Warehouse className="h-3.5 w-3.5 text-blue-500" />
            Kiểm soát tồn kho & Vận hành
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Quản lý Tồn kho & Kiểm kê</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setImportModalOpen(true)}>
            Nhập kho
          </Button>
          <Button
            variant="secondary"
            icon={<ArrowLeftRight className="h-4 w-4" />}
            onClick={() => setTransferModalOpen(true)}
          >
            Điều chuyển kho
          </Button>
          <Button
            variant="secondary"
            icon={<ClipboardCheck className="h-4 w-4" />}
            onClick={() => setAdjustModalOpen(true)}
          >
            Kiểm kê / Cân bằng tồn
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        {[
          { key: 'balances', label: 'Tồn kho theo vị trí', icon: Layers },
          { key: 'movements', label: 'Nhật ký di chuyển (Ledger)', icon: History },
          { key: 'low_stock', label: 'Cảnh báo tồn kho thấp', icon: AlertTriangle },
          { key: 'summary', label: 'Tổng quan theo kho', icon: Warehouse },
        ].map(({ key, label, icon: Icon }) => (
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
          </button>
        ))}
      </div>

      {/* Content based on Active Tab */}
      {activeTab === 'balances' && (
        <div className="space-y-4">
          <Card className="p-4">
            <input
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
              placeholder="Tìm theo vật tư, kho, vị trí kệ..."
              className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </Card>
          <Card>
            <AgTable<InventoryBalance>
              rowData={balances}
              columnDefs={balanceCols}
              height={480}
              quickFilterText={quickFilter}
            />
          </Card>
        </div>
      )}

      {activeTab === 'movements' && (
        <div className="space-y-4">
          <Card className="p-4">
            <input
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
              placeholder="Tìm theo loại giao dịch, mã phiếu, ghi chú..."
              className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </Card>
          <Card>
            <AgTable<MaterialMovement>
              rowData={movements}
              columnDefs={movementCols}
              height={480}
              quickFilterText={quickFilter}
            />
          </Card>
        </div>
      )}

      {activeTab === 'low_stock' && (
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Danh sách vật tư chạm ngưỡng tồn kho an toàn
            </h3>
            <p className="text-xs text-slate-400">Các mặt hàng cần lên kế hoạch nhập hàng hoặc mua bổ sung</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(lowStockData?.items ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">Không có vật tư nào dưới định mức.</p>
            ) : (
              (lowStockData?.items ?? []).map((m: any) => (
                <div key={m.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">{m.name}</p>
                    <p className="text-xs text-slate-400">Mã: {m.code} | Nhóm: {m.category?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-rose-600">
                      Tồn: {m.total_physical ?? 0} / Định mức: {m.min_stock} {m.unit?.name}
                    </p>
                    <p className="text-xs text-slate-400">Thiếu: {Math.max(0, m.min_stock - (m.total_physical ?? 0))}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {activeTab === 'summary' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summaryData.map((wh) => (
            <Card key={wh.warehouse_id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-blue-600">{wh.code}</span>
                  <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{wh.name}</h4>
                  <p className="text-xs text-slate-400">{wh.locations_count} vị trí kệ</p>
                </div>
                <Warehouse className="h-6 w-6 text-slate-400" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-400">Tổng tồn</p>
                  <p className="font-bold text-slate-900 dark:text-white">{wh.total_quantity}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Khả dụng</p>
                  <p className="font-bold text-emerald-600">{wh.total_available}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Đang giữ chỗ</p>
                  <p className="font-bold text-amber-600">{wh.total_reserved}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Đang xuất mượn</p>
                  <p className="font-bold text-blue-600">{wh.total_borrowed}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal: Inbound Stock (Nhập kho) */}
      <Modal open={importModalOpen} title="Nhập kho vật tư (Inbound)" onClose={() => setImportModalOpen(false)}>
        <form onSubmit={importForm.handleSubmit((v) => importMutation.mutate(v))} className="space-y-4">
          <Select
            label="Chọn vật tư *"
            {...importForm.register('material_id')}
            error={importForm.formState.errors.material_id?.message}
            options={materials.map((m) => ({ value: String(m.id), label: `${m.name} (${m.code})` }))}
          />
          <Select
            label="Chọn kho nhập *"
            {...importForm.register('warehouse_id')}
            error={importForm.formState.errors.warehouse_id?.message}
            options={warehouses.map((w) => ({ value: String(w.id), label: `${w.name} (${w.code})` }))}
          />
          <Input
            label="Số lượng nhập *"
            type="number"
            step="any"
            min="0.01"
            {...importForm.register('quantity')}
            error={importForm.formState.errors.quantity?.message}
          />
          <Input
            label="Ghi chú / Số hóa đơn chứng từ"
            placeholder="VD: Hóa đơn VAT số 0019283..."
            {...importForm.register('note')}
          />
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setImportModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={importMutation.isPending}>
              {importMutation.isPending ? 'Đang nhập...' : 'Xác nhận nhập kho'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Transfer Stock (Điều chuyển kho) */}
      <Modal open={transferModalOpen} title="Điều chuyển vật tư liên kho" onClose={() => setTransferModalOpen(false)}>
        <form onSubmit={transferForm.handleSubmit((v) => transferMutation.mutate(v))} className="space-y-4">
          <Select
            label="Vật tư cần chuyển *"
            {...transferForm.register('material_id')}
            error={transferForm.formState.errors.material_id?.message}
            options={materials.map((m) => ({ value: String(m.id), label: `${m.name} (${m.code})` }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Kho nguồn (Xuất đi) *"
              {...transferForm.register('from_warehouse_id')}
              error={transferForm.formState.errors.from_warehouse_id?.message}
              options={warehouses.map((w) => ({ value: String(w.id), label: w.name }))}
            />
            <Select
              label="Kho đích (Nhận đến) *"
              {...transferForm.register('to_warehouse_id')}
              error={transferForm.formState.errors.to_warehouse_id?.message}
              options={warehouses.map((w) => ({ value: String(w.id), label: w.name }))}
            />
          </div>
        
              <div className="grid gap-4 sm:grid-cols-2">
                    <Select
            label="Vị trí nguồn (Xuất đi) *"
            {...transferForm.register('from_location_id')}
            error={transferForm.formState.errors.from_location_id?.message}
            options={availableFromLocations.map((l) => ({
              value: String(l.id),
              label: `${l.code} - ${l.name ?? 'Chưa đặt tên'}`,
            }))}
          />

          <Select
  label="Vị trí đích (Nhận đến) *"
  {...transferForm.register('to_location_id')}
  error={transferForm.formState.errors.to_location_id?.message}
  options={toLocations.map((l) => ({
    value: String(l.id),
    label: `${l.code} - ${l.name ?? 'Chưa đặt tên'}`,
  }))}
/>
          </div>
        
          <Input
            label="Số lượng chuyển *"
            type="number"
            step="any"
            min="0.01"
            {...transferForm.register('quantity')}
            error={transferForm.formState.errors.quantity?.message}
          />
          <Input
            label="Lý do / Lệnh điều chuyển"
            placeholder="VD: Lệnh điều chuyển số 24/LDC..."
            {...transferForm.register('note')}
          />
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setTransferModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={transferMutation.isPending}>
              {transferMutation.isPending ? 'Đang chuyển...' : 'Xác nhận điều chuyển'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Adjust Stock (Kiểm kê / Cân bằng) */}
      <Modal open={adjustModalOpen} title="Kiểm kê & Điều chỉnh tồn kho" onClose={() => setAdjustModalOpen(false)}>
        <form onSubmit={adjustForm.handleSubmit((v) => adjustMutation.mutate(v))} className="space-y-4">
          <Select
            label="Vật tư kiểm kê *"
            {...adjustForm.register('material_id')}
            error={adjustForm.formState.errors.material_id?.message}
            options={materials.map((m) => ({ value: String(m.id), label: `${m.name} (${m.code})` }))}
          />
          <Select
            label="Kho kiểm kê *"
            {...adjustForm.register('warehouse_id')}
            error={adjustForm.formState.errors.warehouse_id?.message}
            options={warehouses.map((w) => ({ value: String(w.id), label: w.name }))}
          />
          <Input
            label="Số lượng thực tế sau kiểm đếm *"
            type="number"
            step="any"
            min="0"
            {...adjustForm.register('actual_quantity')}
            error={adjustForm.formState.errors.actual_quantity?.message}
          />
          <Input
            label="Lý do điều chỉnh lệch tồn *"
            placeholder="VD: Hao hụt tự nhiên / Kiểm kê thừa định kỳ..."
            {...adjustForm.register('reason')}
            error={adjustForm.formState.errors.reason?.message}
          />
          <Input
            label="Ghi chú chi tiết biên bản"
            placeholder="Biên bản kiểm kê số..."
            {...adjustForm.register('note')}
          />
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setAdjustModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={adjustMutation.isPending}>
              {adjustMutation.isPending ? 'Đang lưu...' : 'Xác nhận cân bằng'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
