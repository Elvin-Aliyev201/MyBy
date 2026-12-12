import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { StatusPill } from '@/components/ui/Primitives';
import { extractProblemMessage, formatDateTime } from '@/lib/format';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one digit'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export function AccountSecurityPage() {
  const navigate = useNavigate();
  const { refreshToken, clearSession } = useAuthStore();

  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.getMe,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function onSubmit(values: ChangePasswordValues) {
    try {
      await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password updated successfully');
      reset();
    } catch (error) {
      toast.error(extractProblemMessage(error, 'Could not change password'));
    }
  }

  async function handleSignOut() {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
    } finally {
      clearSession();
      toast.success('Session revoked');
      navigate('/login');
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            Account Security
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            Verify merchant identity metadata, rotate credentials, and manage active JWT sessions.
          </p>
        </div>
        <StatusPill tone="active" label="JWT Bearer Active" breathe mono />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-surface border border-outline rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-3 border-b border-outline">
            <ShieldCheck className="w-4 h-4 text-on-surface" />
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Identity Profile
            </h2>
          </div>

          {meQuery.isLoading ? (
            <div className="h-32 bg-surface-container-low rounded animate-pulse" />
          ) : meQuery.data ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">Full Name</span>
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  {meQuery.data.fullName}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">Email</span>
                <span className="font-mono text-[13px] text-on-surface">
                  {meQuery.data.email}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">User ID</span>
                <span className="font-mono text-[11px] text-on-surface-variant break-all">
                  {meQuery.data.userId}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">
                  Member Since
                </span>
                <span className="font-mono text-[12px] text-on-surface tabular-nums">
                  {formatDateTime(meQuery.data.createdAtUtc)}
                </span>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleSignOut}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-surface border border-outline rounded font-label text-[13px] font-medium text-on-surface hover:bg-surface-container transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Revoke Refresh Token & Sign Out</span>
          </button>
        </section>

        <section className="lg:col-span-7 bg-surface border border-outline rounded-xl p-6 flex flex-col gap-5">
          <div className="flex items-center gap-2 pb-3 border-b border-outline">
            <KeyRound className="w-4 h-4 text-on-surface" />
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Change Password
            </h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                Current Password
              </span>
              <input
                type="password"
                {...register('currentPassword')}
                className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
              />
              {errors.currentPassword ? (
                <span className="font-mono text-[11px] text-status-error">
                  {errors.currentPassword.message}
                </span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                New Password
              </span>
              <input
                type="password"
                {...register('newPassword')}
                className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
              />
              {errors.newPassword ? (
                <span className="font-mono text-[11px] text-status-error">
                  {errors.newPassword.message}
                </span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                Confirm New Password
              </span>
              <input
                type="password"
                {...register('confirmPassword')}
                className="w-full px-3 py-2 bg-surface border border-outline rounded-sm font-body text-[14px] focus:border-primary focus:outline-none"
              />
              {errors.confirmPassword ? (
                <span className="font-mono text-[11px] text-status-error">
                  {errors.confirmPassword.message}
                </span>
              ) : null}
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="self-start px-5 py-2.5 bg-primary text-on-primary rounded font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
