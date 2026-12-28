import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import {
  AlertCircle,
  Check,
  ClipboardList,
  Eye,
  MapPin,
  PackageCheck,
  Plus,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card, Input, Select, statusBadgeMap, statusLabelMap } from '../components/ui'
import { apiClient } from '../lib/api'
import { borrowRequestSchema, type BorrowRequestFormValues } from '../schemas'
import type {
  BorrowRequest,
  InventoryBalance,
  Material,
  Warehouse,
  WarehouseLocation,
} from '../types'

const toNum = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

const formatQty = (v: unknown): string => toNum(v).toLocaleString('vi-VN', { maximumFractionDigits: 3 })

const getAvailable = (b: InventoryBalance): number =>
  Math.max(0, toNum(b.quantity) - toNum(b.reserved_quantity))

const emptyItem = {
  material_id: 0,
  location_id: '' as '' | number,
  requested_quantity: 1,
  note: '',
}

export default function BorrowRequestsPage() {
  const queryClient = useQueryClient()
  const [quickFilter, setQuickFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<BorrowRequest | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // 1. Queries
  const { data: requestsData } = useQuery<{ data: BorrowRequest[] } | BorrowRequest[]>({
    queryKey: ['borrow-requests'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/borrow-requests?per_page=100')
      } catch {
        return []
      }
    },
  })

  const { data: materialsData } = useQuery<{ data: Material[] } | Material[]>({
    queryKey: ['materials'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/materials?per_page=200')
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
        return []
      }
    },
  })

  const requests: BorrowRequest[] = Array.isArray(requestsData)
    ? requestsData
    : (requestsData as any)?.data ?? []

  const materials: Material[] = Array.isArray(materialsData)
    ? materialsData
    : (materialsData as any)?.data ?? []

  // Create Form with multi-item field array
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BorrowRequestFormValues>({
    resolver: zodResolver(borrowRequestSchema),
    defaultValues: {
      warehouse_id: 0,
      purpose: '',
      expected_return_at: '',
      items: [{ ...emptyItem }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  })

  const watchedWarehouseId = toNum(watch('warehouse_id'))
  const watchedItems = watch('items') ?? []

  // Locations & balances for the selected warehouse
  const { data: warehouseLocations = [], isLoading: loadingLocations } = useQuery<WarehouseLocation[]>({
    queryKey: ['warehouse-locations', watchedWarehouseId],
    queryFn: async () =>
      apiClient.get<WarehouseLocation[]>(`/warehouses/${watchedWarehouseId}/locations`),
    enabled: modalOpen && watchedWarehouseId > 0,
  })

  const { data: warehouseBalancesData, isLoading: loadingBalances } = useQuery<
    { data: InventoryBalance[] } | InventoryBalance[]
  >({
    queryKey: ['inventory-balances', 'warehouse', watchedWarehouseId],
    queryFn: async () =>
      apiClient.get<any>(`/inventory/balances?warehouse_id=${watchedWarehouseId}&per_page=500`),
    enabled: modalOpen && watchedWarehouseId > 0,
  })

  const warehouseBalances: InventoryBalance[] = useMemo(() => {
    const raw = Array.isArray(warehouseBalancesData)
      ? warehouseBalancesData
      : (warehouseBalancesData as any)?.data ?? []
    return raw
  }, [warehouseBalancesData])

  const locationMap = useMemo(() => {
    const map = new Map<number, WarehouseLocation>()
    warehouseLocations.forEach((loc) => map.set(Number(loc.id), loc))
    warehouseBalances.forEach((b) => {
      if (b.location && b.location_id != null) {
        map.set(Number(b.location_id), b.location)
      }
    })
    return map
  }, [warehouseLocations, warehouseBalances])

  const materialMap = useMemo(() => {
    const map = new Map<number, Material>()
    materials.forEach((m) => map.set(Number(m.id), m))
    return map
  }, [materials])

  // Aggregate balances for quick flexible lookup
  const balancesByMaterial = useMemo(() => {
    const map = new Map<number, InventoryBalance[]>()
    warehouseBalances.forEach((b) => {
      const mId = Number(b.material_id)
      const list = map.get(mId) ?? []
      list.push(b)
      map.set(mId, list)
    })
    // Sort locations by available descending
    map.forEach((list) => {
      list.sort((a, b) => getAvailable(b) - getAvailable(a))
    })
    return map
  }, [warehouseBalances])

  const getMaterialTotalStats = (materialId: number) => {
    const list = balancesByMaterial.get(Number(materialId)) ?? []
    return list.reduce(
      (acc, b) => ({
        quantity: acc.quantity + toNum(b.quantity),
        reserved: acc.reserved + toNum(b.reserved_quantity),
        borrowed: acc.borrowed + toNum(b.borrowed_quantity),
        available: acc.available + getAvailable(b),
      }),
      { quantity: 0, reserved: 0, borrowed: 0, available: 0 },
    )
  }

  const getLocationBalance = (materialId: number, locationId: number): InventoryBalance | undefined => {
    const list = balancesByMaterial.get(Number(materialId)) ?? []
    return list.find((b) => Number(b.location_id) === Number(locationId))
  }

  const getOtherRowsQty = (
    currentIndex: number,
    materialId: number,
    locationId: number | null,
  ): number => {
    return watchedItems.reduce((sum, item, idx) => {
      if (idx === currentIndex) return sum
      if (Number(item?.material_id) !== Number(materialId)) return sum
      const itemLoc = item?.location_id === '' || item?.location_id == null ? null : Number(item.location_id)
      if (locationId === null || itemLoc === null || itemLoc === locationId) {
        return sum + toNum(item?.requested_quantity)
      }
      return sum
    }, 0)
  }

  // Live stock validation issues across all rows
  const rowStockWarnings = useMemo(() => {
    return watchedItems.map((item, idx) => {
      const matId = toNum(item?.material_id)
      const reqQty = toNum(item?.requested_quantity)
      if (!watchedWarehouseId || !matId || reqQty <= 0) return null

      const locId = item?.location_id === '' || item?.location_id == null ? null : toNum(item.location_id)

      if (locId !== null) {
        const locBalance = getLocationBalance(matId, locId)
        const availableAtLoc = locBalance ? getAvailable(locBalance) : 0
        const otherQtySameLoc = watchedItems.reduce((sum, other, oIdx) => {
          if (oIdx === idx) return sum
          if (Number(other?.material_id) !== matId) return sum
          if (toNum(other?.location_id) !== locId) return sum
          return sum + toNum(other?.requested_quantity)
        }, 0)
        const remainingForRow = Math.max(0, availableAtLoc - otherQtySameLoc)
        if (reqQty > remainingForRow) {
          const loc = locationMap.get(locId)
          const locLabel = loc ? loc.code : `#${locId}`
          return otherQtySameLoc > 0
            ? `Vượt tồn khả dụng tại ${locLabel} (còn ${formatQty(remainingForRow)} sau khi trừ dòng khác).`
            : `Vượt tồn khả dụng tại ${locLabel} (khả dụng: ${formatQty(availableAtLoc)}).`
        }
      }

      // Always verify warehouse total isn't exceeded across rows
      const totalStats = getMaterialTotalStats(matId)
      const otherQtyTotal = watchedItems.reduce((sum, other, oIdx) => {
        if (oIdx === idx) return sum
        if (Number(other?.material_id) !== matId) return sum
        return sum + toNum(other?.requested_quantity)
      }, 0)
      const remainingWarehouse = Math.max(0, totalStats.available - otherQtyTotal)
      if (reqQty > remainingWarehouse) {
        return `Vượt tổng khả dụng trong kho (khả dụng còn ${formatQty(remainingWarehouse)}).`
      }

      return null
    })
  }, [watchedItems, watchedWarehouseId, balancesByMaterial, locationMap])

  const hasStockError = rowStockWarnings.some(Boolean)

  const totalRequestedQty = watchedItems.reduce(
    (sum, item) => sum + toNum(item?.requested_quantity),
    0,
  )

  const warehouseSummary = useMemo(() => {
    const matIds = new Set<number>()
    let totalAvail = 0
    warehouseBalances.forEach((b) => {
      const avail = getAvailable(b)
      if (avail > 0) {
        matIds.add(Number(b.material_id))
        totalAvail += avail
      }
    })
    return {
      materialCount: matIds.size,
      totalAvailable: totalAvail,
      locationCount: warehouseLocations.length,
    }
  }, [warehouseBalances, warehouseLocations])

  const openCreateModal = () => {
    setSubmitError(null)
    reset({
      warehouse_id: warehouses[0]?.id ? Number(warehouses[0].id) : 0,
      purpose: '',
      expected_return_at: '',
      items: [{ ...emptyItem }],
    })
    setModalOpen(true)
  }

  const handleWarehouseChange = (nextWarehouseId: number) => {
    setValue('warehouse_id', nextWarehouseId, { shouldValidate: true, shouldDirty: true })
    // Reset location selections because locations belong to the selected warehouse
    fields.forEach((_, idx) => {
      setValue(`items.${idx}.location_id`, '', { shouldValidate: false })
    })
  }

  const handleMaterialChange = (index: number, nextMaterialId: number) => {
    setValue(`items.${index}.material_id`, nextMaterialId, { shouldValidate: true, shouldDirty: true })
    setValue(`items.${index}.location_id`, '', { shouldValidate: false })

    // Auto-select the location if the material only exists with stock at a single specific location
    const list = (balancesByMaterial.get(nextMaterialId) ?? []).filter(
      (b) => b.location_id != null && getAvailable(b) > 0,
    )
    if (list.length === 1 && list[0].location_id != null) {
      setValue(`items.${index}.location_id`, Number(list[0].location_id), {
        shouldValidate: true,
        shouldDirty: true,
      })
    }
  }

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: BorrowRequestFormValues) => {
      const payload = {
        warehouse_id: Number(values.warehouse_id),
        department_id:
          values.department_id === '' || values.department_id == null
            ? undefined
            : Number(values.department_id),
        purpose: values.purpose,
        expected_return_at: values.expected_return_at,
        items: values.items.map((it) => ({
          material_id: Number(it.material_id),
          location_id:
            it.location_id === '' || it.location_id == null ? null : Number(it.location_id),
          requested_quantity: Number(it.requested_quantity),
          note: it.note?.trim() || null,
        })),
      }
      return apiClient.post('/borrow-requests', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-balances'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] })
      setSubmitError(null)
      setModalOpen(false)
      reset({
        warehouse_id: 0,
        purpose: '',
        expected_return_at: '',
        items: [{ ...emptyItem }],
      })
    },
    onError: (err: any) => {
      setSubmitError(err?.message || 'Lỗi khi tạo yêu cầu mượn')
    },
  })

  const onSubmit = (values: BorrowRequestFormValues) => {
    setSubmitError(null)
    if (hasStockError) {
      setSubmitError('Vui lòng kiểm tra lại số lượng mượn ở các dòng đang vượt tồn kho khả dụng.')
      return
    }
    createMutation.mutate(values)
  }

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
        location_id: it.location_id ?? null,
        quantity: Number(it.approved_quantity ?? it.requested_quantity),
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
        width: 150,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{value}</span>
        ),
      },
      {
        headerName: 'Người yêu cầu',
        field: 'requester.full_name',
        flex: 1.4,
        cellRenderer: ({ data }: { data?: BorrowRequest }) => (
          <div className="leading-tight">
            <p className="font-semibold text-slate-800 dark:text-slate-100">{data?.requester?.full_name}</p>
            <p className="text-xs text-slate-400">{data?.department?.name ?? 'Phòng ban'}</p>
          </div>
        ),
      },
      {
        headerName: 'Kho mượn',
        field: 'warehouse.name',
        flex: 1.1,
      },
      {
        headerName: 'Vật tư / Vị trí',
        flex: 1.6,
        sortable: false,
        cellRenderer: ({ data }: { data?: BorrowRequest }) => {
          const items = data?.items ?? []
          if (items.length === 0) return <span className="text-xs text-slate-400">-</span>
          const locCodes = Array.from(
            new Set(items.map((it) => it.location?.code).filter(Boolean)),
          ) as string[]
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {items.length} VT
              </span>
              {locCodes.length > 0 ? (
                locCodes.slice(0, 3).map((code) => (
                  <span
                    key={code}
                    className="inline-flex items-center gap-0.5 rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                  >
                    <MapPin className="h-2.5 w-2.5" />
                    {code}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-slate-400">Tự động</span>
              )}
              {locCodes.length > 3 && (
                <span className="text-[11px] text-slate-400">+{locCodes.length - 3}</span>
              )}
            </div>
          )
        },
      },
      {
        headerName: 'Mục đích',
        field: 'purpose',
        flex: 1.6,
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
        width: 130,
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
        <Button icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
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

      {/* Create Modal (Multi-item + flexible location_id + live stock display) */}
      <Modal
        open={modalOpen}
        title="Tạo phiếu yêu cầu mượn vật tư"
        onClose={() => setModalOpen(false)}
        size="xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {submitError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Header fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Kho cấp phát *"
              value={watchedWarehouseId ? String(watchedWarehouseId) : ''}
              onChange={(e) => handleWarehouseChange(toNum(e.target.value))}
              error={errors.warehouse_id?.message}
              options={[
                { value: '', label: '-- Chọn kho cấp phát --' },
                ...warehouses.map((w) => ({ value: String(w.id), label: `${w.name} (${w.code})` })),
              ]}
            />
            <Input
              label="Ngày dự kiến hoàn trả *"
              type="date"
              {...register('expected_return_at')}
              error={errors.expected_return_at?.message}
            />
          </div>

          {watchedWarehouseId > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-2.5 text-xs text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200">
              <span className="font-semibold">
                {loadingBalances || loadingLocations ? 'Đang tải tồn kho theo vị trí...' : 'Tồn kho tại kho đã chọn:'}
              </span>
              {!loadingBalances && !loadingLocations && (
                <>
                  <span>
                    <strong>{warehouseSummary.materialCount}</strong> vật tư khả dụng
                  </span>
                  <span className="text-blue-300 dark:text-blue-700">•</span>
                  <span>
                    <strong>{warehouseSummary.locationCount}</strong> vị trí kệ
                  </span>
                  <span className="text-blue-300 dark:text-blue-700">•</span>
                  <span>
                    Tổng khả dụng: <strong>{formatQty(warehouseSummary.totalAvailable)}</strong>
                  </span>
                </>
              )}
            </div>
          )}

          <Input
            label="Mục đích sử dụng *"
            placeholder="VD: Sửa chữa máy biến áp tại phân xưởng 2..."
            {...register('purpose')}
            error={errors.purpose?.message}
          />

          {/* Multi-item list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Danh sách vật tư mượn ({fields.length})
                </h4>
                <p className="text-xs text-slate-500">
                  Chọn vật tư và bấm chọn vị trí (kệ) linh hoạt hoặc để tự động phân bổ theo kho.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => append({ ...emptyItem })}
              >
                Thêm vật tư
              </Button>
            </div>

            {errors.items?.message && (
              <p className="text-xs text-rose-500">{errors.items.message}</p>
            )}

            <div className="space-y-3">
              {fields.map((field, index) => {
                const rowValue = watchedItems[index]
                const matId = toNum(rowValue?.material_id)
                const rawLocId = rowValue?.location_id
                const locId = rawLocId === '' || rawLocId == null ? null : toNum(rawLocId)
                const selectedMat = matId ? materialMap.get(matId) : undefined
                const unitLabel = selectedMat?.unit?.name ?? ''

                const matBalances = matId ? balancesByMaterial.get(matId) ?? [] : []
                const matTotalStats = matId
                  ? getMaterialTotalStats(matId)
                  : { quantity: 0, reserved: 0, borrowed: 0, available: 0 }
                const selectedLocBalance =
                  matId && locId !== null ? getLocationBalance(matId, locId) : undefined

                const activeStats =
                  locId !== null
                    ? {
                        quantity: toNum(selectedLocBalance?.quantity),
                        reserved: toNum(selectedLocBalance?.reserved_quantity),
                        borrowed: toNum(selectedLocBalance?.borrowed_quantity),
                        available: selectedLocBalance ? getAvailable(selectedLocBalance) : 0,
                      }
                    : matTotalStats

                const otherQty =
                  matId > 0 ? getOtherRowsQty(index, matId, locId) : 0
                const remainingMax = Math.max(0, activeStats.available - otherQty)
                const rowWarning = rowStockWarnings[index]
                const itemErrors = errors.items?.[index]

                // Locations to show in dropdown: prioritize locations with stock, plus any remaining warehouse locations
                const locationOptionIds = new Set<number>()
                const locationOptions = [
                  {
                    value: '',
                    label:
                      matId > 0
                        ? `Tự động phân bổ (Khả dụng kho: ${formatQty(matTotalStats.available)}${unitLabel ? ` ${unitLabel}` : ''})`
                        : 'Tự động phân bổ theo kho',
                  },
                ]

                matBalances.forEach((b) => {
                  if (b.location_id == null) return
                  const idNum = Number(b.location_id)
                  locationOptionIds.add(idNum)
                  const loc = b.location ?? locationMap.get(idNum)
                  const avail = getAvailable(b)
                  const labelName = loc?.name ? ` - ${loc.name}` : ''
                  locationOptions.push({
                    value: String(idNum),
                    label: `${loc?.code ?? `#${idNum}`}${labelName} — Khả dụng: ${formatQty(avail)}${unitLabel ? ` ${unitLabel}` : ''}`,
                  })
                })

                warehouseLocations.forEach((loc) => {
                  if (locationOptionIds.has(Number(loc.id))) return
                  const labelName = loc.name ? ` - ${loc.name}` : ''
                  locationOptions.push({
                    value: String(loc.id),
                    label: `${loc.code}${labelName} — Khả dụng: 0${unitLabel ? ` ${unitLabel}` : ''}`,
                  })
                })

                return (
                  <div
                    key={field.id}
                    className={`rounded-2xl border p-4 transition ${
                      rowWarning
                        ? 'border-rose-300 bg-rose-50/40 dark:border-rose-800 dark:bg-rose-950/20'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-700/70 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                          {index + 1}
                        </span>
                        {selectedMat ? `${selectedMat.name} (${selectedMat.code})` : `Vật tư dòng ${index + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length <= 1}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-500 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-rose-950/40"
                        title="Xóa dòng vật tư"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-12">
                      {/* Material select */}
                      <div className="md:col-span-5">
                        <Select
                          label="Vật tư *"
                          value={matId ? String(matId) : ''}
                          disabled={!watchedWarehouseId}
                          onChange={(e) => handleMaterialChange(index, toNum(e.target.value))}
                          error={itemErrors?.material_id?.message}
                          options={[
                            {
                              value: '',
                              label: watchedWarehouseId
                                ? '-- Chọn vật tư --'
                                : '-- Chọn kho trước --',
                            },
                            ...materials.map((m) => {
                              const avail = watchedWarehouseId
                                ? getMaterialTotalStats(m.id).available
                                : toNum(m.total_available)
                              const u = m.unit?.name ? ` ${m.unit.name}` : ''
                              return {
                                value: String(m.id),
                                label: `${m.name} (${m.code}) — Khả dụng: ${formatQty(avail)}${u}`,
                              }
                            }),
                          ]}
                        />
                      </div>

                      {/* Location select */}
                      <div className="md:col-span-4">
                        <Select
                          label="Vị trí (location)"
                          value={locId !== null ? String(locId) : ''}
                          disabled={!watchedWarehouseId || !matId}
                          onChange={(e) => {
                            const val = e.target.value
                            setValue(
                              `items.${index}.location_id`,
                              val === '' ? '' : Number(val),
                              { shouldValidate: true, shouldDirty: true },
                            )
                          }}
                          error={itemErrors?.location_id?.message as string | undefined}
                          options={locationOptions}
                        />
                      </div>

                      {/* Quantity input */}
                      <div className="md:col-span-3">
                        <Input
                          label={`Số lượng${unitLabel ? ` (${unitLabel})` : ''} *`}
                          type="number"
                          step="any"
                          min="0.01"
                          placeholder="0"
                          {...register(`items.${index}.requested_quantity`)}
                          error={itemErrors?.requested_quantity?.message}
                        />
                      </div>
                    </div>

                    {/* Interactive location stock chips + exact stock breakdown */}
                    {watchedWarehouseId > 0 && matId > 0 && (
                      <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-700/80 dark:bg-slate-900/70">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                            Chọn nhanh vị trí:
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setValue(`items.${index}.location_id`, '', {
                                shouldValidate: true,
                                shouldDirty: true,
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                              locId === null
                                ? 'border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500/30 dark:bg-blue-900/40 dark:text-blue-200'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            Tự động: <strong>{formatQty(matTotalStats.available)}</strong>
                          </button>

                          {matBalances.map((b) => {
                            if (b.location_id == null) {
                              return (
                                <span
                                  key={`null-${b.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  Kệ chung: <strong>{formatQty(getAvailable(b))}</strong>
                                </span>
                              )
                            }
                            const bLocId = Number(b.location_id)
                            const loc = b.location ?? locationMap.get(bLocId)
                            const avail = getAvailable(b)
                            const isSelected = locId === bLocId
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() =>
                                  setValue(`items.${index}.location_id`, bLocId, {
                                    shouldValidate: true,
                                    shouldDirty: true,
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                                  isSelected
                                    ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                                    : avail > 0
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                                      : 'border-slate-200 bg-slate-100 text-slate-400 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800'
                                }`}
                                title={loc?.name ?? loc?.code}
                              >
                                <MapPin className="h-3 w-3" />
                                <span className="font-mono">{loc?.code ?? `#${bLocId}`}</span>
                                <span>•</span>
                                <strong>{formatQty(avail)}</strong>
                                {unitLabel && <span className="opacity-80">{unitLabel}</span>}
                              </button>
                            )
                          })}

                          {matBalances.length === 0 && (
                            <span className="text-xs font-medium text-rose-500">
                              Chưa có tồn kho vật tư này tại kho đã chọn.
                            </span>
                          )}
                        </div>

                        {/* Exact stock breakdown */}
                        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-xs sm:grid-cols-4 dark:border-slate-800">
                          <div>
                            <span className="text-slate-400">
                              {locId !== null ? 'Tồn tại vị trí: ' : 'Tổng tồn kho: '}
                            </span>
                            <strong className="text-slate-800 dark:text-slate-100">
                              {formatQty(activeStats.quantity)}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Đang giữ chỗ: </span>
                            <strong className="text-amber-600 dark:text-amber-400">
                              {formatQty(activeStats.reserved)}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Đang mượn: </span>
                            <strong className="text-blue-600 dark:text-blue-400">
                              {formatQty(activeStats.borrowed)}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400">Khả dụng chọn được: </span>
                            <strong
                              className={
                                remainingMax > 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }
                            >
                              {formatQty(remainingMax)}
                              {unitLabel ? ` ${unitLabel}` : ''}
                            </strong>
                          </div>
                        </div>

                        {rowWarning && (
                          <div className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>{rowWarning}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Optional per-item note */}
                    <div className="mt-3">
                      <Input
                        placeholder="Ghi chú riêng cho vật tư này (tùy chọn: phụ kiện đi kèm, tình trạng...)"
                        {...register(`items.${index}.note`)}
                        className="py-2 text-xs"
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Summary & Footer */}
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Số dòng vật tư: <strong className="text-slate-900 dark:text-white">{fields.length}</strong>
              </span>
              <span>
                Tổng SL yêu cầu:{' '}
                <strong className="text-blue-600 dark:text-blue-400">{formatQty(totalRequestedQty)}</strong>
              </span>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || createMutation.isPending || hasStockError}
              >
                {isSubmitting || createMutation.isPending ? 'Đang gửi...' : 'Gửi yêu cầu mượn'}
              </Button>
            </div>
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
              <p className="text-xs font-semibold uppercase text-slate-400">Mục đích</p>
              <p className="mt-1 rounded-lg border border-slate-100 p-2.5 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                {selectedRequest.purpose}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                Danh sách vật tư mượn ({selectedRequest.items?.length ?? 0})
              </p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {(selectedRequest.items ?? []).map((it) => (
                  <div key={it.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{it.material?.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>Mã: {it.material?.code}</span>
                        {it.location ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                            <MapPin className="h-3 w-3" />
                            {it.location.code}
                            {it.location.name ? ` - ${it.location.name}` : ''}
                          </span>
                        ) : (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Tự động phân bổ
                          </span>
                        )}
                      </div>
                      {it.note && <p className="mt-1 text-xs italic text-slate-500">Ghi chú: {it.note}</p>}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        SL: {formatQty(it.requested_quantity)} {it.material?.unit?.name ?? ''}
                      </span>
                      {it.approved_quantity != null && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">
                          Đã duyệt: {formatQty(it.approved_quantity)} {it.material?.unit?.name ?? ''}
                        </p>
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
