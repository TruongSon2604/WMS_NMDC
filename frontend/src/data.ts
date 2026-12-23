import type {
  BorrowRequest,
  ChartDataPoint,
  DashboardKpi,
  Incident,
  InventoryBalance,
  Material,
  NotificationItem,
  StockAlert,
} from './types'

export const dashboardKpis: DashboardKpi[] = [
  { label: 'Tổng vật tư', value: '1,284', trend: '+12%', trendUp: true, icon: 'boxes', color: 'blue' },
  { label: 'Tồn kho khả dụng', value: '8,620', trend: '+8%', trendUp: true, icon: 'warehouse', color: 'emerald' },
  { label: 'Yêu cầu chờ duyệt', value: '24', trend: '-3%', trendUp: false, icon: 'clipboard', color: 'amber' },
  { label: 'Sự cố mới', value: '6', trend: '+2%', trendUp: false, icon: 'wrench', color: 'rose' },
]

export const materials: Material[] = [
  { id: 'm1', code: 'MT-001', name: 'Máy đo nhiệt', category: 'Thiết bị đo', unit: 'Cái', stock: 120, available: 94, minStock: 20, status: 'ACTIVE' },
  { id: 'm2', code: 'MT-002', name: 'Dây điện 2.5mm', category: 'Vật tư điện', unit: 'Mét', stock: 820, available: 610, minStock: 200, status: 'LOW_STOCK' },
  { id: 'm3', code: 'MT-003', name: 'Giấy in A4', category: 'Văn phòng phẩm', unit: 'Tờ', stock: 260, available: 210, minStock: 100, status: 'ACTIVE' },
  { id: 'm4', code: 'MT-004', name: 'Bút thử điện', category: 'Dụng cụ', unit: 'Cái', stock: 15, available: 4, minStock: 10, status: 'LOW_STOCK' },
  { id: 'm5', code: 'MT-005', name: 'Khẩu trang bảo hộ', category: 'Bảo hộ lao động', unit: 'Chiếc', stock: 500, available: 380, minStock: 100, status: 'ACTIVE' },
  { id: 'm6', code: 'MT-006', name: 'Găng tay cao su', category: 'Bảo hộ lao động', unit: 'Đôi', stock: 200, available: 175, minStock: 50, status: 'ACTIVE' },
  { id: 'm7', code: 'MT-007', name: 'Ổ cắm điện 3 chân', category: 'Vật tư điện', unit: 'Cái', stock: 45, available: 30, minStock: 15, status: 'ACTIVE' },
  { id: 'm8', code: 'MT-008', name: 'Đèn LED 20W', category: 'Chiếu sáng', unit: 'Bóng', stock: 8, available: 2, minStock: 10, status: 'LOW_STOCK' },
]

export const inventoryBalances: InventoryBalance[] = [
  { id: 'b1', material: 'Máy đo nhiệt', warehouse: 'Kho trung tâm', location: 'A-01', qty: 84, reserved: 12, borrowed: 8 },
  { id: 'b2', material: 'Dây điện 2.5mm', warehouse: 'Kho điện', location: 'B-02', qty: 610, reserved: 45, borrowed: 34 },
  { id: 'b3', material: 'Giấy in A4', warehouse: 'Kho văn phòng', location: 'C-11', qty: 210, reserved: 20, borrowed: 12 },
  { id: 'b4', material: 'Bút thử điện', warehouse: 'Kho dụng cụ', location: 'D-03', qty: 4, reserved: 2, borrowed: 1 },
  { id: 'b5', material: 'Khẩu trang bảo hộ', warehouse: 'Kho bảo hộ', location: 'E-01', qty: 380, reserved: 40, borrowed: 0 },
  { id: 'b6', material: 'Găng tay cao su', warehouse: 'Kho bảo hộ', location: 'E-02', qty: 175, reserved: 10, borrowed: 5 },
  { id: 'b7', material: 'Ổ cắm điện 3 chân', warehouse: 'Kho điện', location: 'B-05', qty: 30, reserved: 5, borrowed: 3 },
  { id: 'b8', material: 'Đèn LED 20W', warehouse: 'Kho điện', location: 'B-08', qty: 2, reserved: 0, borrowed: 0 },
]

