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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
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
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.auth.securityTitle}</h1>
          <p className="page-head__desc">{t.auth.securitySubtitle}</p>
        </div>
        <div className="page-head__actions">
          <StatusBadge kind="boolean" value={true} label={t.auth.jwtActive} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Panel className="lg:col-span-5" flush>
          <FormSection
            title={
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={18} aria-hidden />
                <span>{t.auth.identityProfile}</span>
              </span>
            }
            aside={<Badge tone="info">JWT</Badge>}
            columns={1}
            footer={
              <Button
                type="button"
                variant="secondary"
                block
                leadingIcon={<LogOut size={16} />}
                onClick={handleSignOut}
              >
                {t.auth.revokeAndSignOut}
              </Button>
            }
          >
            {meQuery.isLoading ? (
              <div className="flex flex-col gap-3" aria-busy="true">
                <Skeleton height={42} />
                <Skeleton height={42} />
                <Skeleton height={42} />
                <Skeleton height={42} />
              </div>
            ) : meQuery.isError ? (
              <ErrorState onRetry={() => void meQuery.refetch()} />
            ) : meQuery.data ? (
              <>
                <Field label={t.auth.fullName}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      value={meQuery.data.fullName}
                      readOnly
                      style={{
                        background: 'var(--surface-2)',
                        color: 'var(--text)',
                      }}
                    />
                  )}
                </Field>
                <Field label={t.auth.workEmail}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="email"
                      value={meQuery.data.email}
                      readOnly
                      style={{
                        background: 'var(--surface-2)',
                        color: 'var(--text)',
                      }}
                    />
                  )}
                </Field>
                <Field label={t.auth.userId}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      value={meQuery.data.userId}
                      readOnly
                      style={{
                        background: 'var(--surface-2)',
                        color: 'var(--text-2)',
                        fontSize: 'var(--fs-12)',
                      }}
                    />
                  )}
                </Field>
                <Field label={t.auth.memberSince}>
                  {(id) => (
                    <TextInput
                      id={id}
                      type="text"
                      value={formatDateTime(meQuery.data.createdAtUtc)}
                      readOnly
                      className="tabular"
                      style={{
                        background: 'var(--surface-2)',
                        color: 'var(--text-2)',
                        fontSize: 'var(--fs-13)',
                      }}
                    />
                  )}
                </Field>
              </>
            ) : null}
          </FormSection>
        </Panel>

        <Panel className="lg:col-span-7" flush>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FormSection
              title={
                <span className="inline-flex items-center gap-2">
                  <KeyRound size={18} aria-hidden />
                  <span>{t.auth.changePassword}</span>
                </span>
              }
              columns={1}
              footer={
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  {isSubmitting ? t.auth.updating : t.auth.updatePassword}
                </Button>
              }
            >
              <Field
                label={t.auth.currentPassword}
                error={errors.currentPassword?.message}
              >
                {(id, describedBy) => (
                  <TextInput
                    id={id}
                    aria-describedby={describedBy}
                    type="password"
                    {...register('currentPassword')}
                  />
                )}
              </Field>

              <Field
                label={t.auth.newPassword}
                error={errors.newPassword?.message}
              >
                {(id, describedBy) => (
                  <TextInput
                    id={id}
                    aria-describedby={describedBy}
                    type="password"
                    {...register('newPassword')}
                  />
                )}
              </Field>

              <Field
                label={t.auth.confirmPassword}
                error={errors.confirmPassword?.message}
              >
                {(id, describedBy) => (
                  <TextInput
                    id={id}
                    aria-describedby={describedBy}
                    type="password"
                    {...register('confirmPassword')}
                  />
                )}
              </Field>
            </FormSection>
          </form>
        </Panel>
      </div>
    </div>
  );
}
