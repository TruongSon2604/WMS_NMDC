import { useMutation } from '@tanstack/react-query'
import { KeyRound, User as UserIcon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Modal } from './Modal'
import { Button, Input } from './ui'
import { apiClient } from '../lib/api'
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordFormValues,
  type ProfileFormValues,
} from '../schemas'
import { useAuthStore } from '../store'

export function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, setUser } = useAuthStore()
  const [tab, setTab] = useState<'profile' | 'password'>('profile')

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.name ?? 'Admin',
      email: user?.email ?? 'admin@wms.local',
    },
  })

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  })

  const profileMutation = useMutation({
    mutationFn: (values: ProfileFormValues) => apiClient.put('/auth/profile', values),
    onSuccess: (data: any) => {
      if (data?.user) {
        setUser({
          name: data.user.full_name,
          email: data.user.email,
          role: user?.role ?? 'admin',
        })
      }
      alert('Cập nhật thông tin thành công!')
      onClose()
    },
    onError: (err: any) => alert(err.message || 'Lỗi cập nhật profile'),
  })

  const passwordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) => apiClient.post('/auth/change-password', values),
    onSuccess: () => {
      alert('Đổi mật khẩu thành công!')
      passwordForm.reset()
      onClose()
    },
    onError: (err: any) => alert(err.message || 'Lỗi đổi mật khẩu'),
  })

  return (
    <Modal open={open} title="Thiết lập Tài khoản cá nhân" onClose={onClose}>
      <div className="space-y-4">
        {/* Sub tabs */}
        <div className="flex gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'profile'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" />
            Thông tin cá nhân
          </button>
          <button
            type="button"
            onClick={() => setTab('password')}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'password'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Đổi mật khẩu
          </button>
        </div>

        {tab === 'profile' && (
          <form onSubmit={profileForm.handleSubmit((v) => profileMutation.mutate(v))} className="space-y-4">
            <Input
              label="Họ và tên *"
              {...profileForm.register('full_name')}
              error={profileForm.formState.errors.full_name?.message}
            />
            <Input
              label="Email liên hệ *"
              type="email"
              {...profileForm.register('email')}
              error={profileForm.formState.errors.email?.message}
            />
            <Input label="Số điện thoại" {...profileForm.register('phone')} />
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" type="button" onClick={onClose}>
                Hủy
              </Button>
              <Button type="submit" disabled={profileMutation.isPending}>
                {profileMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        )}

        {tab === 'password' && (
          <form onSubmit={passwordForm.handleSubmit((v) => passwordMutation.mutate(v))} className="space-y-4">
            <Input
              label="Mật khẩu hiện tại *"
              type="password"
              placeholder="••••••••"
              {...passwordForm.register('current_password')}
              error={passwordForm.formState.errors.current_password?.message}
            />
            <Input
              label="Mật khẩu mới (tối thiểu 6 ký tự) *"
              type="password"
              placeholder="••••••••"
              {...passwordForm.register('new_password')}
              error={passwordForm.formState.errors.new_password?.message}
            />
            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" type="button" onClick={onClose}>
                Hủy
              </Button>
              <Button type="submit" disabled={passwordMutation.isPending}>
                {passwordMutation.isPending ? 'Đang đổi...' : 'Đổi mật khẩu'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
