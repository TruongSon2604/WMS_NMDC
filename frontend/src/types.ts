export type Role = 'admin' | 'manager' | 'warehouse' | 'staff'

export type AppUser = {
  id: number
  username: string
  full_name: string
  email: string
  phone?: string | null
  department?: { id: number; name: string } | null
  roles?: string[]
  permissions?: string[]
}

export type Department = {
  id: number
  code: string
  name: string
  parent_id?: number | null
  status: string
  children?: Department[]
}

export type Warehouse = {
  id: number
  code: string
  name: string
  address?: string | null
  status: string
  locations?: WarehouseLocation[]
  locations_count?: number
}

export type WarehouseLocation = {
  id: number
  warehouse_id: number
  code: string
  name?: string | null
  status: string
}

export type MaterialCategory = {
  id: number
  code: string
  name: string
  parent_id?: number | null
  status: string
  materials_count?: number
}

export type MaterialUnit = {
  id: number
  code: string
  name: string
}

export type Material = {
  id: number
  code: string
  name: string
  category_id?: number
  unit_id?: number
  category?: { id: number; name: string }
  unit?: { id: number; name: string }
  description?: string | null
  min_stock: number
  track_serial?: boolean
  status: 'ACTIVE' | 'LOW_STOCK' | 'OUT_OF_STOCK'
  total_physical?: number
  total_available?: number
}

export type MaterialAsset = {
  id: number
  material_id: number
  asset_code: string
  serial_number?: string | null
  warehouse_id?: number | null
  location_id?: number | null
  status: string
  condition_status: string
  acquired_at?: string | null
  material?: Material
  warehouse?: Warehouse
  location?: WarehouseLocation
}

export type InventoryBalance = {
  id: number
  material_id: number
  warehouse_id: number
  location_id?: number | null
  quantity: number
  reserved_quantity: number
  borrowed_quantity: number
  available_quantity?: number
  material?: Material
  warehouse?: Warehouse
  location?: WarehouseLocation
}

export type MaterialMovement = {
  id: number
  material_id: number
  asset_id?: number | null
  warehouse_id: number
  location_id?: number | null
  movement_type: string
  quantity: number
  reference_type?: string | null
  reference_id?: number | null
  performed_by: number
  occurred_at: string
  note?: string | null
  material?: Material
  warehouse?: Warehouse
  location?: WarehouseLocation
  performed_by_user?: { id: number; full_name: string }
}

export type BorrowRequestItem = {
  id: number
  borrow_request_id: number
  material_id: number
  location_id?: number | null
  requested_quantity: number
  approved_quantity?: number | null
  note?: string | null
  material?: Material
  location?: WarehouseLocation | null
}

export type BorrowRequest = {
  id: number
  request_code: string
  requester_id: number
  department_id?: number | null
  warehouse_id: number
  requested_at: string
  expected_return_at?: string | null
  purpose?: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'ISSUED' | 'RETURNED'
  rejection_reason?: string | null
  requester?: AppUser
  department?: Department
  warehouse?: Warehouse
  items?: BorrowRequestItem[]
}

export type BorrowIssueItem = {
  id: number
  borrow_issue_id: number
  material_id: number
  asset_id?: number | null
  quantity: number
  returned_quantity: number
  remaining_quantity?: number
  is_fully_returned?: boolean
  condition_status: string
  note?: string | null
  material?: Material
  asset?: MaterialAsset
}

export type BorrowIssue = {
  id: number
  issue_code: string
  borrow_request_id: number
  issued_by: number
  issued_at: string
  status: string
  note?: string | null
  borrow_request?: BorrowRequest
  issued_by_user?: AppUser
  items?: BorrowIssueItem[]
}

export type ReturnReceipt = {
  id: number
  return_code: string
  borrow_issue_id: number
  returned_by: number
  received_by: number
  returned_at: string
  status: string
  note?: string | null
  borrow_issue?: BorrowIssue
  returned_by_user?: AppUser
  received_by_user?: AppUser
}

export type Incident = {
  id: number
  material_id: number
  asset_id?: number | null
  incident_type: string
  description?: string | null
  estimated_cost?: number | null
  compensation_amount?: number | null
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'
  priority?: 'HIGH' | 'MEDIUM' | 'LOW'
  reported_at: string
  material?: Material
  asset?: MaterialAsset
  reported_by_user?: AppUser
}

export type NotificationItem = {
  id: number
  title: string
  message: string
  type?: string
  is_read: boolean
  created_at: string
}

export type DashboardKpis = {
  total_materials: number
  total_available_stock: number
  pending_requests: number
  open_incidents: number
  in_progress_incidents: number
  low_stock_count: number
}

export type ChartDataPoint = {
  month: string
  nhap: number
  xuat: number
  muon: number
}

export type StockAlert = {
  id: number
  code: string
  name: string
  unit?: string
  current: number
  min: number
  percentage: number
}

export type DashboardCharts = {
  movement_trend: ChartDataPoint[]
  categories: { name: string; count: number }[]
  stock_alerts: StockAlert[]
  top_borrowed: { material_id: number; material_name: string; unit?: string; total_borrowed: number }[]
}

export type AuditLog = {
  id: number
  user_id?: number | null
  action: string
  entity_type: string
  entity_id?: number | null
  old_data?: Record<string, unknown> | null
  new_data?: Record<string, unknown> | null
  ip_address?: string | null
  created_at: string
  user?: { id: number; username: string; full_name: string } | null
}

export type LoginResponse = {
  message: string
  access_token: string
  token_type: string
  user: {
    id: number
    username: string
    full_name: string
    email: string
    phone: string
    roles: string[]
    permissions: string[]
    department?: {
      id: number
      code: string
      name: string
      parent_id: number | null
      status: string
    }
  }
}