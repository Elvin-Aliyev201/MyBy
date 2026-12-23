import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Check, KeyRound, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from '@/api/authApi';
import { useAuthStore } from '@/stores/authStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  extractProblemMessage,
  formatDateTime,
  resolveMediaUrl,
} from '@/lib/format';

function computeInitials(nameOrEmail: string): string {
  const trimmed = nameOrEmail.trim();
  const parts = trimmed.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return (trimmed.slice(0, 2) || 'HP').toUpperCase();
}

export function AccountSecurityPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { refreshToken, clearSession } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draftFullName, setDraftFullName] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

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

  const avatarUrl = meQuery.data?.avatarUrl ?? null;
  const resolvedAvatarUrl = avatarUrl ? resolveMediaUrl(avatarUrl) : '';

  useEffect(() => {
    if (meQuery.data) {
      setDraftFullName(meQuery.data.fullName);
    }
  }, [meQuery.data]);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarUrl]);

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

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !meQuery.data) return;

    setIsUploadingAvatar(true);
    try {
      const uploaded = await authApi.uploadAvatar(file);
      const updated = await authApi.updateProfile({
        fullName: draftFullName.trim() || meQuery.data.fullName,
        avatarUrl: uploaded.url,
      });
      useAuthStore.getState().updateUser({
        fullName: updated.fullName,
        avatarUrl: updated.avatarUrl ?? null,
      });
      queryClient.setQueryData(['auth', 'me'], updated);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      setAvatarError(false);
      toast.success(
        tr(locale, 'Profil şəkli yeniləndi', 'Profile photo updated', 'Фото профиля обновлено'),
      );
    } catch (error) {
      toast.error(
        extractProblemMessage(
          error,
          tr(locale, 'Şəkil yüklənə bilmədi', 'Could not upload photo', 'Не удалось загрузить фото'),
        ),
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    if (!meQuery.data) return;
    setIsRemovingAvatar(true);
    try {
      const updated = await authApi.updateProfile({
        fullName: draftFullName.trim() || meQuery.data.fullName,
        avatarUrl: null,
      });
      useAuthStore.getState().updateUser({
        fullName: updated.fullName,
        avatarUrl: null,
      });
      queryClient.setQueryData(['auth', 'me'], updated);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      toast.success(
        tr(locale, 'Profil şəkli silindi', 'Profile photo removed', 'Фото профиля удалено'),
      );
    } catch (error) {
      toast.error(
        extractProblemMessage(
          error,
          tr(locale, 'Şəkil silinə bilmədi', 'Could not remove photo', 'Не удалось удалить фото'),
        ),
      );
    } finally {
      setIsRemovingAvatar(false);
    }
  }

  async function handleSaveProfile() {
    if (!meQuery.data) return;
    const trimmed = draftFullName.trim();
    if (trimmed.length < 2) {
      toast.error(t.auth.errFullNameMin2);
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({
        fullName: trimmed,
        avatarUrl: meQuery.data.avatarUrl ?? null,
      });
      useAuthStore.getState().updateUser({
        fullName: updated.fullName,
        avatarUrl: updated.avatarUrl ?? null,
      });
      queryClient.setQueryData(['auth', 'me'], updated);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      toast.success(tr(locale, 'Profil yeniləndi', 'Profile updated', 'Профиль обновлён'));
    } catch (error) {
      toast.error(
        extractProblemMessage(
          error,
          tr(
            locale,
            'Profil yenilənə bilmədi',
            'Could not update profile',
            'Не удалось обновить профиль',
          ),
        ),
      );
    } finally {
      setIsSavingProfile(false);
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
              <ErrorState
                title={tr(
                  locale,
                  'Məlumatı yükləmək mümkün olmadı',
                  'Failed to load profile',
                  'Не удалось загрузить профиль',
                )}
                description={tr(
                  locale,
                  'Serverlə əlaqə və ya sorğu zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.',
                  'Could not fetch account profile. Please try again.',
                  'Не удалось загрузить данные аккаунта. Пожалуйста, попробуйте ещё раз.',
                )}
                retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
                onRetry={() => void meQuery.refetch()}
              />
            ) : meQuery.data ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '12px',
                    borderRadius: 'var(--r-card)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      width: '76px',
                      height: '76px',
                      flexShrink: 0,
                      overflow: 'hidden',
                      borderRadius: '999px',
                      border: '1px solid var(--border)',
                      display: 'grid',
                      placeItems: 'center',
                      background: 'linear-gradient(135deg, var(--navy-700), var(--navy-900))',
                      color: 'var(--surface)',
                      fontSize: 'var(--fs-20)',
                      fontWeight: 700,
                    }}
                  >
                    {resolvedAvatarUrl && !avatarError ? (
                      <img
                        src={resolvedAvatarUrl}
                        alt={draftFullName.trim() || meQuery.data.fullName}
                        onError={() => setAvatarError(true)}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : (
                      <span>
                        {computeInitials(draftFullName.trim() || meQuery.data.fullName || meQuery.data.email)}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 'var(--fs-14)',
                          fontWeight: 600,
                          color: 'var(--text)',
                        }}
                      >
                        {tr(locale, 'Profil Şəkli', 'Profile Avatar', 'Фото профиля')}
                      </div>
                      <div
                        style={{
                          fontSize: 'var(--fs-12)',
                          color: 'var(--text-3)',
                        }}
                      >
                        PNG, JPG, WebP
                      </div>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={handleAvatarChange}
                    />

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        leadingIcon={<Camera size={14} />}
                        disabled={isUploadingAvatar || isRemovingAvatar}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {isUploadingAvatar
                          ? tr(locale, 'Yüklənir...', 'Uploading...', 'Загрузка...')
                          : tr(locale, 'Şəkil Yüklə', 'Upload Photo', 'Загрузить фото')}
                      </Button>

                      {avatarUrl ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          leadingIcon={<Trash2 size={14} />}
                          disabled={isUploadingAvatar || isRemovingAvatar}
                          onClick={handleRemoveAvatar}
                        >
                          {isRemovingAvatar
                            ? tr(locale, 'Silinir...', 'Removing...', 'Удаление...')
                            : tr(locale, 'Şəkli Sil', 'Remove Photo', 'Удалить фото')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <Field label={t.auth.fullName}>
                  {(id) => (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <TextInput
                        id={id}
                        type="text"
                        value={draftFullName}
                        onChange={(e) => setDraftFullName(e.target.value)}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          leadingIcon={<Check size={14} />}
                          disabled={
                            isSavingProfile ||
                            draftFullName.trim().length < 2 ||
                            draftFullName.trim() === meQuery.data.fullName
                          }
                          onClick={handleSaveProfile}
                        >
                          {isSavingProfile
                            ? t.common.saving
                            : tr(
                                locale,
                                'Profili Yadda Saxla',
                                'Save Profile',
                                'Сохранить профиль',
                              )}
                        </Button>
                      </div>
                    </div>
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
