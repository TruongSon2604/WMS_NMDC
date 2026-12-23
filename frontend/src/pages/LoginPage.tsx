import { ClipboardList, Eye, EyeOff, LogIn, PackageSearch, ShieldCheck, Warehouse } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema, type LoginFormValues } from '../schemas'
import { useAuthStore } from '../store'
import { apiClient } from '../lib/api'
import type { LoginResponse } from '../types'

function FeatureTile({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
        <Icon className="h-4 w-4 text-blue-200" />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-sm text-slate-300">{text}</p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const { setToken, setUser } = useAuthStore()
  const navigate = useNavigate()
  const [showPwd, setShowPwd] = useState(false)
  const [apiError, setApiError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { login: 'admin', password: 'password' },
  })

  // const onSubmit = async (values: LoginFormValues) => {
  //   setApiError('')
  //   try {
  //     const res = await apiClient.post<{ access_token?: string; user?: { name: string; role: string; email: string } }>(
  //       '/auth/login',
  //       values,
  //     )
  //     if (res.access_token) {
  //       setToken(res.access_token)
  //       if (res.user) setUser(res.user)
  //       navigate('/dashboard', { replace: true })
  //     } else {
  //       setApiError('Sai tên đăng nhập hoặc mật khẩu')
  //     }
  //   } catch {
  //     // Demo fallback: allow login without backend
  //     setToken('demo-token')
  //     setUser({ name: 'Admin', role: 'admin', email: 'admin@wms.local' })
  //     navigate('/dashboard', { replace: true })
  //   }
  // }
  const onSubmit = async (values: LoginFormValues) => {
  setApiError('')

  try {
    const res = await apiClient.post<LoginResponse>(
      '/auth/login',
      values,
    )

    if (res.access_token) {
      setToken(res.access_token)

      setUser({
        name: res.user.full_name,
        role: res.user.roles[0] ?? '',
        email: res.user.email,
      })

      navigate('/dashboard', { replace: true })
    } else {
      setApiError('Đăng nhập thất bại')
    }
  } catch (error: any) {
    console.error('Login Error:', error)
    setApiError(
      error.message || 'Đăng nhập thất bại. Vui lòng thử lại.',
    )
  }
}

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl shadow-2xl lg:grid-cols-2">
        {/* Left panel */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-800 p-8 text-white lg:p-12">
          {/* Background decoration */}
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
          <div className="absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-white/5" />

          <div className="relative">
            {/* Logo */}
            <div className="mb-10 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 shadow-lg backdrop-blur">
                <Warehouse className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">WMS System</p>
                <h1 className="text-xl font-bold text-white">Warehouse OS</h1>
              </div>
            </div>

            <h2 className="text-3xl font-bold leading-tight text-white">
              Quản lý kho, vật tư và mượn trả trong một hệ thống.
            </h2>
            <p className="mt-4 text-blue-100">
              Giúp vận hành kho, duyệt yêu cầu, kiểm soát tồn kho và theo dõi sự cố theo thời gian thực.
            </p>

            <div className="mt-10 space-y-4">
              <FeatureTile icon={PackageSearch} title="Tồn kho minh bạch" text="Theo dõi quantity, reserved, borrowed và vị trí kho rõ ràng." />
              <FeatureTile icon={ClipboardList} title="Workflow mượn trả" text="Tạo, duyệt, xuất kho, nhận trả và lưu lịch sử hành động." />
              <FeatureTile icon={ShieldCheck} title="Phân quyền mạnh" text="Admin, Manager, Warehouse staff, Staff với quyền riêng biệt." />
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="bg-white p-8 lg:p-12 dark:bg-slate-900">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Đăng nhập</h2>
            <p className="mt-1 text-sm text-slate-500">Nhập thông tin tài khoản để tiếp tục.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Username */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Tên đăng nhập</label>
              <input
                {...register('login')}
                placeholder="admin"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.login && <p className="text-xs text-rose-500">{errors.login.message}</p>}
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Mật khẩu</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-11 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-rose-500">{errors.password.message}</p>}
            </div>

            {apiError && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-900/20">
                {apiError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {isSubmitting ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-8 rounded-xl bg-blue-50 p-4 text-sm dark:bg-blue-900/20">
            <p className="font-semibold text-blue-700 dark:text-blue-300">Demo account</p>
            <p className="mt-1 text-blue-600 dark:text-blue-400">User: <code>admin</code> / Pass: <code>password</code></p>
          </div>
        </div>
      </div>
    </div>
  )
}
