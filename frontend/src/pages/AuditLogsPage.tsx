import { useQuery } from '@tanstack/react-query'
import { type ColDef } from 'ag-grid-community'
import { Eye, History, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AgTable } from '../components/AgTable'
import { Modal } from '../components/Modal'
import { Badge, Button, Card } from '../components/ui'
import { apiClient } from '../lib/api'
import type { AuditLog } from '../types'

const defaultLogs: AuditLog[] = [
 
]

export default function AuditLogsPage() {
  const [quickFilter, setQuickFilter] = useState('')
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  const { data: logsData } = useQuery<{ data: AuditLog[] } | AuditLog[]>({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      try {
        return await apiClient.get<any>('/audit-logs?per_page=100')
      } catch {
        return defaultLogs
      }
    },
  })

  const logs: AuditLog[] = Array.isArray(logsData)
    ? logsData
    : (logsData as any)?.data ?? defaultLogs

  const colDefs = useMemo<ColDef<AuditLog>[]>(
    () => [
      {
        headerName: 'Thời gian thao tác',
        field: 'created_at',
        width: 170,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{value}</span>
        ),
      },
      {
        headerName: 'Người thực hiện',
        field: 'user.full_name',
        flex: 1.5,
        cellRenderer: ({ data }: { data?: AuditLog }) => (
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-100">{data?.user?.full_name ?? 'Hệ thống'}</p>
            {data?.user?.username && <p className="font-mono text-[11px] text-slate-400">@{data.user.username}</p>}
          </div>
        ),
      },
      {
        headerName: 'Hành động',
        field: 'action',
        width: 200,
        cellRenderer: ({ value }: { value: string }) => {
          let variant: any = 'info'
          if (value.includes('CREATE')) variant = 'active'
          if (value.includes('REJECT') || value.includes('CANCEL') || value.includes('DELETE')) variant = 'danger'
          if (value.includes('TRANSFER') || value.includes('ADJUST')) variant = 'purple'
          return <Badge variant={variant}>{value}</Badge>
        },
      },
      {
        headerName: 'Đối tượng tác động',
        field: 'entity_type',
        width: 160,
        cellRenderer: ({ data }: { data?: AuditLog }) => (
          <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
            {data?.entity_type} {data?.entity_id ? `#${data.entity_id}` : ''}
          </span>
        ),
      },
      {
        headerName: 'IP Address',
        field: 'ip_address',
        width: 130,
        cellRenderer: ({ value }: { value: string }) => (
          <span className="font-mono text-xs text-slate-400">{value ?? '127.0.0.1'}</span>
        ),
      },
      {
        headerName: 'Chi tiết',
        width: 90,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: AuditLog }) =>
          data ? (
            <button
              type="button"
              onClick={() => {
                setSelectedLog(data)
                setDetailModalOpen(true)
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Xem payload JSON"
            >
              <Eye className="h-4 w-4" />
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
            <History className="h-3.5 w-3.5 text-blue-500" />
            Vết kiểm toán & Bảo mật
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Nhật Ký Kiểm Toán (Audit Trail)</h2>
        </div>
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            placeholder="Tìm theo hành động, người thực hiện, đối tượng..."
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span>Tổng bản ghi:</span>
            <strong className="text-sm font-bold text-slate-900 dark:text-white">{logs.length} sự kiện</strong>
          </div>
        </div>
      </Card>

      {/* AG Grid */}
      <Card>
        <AgTable<AuditLog>
          rowData={logs}
          columnDefs={colDefs}
          height={500}
          quickFilterText={quickFilter}
        />
      </Card>

      {/* Detail JSON Modal */}
      <Modal
        open={detailModalOpen}
        title={`Chi tiết sự kiện #${selectedLog?.id}: ${selectedLog?.action}`}
        onClose={() => setDetailModalOpen(false)}
      >
        {selectedLog && (
          <div className="space-y-4 text-xs font-mono">
            <div>
              <p className="font-semibold text-slate-700 dark:text-slate-300 font-sans mb-1">Dữ liệu trước (Old Data):</p>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-slate-200">
                {JSON.stringify(selectedLog.old_data ?? {}, null, 2)}
              </pre>
            </div>
            <div>
              <p className="font-semibold text-slate-700 dark:text-slate-300 font-sans mb-1">Dữ liệu sau thay đổi (New Data):</p>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-emerald-400">
                {JSON.stringify(selectedLog.new_data ?? {}, null, 2)}
              </pre>
            </div>
            <div className="flex justify-end pt-2">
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
