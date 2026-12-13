import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { useTranslation } from '@/i18n/useTranslation';
import { StatusPill } from '@/components/ui/Primitives';
import { extractProblemMessage, formatDateTime } from '@/lib/format';

export function AccountSecurityPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { refreshToken, clearSession } = useAuthStore();

  const changePasswordSchema = useMemo(
    () =>
      z
        .object({
          currentPassword: z.string().min(1, t.auth.errCurrentPassword),
          newPassword: z
            .string()
            .min(8, t.auth.errPasswordMin8)
            .regex(/[A-Z]/, t.auth.errPasswordUpper)
            .regex(/[0-9]/, t.auth.errPasswordDigit),
          confirmPassword: z.string().min(1, t.auth.errPasswordMatch),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
          path: ['confirmPassword'],
          message: t.auth.errPasswordMatch,
        }),
    [t],
  );

  type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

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
      toast.success(t.auth.passwordUpdated);
      reset();
    } catch (error) {
      toast.error(extractProblemMessage(error, t.auth.errChangePasswordFailed));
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
      queryClient.clear();
      toast.success(t.auth.sessionRevoked);
      navigate('/login');
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {t.auth.securityTitle}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">
            {t.auth.securitySubtitle}
          </p>
        </div>
        <StatusPill tone="active" label={t.auth.jwtActive} breathe mono />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 glass-surface border border-outline rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-3 border-b border-outline">
            <ShieldCheck className="w-4 h-4 text-on-surface" />
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              {t.auth.identityProfile}
            </h2>
          </div>

          {meQuery.isLoading ? (
            <div className="h-32 bg-surface-container-low rounded animate-pulse" />
          ) : meQuery.data ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t.auth.fullName}
                </span>
                <span className="font-title text-[14px] font-semibold text-on-surface">
                  {meQuery.data.fullName}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t.auth.workEmail}
                </span>
                <span className="font-mono text-[13px] text-on-surface">
                  {meQuery.data.email}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t.auth.userId}
                </span>
                <span className="font-mono text-[11px] text-on-surface-variant break-all">
                  {meQuery.data.userId}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] text-on-surface-variant">
                  {t.auth.memberSince}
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
            <span>{t.auth.revokeAndSignOut}</span>
          </button>
        </section>

        <section className="lg:col-span-7 glass-surface border border-outline rounded-xl p-6 flex flex-col gap-5">
          <div className="flex items-center gap-2 pb-3 border-b border-outline">
            <KeyRound className="w-4 h-4 text-on-surface" />
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              {t.auth.changePassword}
            </h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-medium text-on-surface">
                {t.auth.currentPassword}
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
                {t.auth.newPassword}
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
                {t.auth.confirmPassword}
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
              {isSubmitting ? t.auth.updating : t.auth.updatePassword}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