export const borrowRequests: BorrowRequest[] = [
  { id: 'r1', code: 'BR-2048', requester: 'Nguyễn Văn A', department: 'Bộ phận kỹ thuật', warehouse: 'Kho trung tâm', items: 3, purpose: 'Sửa chữa thiết bị điện', createdAt: '2026-10-28', status: 'PENDING' },
  { id: 'r2', code: 'BR-2051', requester: 'Trần Minh B', department: 'Phòng hành chính', warehouse: 'Kho điện', items: 5, purpose: 'Cài đặt hệ thống chiếu sáng', createdAt: '2026-10-27', status: 'APPROVED' },
  { id: 'r3', code: 'BR-2057', requester: 'Lê Thị C', department: 'Phòng IT', warehouse: 'Kho văn phòng', items: 2, purpose: 'Bổ sung vật tư văn phòng', createdAt: '2026-10-26', status: 'ISSUED' },
  { id: 'r4', code: 'BR-2060', requester: 'Phạm D', department: 'Bộ phận bảo trì', warehouse: 'Kho dụng cụ', items: 6, purpose: 'Bảo trì định kỳ', createdAt: '2026-10-25', status: 'REJECTED' },
  { id: 'r5', code: 'BR-2062', requester: 'Hoàng Văn E', department: 'Bộ phận sản xuất', warehouse: 'Kho bảo hộ', items: 10, purpose: 'Cấp phát bảo hộ đầu tháng', createdAt: '2026-10-24', status: 'RETURNED' },
]

export const incidents: Incident[] = [
  { id: 'i1', material: 'Bút thử điện', type: 'Hư hỏng', reporter: 'Nguyễn H', status: 'OPEN', priority: 'HIGH', time: '12 phút trước' },
  { id: 'i2', material: 'Dây điện 2.5mm', type: 'Thiếu số lượng', reporter: 'Trần Q', status: 'RESOLVED', priority: 'MEDIUM', time: '2 giờ trước' },
  { id: 'i3', material: 'Máy đo nhiệt', type: 'Sai vị trí', reporter: 'Lê F', status: 'IN_PROGRESS', priority: 'LOW', time: '1 ngày trước' },
  { id: 'i4', material: 'Đèn LED 20W', type: 'Tồn kho thấp', reporter: 'System', status: 'OPEN', priority: 'HIGH', time: '3 giờ trước' },
]

export const notifications: NotificationItem[] = [
  { id: 'n1', title: 'Yêu cầu mượn cần duyệt', message: 'BR-2048 đang chờ phê duyệt từ quản lý kho.', time: '5 phút trước', read: false, type: 'warning' },
  { id: 'n2', title: 'Tồn kho thấp', message: 'Bút thử điện đã xuống dưới mức cảnh báo (4/10).', time: '25 phút trước', read: false, type: 'error' },
  { id: 'n3', title: 'Phiếu xuất kho đã hoàn tất', message: 'BR-2051 đã được issue và thanh toán xong.', time: '1 giờ trước', read: true, type: 'success' },
  { id: 'n4', title: 'Nhập kho thành công', message: '500 khẩu trang bảo hộ đã được nhập vào Kho bảo hộ E-01.', time: '3 giờ trước', read: true, type: 'info' },
]

export const masterDataCards = [
  { label: 'Phòng ban', count: 18 },
  { label: 'Kho', count: 7 },
  { label: 'Nhóm vật tư', count: 24 },
  { label: 'Đơn vị', count: 12 },
]

export const chartData: ChartDataPoint[] = [
  { month: 'T5', nhap: 120, xuat: 85, muon: 30 },
  { month: 'T6', nhap: 180, xuat: 140, muon: 45 },
  { month: 'T7', nhap: 95, xuat: 110, muon: 28 },
  { month: 'T8', nhap: 220, xuat: 160, muon: 60 },
  { month: 'T9', nhap: 150, xuat: 130, muon: 42 },
  { month: 'T10', nhap: 190, xuat: 175, muon: 55 },
]

export const stockAlerts: StockAlert[] = [
  { material: 'Bút thử điện', current: 4, min: 10, pct: 40 },
  { material: 'Đèn LED 20W', current: 2, min: 10, pct: 20 },
  { material: 'Dây điện 2.5mm', current: 610, min: 200, pct: 75 },
]
