import { AgGridReact } from 'ag-grid-react'
import { type ColDef, type GridReadyEvent, ModuleRegistry, AllCommunityModule } from 'ag-grid-community'
import { useMemo, useRef } from 'react'

// Register all community modules once
ModuleRegistry.registerModules([AllCommunityModule])

interface AgTableProps<T> {
  rowData: T[]
  columnDefs: ColDef<T>[]
  height?: string | number
  className?: string
  onGridReady?: (event: GridReadyEvent<T>) => void
  quickFilterText?: string
}

export function AgTable<T>({
  rowData,
  columnDefs,
  height = 420,
  className = '',
  onGridReady,
  quickFilterText,
}: AgTableProps<T>) {
  const gridRef = useRef<AgGridReact<T>>(null)

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
      suppressMovable: false,
      flex: 1,
      minWidth: 100,
      cellStyle: {
        display: 'flex',
        alignItems: 'center',
        fontSize: '13px',
        color: '#334155',
      },
    }),
    [],
  )

  return (
    <div
      className={`ag-theme-quartz rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 ${className}`}
      style={{ height }}
    >
      <AgGridReact<T>
        ref={gridRef}
        rowData={rowData}
        columnDefs={columnDefs}
        defaultColDef={defaultColDef}
        onGridReady={onGridReady}
        quickFilterText={quickFilterText}
        animateRows
        rowSelection="multiple"
        suppressCellFocus
        rowHeight={44}
        headerHeight={44}
        pagination
        paginationPageSize={10}
        paginationPageSizeSelector={[10, 20, 50]}
      />
    </div>
  )
}
