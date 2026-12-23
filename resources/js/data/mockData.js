export const mockKpis = [
    { label: 'Tổng vật tư', value: '1,248', trend: '+12.4%', tone: 'emerald' },
    { label: 'Tồn kho khả dụng', value: '932', trend: '+8.2%', tone: 'blue' },
    { label: 'Yêu cầu chờ duyệt', value: '18', trend: '-3.1%', tone: 'amber' },
    { label: 'Sự cố mới', value: '6', trend: '+1.5%', tone: 'rose' },
];

export const mockMaterials = [
    { id: 1, code: 'VT-KHOAN-01', name: 'Máy khoan Bosch GSB 550', category: 'Dụng cụ cầm tay', unit: 'Cái', stock: 12, available: 9, status: 'ACTIVE' },
    { id: 2, code: 'VT-DONGHO-01', name: 'Đồng hồ vạn năng Fluke 101', category: 'Thiết bị đo lường', unit: 'Cái', stock: 8, available: 7, status: 'ACTIVE' },
    { id: 3, code: 'VT-DAYDIEN-01', name: 'Dây điện Cadivi 2.5 mm²', category: 'Vật tư tiêu hao', unit: 'Cuộn', stock: 54, available: 49, status: 'ACTIVE' },
    { id: 4, code: 'VT-GANGTAY-01', name: 'Găng tay bảo hộ lao động', category: 'Đồ bảo hộ', unit: 'Hộp', stock: 120, available: 100, status: 'ACTIVE' },
];

export const mockInventory = [
    { material: 'Máy khoan Bosch GSB 550', warehouse: 'Kho Thiết bị A', location: 'A-01', qty: 12, reserved: 2, borrowed: 1 },
    { material: 'Đồng hồ vạn năng Fluke 101', warehouse: 'Kho Thiết bị A', location: 'A-02', qty: 8, reserved: 1, borrowed: 0 },
    { material: 'Dây điện Cadivi 2.5 mm²', warehouse: 'Kho tiêu hao B', location: 'B-01', qty: 54, reserved: 10, borrowed: 4 },
    { material: 'Găng tay bảo hộ lao động', warehouse: 'Kho tiêu hao B', location: 'B-02', qty: 120, reserved: 15, borrowed: 5 },
];

export const mockBorrowRequests = [
    { id: 101, code: 'REQ-20261010-AB12C', requester: 'Lê Nhân Viên', warehouse: 'Kho Thiết bị A', status: 'PENDING', items: 3 },
    { id: 102, code: 'REQ-20261010-BD44F', requester: 'Nguyễn Kỹ thuật', warehouse: 'Kho tiêu hao B', status: 'APPROVED', items: 2 },
    { id: 103, code: 'REQ-20261009-CQ88E', requester: 'Trần Bảo trì', warehouse: 'Kho Thiết bị A', status: 'ISSUED', items: 4 },
];

export const mockNotifications = [
    { id: 1, title: 'Phiếu mượn đã được duyệt', message: 'Phiếu REQ-20261010-AB12C vừa được trưởng phòng phê duyệt.', read: false, time: '5 phút trước' },
    { id: 2, title: 'Có vật tư được xuất kho', message: 'Kho đã bàn giao 3 máy khoan cho phòng kỹ thuật.', read: false, time: '32 phút trước' },
    { id: 3, title: 'Sự cố vật tư báo cáo', message: 'Một thiết bị đo có dấu hiệu hỏng cần xử lý.', read: true, time: '2 giờ trước' },
];

export const mockIncidents = [
    { id: 1, material: 'Đồng hồ vạn năng Fluke 101', type: 'DAMAGED', status: 'OPEN', reporter: 'Nguyễn Kỹ thuật', time: 'Hôm nay' },
    { id: 2, material: 'Máy khoan Bosch GSB 550', type: 'LOST', status: 'RESOLVED', reporter: 'Lê Nhân Viên', time: 'Hôm qua' },
];

export const masterDataCards = [
    { label: 'Phòng ban', count: 18, tone: 'indigo' },
    { label: 'Kho', count: 6, tone: 'cyan' },
    { label: 'Nhóm vật tư', count: 29, tone: 'violet' },
    { label: 'Đơn vị tính', count: 12, tone: 'emerald' },
];
