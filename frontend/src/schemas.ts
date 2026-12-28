import { z } from 'zod'

// ─── Auth ───────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  login: z.string().min(3, 'Tên đăng nhập tối thiểu 3 ký tự'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
})
export type LoginFormValues = z.infer<typeof loginSchema>

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
  new_password: z.string().min(6, 'Mật khẩu mới tối thiểu 6 ký tự'),
})
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>

export const profileSchema = z.object({
  full_name: z.string().min(2, 'Họ tên không được để trống'),
  email: z.string().email('Email không đúng định dạng'),
  phone: z.string().optional(),
})
export type ProfileFormValues = z.infer<typeof profileSchema>

// ─── Materials ──────────────────────────────────────────────────────────────

export const materialSchema = z.object({
  code: z.string().min(2, 'Mã vật tư không được để trống'),
  name: z.string().min(2, 'Tên vật tư không được để trống'),
  category_id: z.coerce.number().min(1, 'Vui lòng chọn nhóm vật tư'),
  unit_id: z.coerce.number().min(1, 'Vui lòng chọn đơn vị'),
  min_stock: z.coerce.number().min(0, 'Tồn kho tối thiểu phải >= 0'),
  description: z.string().optional(),
  status: z.enum(['ACTIVE', 'LOW_STOCK', 'OUT_OF_STOCK']).default('ACTIVE'),
})
export type MaterialFormValues = z.infer<typeof materialSchema>

// ─── Borrow Workflow ────────────────────────────────────────────────────────

export const borrowRequestItemSchema = z.object({
  material_id: z.coerce.number().min(1, 'Vui lòng chọn vật tư'),
  location_id: z.union([z.coerce.number(), z.literal(''), z.null()]).optional(),
  requested_quantity: z.coerce.number().gt(0, 'Số lượng mượn phải lớn hơn 0'),
  note: z.string().optional(),
})

export type BorrowRequestItemFormValues = z.infer<typeof borrowRequestItemSchema>

export const borrowRequestSchema = z.object({
  warehouse_id: z.coerce.number().min(1, 'Vui lòng chọn kho'),
  department_id: z.union([z.coerce.number(), z.literal(''), z.null()]).optional(),
  purpose: z.string().min(5, 'Mục đích mượn tối thiểu 5 ký tự'),
  expected_return_at: z.string().min(1, 'Vui lòng chọn ngày dự kiến trả'),
  items: z.array(borrowRequestItemSchema).min(1, 'Vui lòng thêm ít nhất 1 vật tư'),
})
export type BorrowRequestFormValues = z.infer<typeof borrowRequestSchema>

// ─── Inventory Inbound, Transfer & Adjustment ───────────────────────────────

export const importStockSchema = z.object({
  material_id: z.coerce.number().min(1, 'Vui lòng chọn vật tư'),
  warehouse_id: z.coerce.number().min(1, 'Vui lòng chọn kho'),
  location_id: z.coerce.number().optional(),
  quantity: z.coerce.number().min(0.01, 'Số lượng nhập phải lớn hơn 0'),
  note: z.string().optional(),
})
export type ImportStockFormValues = z.infer<typeof importStockSchema>

export const transferStockSchema = z.object({
  material_id: z.coerce.number().min(1, 'Vui lòng chọn vật tư'),
  from_warehouse_id: z.coerce.number().min(1, 'Vui lòng chọn kho nguồn'),
  to_warehouse_id: z.coerce.number().min(1, 'Vui lòng chọn kho đích'),
  from_location_id: z.coerce.number().min(1, 'Vui lòng chọn vị trí nguồn'),
  to_location_id: z.coerce.number().min(1, 'Vui lòng chọn vị trí đích'),
  quantity: z.coerce.number().min(0.01, 'Số lượng chuyển phải lớn hơn 0'),
  note: z.string().optional(),
})
export type TransferStockFormValues = z.infer<typeof transferStockSchema>

export const adjustStockSchema = z.object({
  material_id: z.coerce.number().min(1, 'Vui lòng chọn vật tư'),
  warehouse_id: z.coerce.number().min(1, 'Vui lòng chọn kho'),
  actual_quantity: z.coerce.number().min(0, 'Số lượng thực tế phải >= 0'),
  reason: z.string().min(3, 'Vui lòng nhập lý do kiểm kê/điều chỉnh'),
  note: z.string().optional(),
})
export type AdjustStockFormValues = z.infer<typeof adjustStockSchema>

// ─── Incidents ──────────────────────────────────────────────────────────────

export const incidentSchema = z.object({
  material_id: z.coerce.number().min(1, 'Vui lòng chọn vật tư'),
  incident_type: z.string().min(2, 'Vui lòng nhập loại sự cố (Hỏng, Mất, Sai số lượng)'),
  description: z.string().min(5, 'Mô tả chi tiết sự cố tối thiểu 5 ký tự'),
  estimated_cost: z.coerce.number().optional(),
})
export type IncidentFormValues = z.infer<typeof incidentSchema>

// ─── Users ──────────────────────────────────────────────────────────────────

export const userSchema = z.object({
  username: z.string().min(3, 'Tên đăng nhập tối thiểu 3 ký tự'),
  full_name: z.string().min(2, 'Họ và tên tối thiểu 2 ký tự'),
  email: z.string().email('Email không đúng định dạng'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
  department_id: z.coerce.number().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'BLOCKED']).default('ACTIVE'),
})
export type UserFormValues = z.infer<typeof userSchema>

// ─── Master Data ────────────────────────────────────────────────────────────

export const departmentSchema = z.object({
  code: z.string().min(2, 'Mã phòng ban không được để trống'),
  name: z.string().min(2, 'Tên phòng ban không được để trống'),
  status: z.string().default('ACTIVE'),
})
export type DepartmentFormValues = z.infer<typeof departmentSchema>

export const warehouseSchema = z.object({
  code: z.string().min(2, 'Mã kho không được để trống'),
  name: z.string().min(2, 'Tên kho không được để trống'),
  address: z.string().optional(),
  status: z.string().default('ACTIVE'),
})
export type WarehouseFormValues = z.infer<typeof warehouseSchema>

export const categorySchema = z.object({
  code: z.string().min(2, 'Mã nhóm vật tư không được để trống'),
  name: z.string().min(2, 'Tên nhóm vật tư không được để trống'),
  status: z.string().default('ACTIVE'),
})
export type CategoryFormValues = z.infer<typeof categorySchema>

export const unitSchema = z.object({
  code: z.string().min(1, 'Mã đơn vị không được để trống'),
  name: z.string().min(1, 'Tên đơn vị không được để trống'),
})
export type UnitFormValues = z.infer<typeof unitSchema>
