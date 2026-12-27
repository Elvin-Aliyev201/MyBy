import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Globe, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { z } from 'zod';
import { toast } from 'sonner';
import { tenantsApi } from '@/api/tenantsApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { extractProblemMessage, resolveMediaUrl, tenantStatusLabel } from '@/lib/format';
import { TENANT_PERMISSIONS, TenantStatus } from '@/types/api';

export function StoreSettingsPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);
  const canManageSettings = !accessLoading && !accessError && can(TENANT_PERMISSIONS.SettingsManage);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const faviconInputRef = useRef<HTMLInputElement | null>(null);

  const [logoUrl, setLogoUrl] = useState('');
  const [faviconUrl, setFaviconUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);
  const [faviconImgError, setFaviconImgError] = useState(false);

  const settingsSchema = useMemo(
    () =>
      z.object({
        name: z.string().min(2, t.stores.errNameMin),
      }),
    [t],
  );

  type SettingsValues = z.infer<typeof settingsSchema>;

  const tenantsQuery = useQuery({
    queryKey: ['tenants', 'mine'],
    queryFn: tenantsApi.getMyTenants,
  });

  const tenant = tenantsQuery.data?.find((item) => item.id === tenantId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { name: '' },
  });

  useEffect(() => {
    if (tenant) {
      reset({ name: tenant.name });
      setLogoUrl(tenant.logoUrl ?? '');
      setFaviconUrl(tenant.faviconUrl ?? '');
    }
  }, [tenant, reset]);

  useEffect(() => {
    setLogoImgError(false);
  }, [logoUrl]);

  useEffect(() => {
    setFaviconImgError(false);
  }, [faviconUrl]);

  const renameMutation = useMutation({
    mutationFn: (values: SettingsValues) =>
      tenantsApi.updateTenant(tenantId!, {
        name: values.name,
        logoUrl: tenant?.logoUrl ?? null,
        faviconUrl: tenant?.faviconUrl ?? null,
      }),
    onSuccess: (updated) => {
      toast.success(`${t.settings.renamedToast}: "${updated.name}"`);
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'config'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const brandingMutation = useMutation({
    mutationFn: (payload: { logoUrl: string | null; faviconUrl: string | null }) =>
      tenantsApi.updateTenant(tenantId!, {
        name: tenant!.name,
        logoUrl: payload.logoUrl,
        faviconUrl: payload.faviconUrl,
      }),
    onSuccess: (updated) => {
      setLogoUrl(updated.logoUrl ?? '');
      setFaviconUrl(updated.faviconUrl ?? '');
      toast.success(
        tr(
          locale,
          'Mağaza ikonu və brendinq yadda saxlanıldı.',
          'Store icon and branding saved.',
          'Иконка и брендинг магазина сохранены.',
        ),
      );
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'config'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: (typeof TenantStatus)[keyof typeof TenantStatus]) =>
      tenantsApi.changeStatus(tenantId!, nextStatus),
    onSuccess: (updated) => {
      toast.success(
        `${t.settings.statusChangedToast}: ${tenantStatusLabel(updated.status)}`,
      );
      queryClient.invalidateQueries({ queryKey: ['tenants', 'mine'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  async function handleFileUpload(kind: 'logo' | 'favicon', file: File | undefined) {
    if (!file || !tenant || !canManageSettings) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        tr(
          locale,
          'Şəkil faylı maksimum 5 MB ola bilər.',
          'Image file must be at most 5 MB.',
          'Размер изображения не должен превышать 5 МБ.',
        ),
      );
      return;
    }

    const setUploading = kind === 'logo' ? setUploadingLogo : setUploadingFavicon;
    setUploading(true);
    try {
      const uploaded = await tenantsApi.uploadMedia(tenant.id, file);
      const nextLogo = kind === 'logo' ? uploaded.url : logoUrl.trim() || null;
      const nextFavicon = kind === 'favicon' ? uploaded.url : faviconUrl.trim() || null;
      if (kind === 'logo') {
        setLogoUrl(uploaded.url);
      } else {
        setFaviconUrl(uploaded.url);
      }
      await brandingMutation.mutateAsync({
        logoUrl: nextLogo,
        faviconUrl: nextFavicon,
      });
    } catch (err) {
      toast.error(extractProblemMessage(err));
    } finally {
      setUploading(false);
    }
  }

  if (tenantsQuery.isLoading) {
    return (
      <div className="page" aria-busy="true">
        <div className="page-head">
          <div className="flex flex-col gap-2">
            <Skeleton width={220} height={36} />
            <Skeleton width={280} height={18} />
          </div>
          <div className="page-head__actions">
            <Skeleton width={96} height={26} style={{ borderRadius: 'var(--r-pill)' }} />
          </div>
        </div>
        <Panel>
          <div className="skeleton-stack">
            <Skeleton width="35%" height={20} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton height={42} />
              <Skeleton height={42} />
            </div>
          </div>
        </Panel>
        <Panel>
          <div className="skeleton-stack">
            <Skeleton width="40%" height={20} />
            <Skeleton width="70%" height={16} />
          </div>
        </Panel>
      </div>
    );
  }

  if (tenantsQuery.isError) {
    return (
      <div className="page">
        <ErrorState onRetry={() => void tenantsQuery.refetch()} />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="page">
        <Panel>
          <PanelSection>
            <div className="empty" style={{ padding: '32px 16px' }}>
              <h2 className="empty__title">
                {tr(
                  locale,
                  'Mağaza tapılmadı',
                  'Store not found',
                  'Магазин не найден',
                )}
              </h2>
              <p className="empty__text">
                {tr(
                  locale,
                  'Seçilmiş mağaza mövcud deyil və ya bu mağazaya giriş icazəniz yoxdur.',
                  'The selected store does not exist or you do not have access to it.',
                  'Выбранный магазин не существует или у вас нет к нему доступа.',
                )}
              </p>
            </div>
          </PanelSection>
        </Panel>
      </div>
    );
  }

  const isActive = tenant.status === TenantStatus.Active;
  const resolvedLogoSrc = logoUrl.trim() ? resolveMediaUrl(logoUrl.trim()) : '';
  const resolvedFaviconSrc = faviconUrl.trim()
    ? resolveMediaUrl(faviconUrl.trim())
    : resolvedLogoSrc;
  const storeInitial = tenant.name.trim().charAt(0).toUpperCase() || 'M';
  const brandingDirty =
    (logoUrl.trim() || null) !== (tenant.logoUrl ?? null) ||
    (faviconUrl.trim() || null) !== (tenant.faviconUrl ?? null);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{t.settings.title}</h1>
          <p className="page-head__desc tabular">
            /s/{tenant.slug} · ID {tenant.id}
          </p>
        </div>
        <div className="page-head__actions">
          <StatusBadge
            kind="tenant"
            value={tenant.status}
            label={tenantStatusLabel(tenant.status)}
          />
        </div>
      </div>

      <Panel flush>
        <form
          onSubmit={handleSubmit((values) => {
            if (!canManageSettings) return;
            renameMutation.mutate(values);
          })}
        >
          <FormSection
            title={t.settings.generalIdentity}
            columns={2}
            footer={
              <Button
                type="submit"
                variant="primary"
                disabled={!canManageSettings || renameMutation.isPending}
              >
                {renameMutation.isPending
                  ? t.common.saving
                  : t.settings.saveStoreName}
              </Button>
            }
          >
            <Field label={t.settings.displayName} error={errors.name?.message}>
              {(id, describedBy) => (
                <TextInput
                  id={id}
                  aria-describedby={describedBy}
                  type="text"
                  {...register('name')}
                />
              )}
            </Field>

            <Field label={t.settings.immutableSlug}>
              {(id) => (
                <TextInput
                  id={id}
                  type="text"
                  value={tenant.slug}
                  disabled
                  style={{
                    background: 'var(--surface-2)',
                    color: 'var(--text-3)',
                    cursor: 'not-allowed',
                  }}
                />
              )}
            </Field>
          </FormSection>
        </form>
      </Panel>

      <Panel flush>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!canManageSettings) return;
            brandingMutation.mutate({
              logoUrl: logoUrl.trim() || null,
              faviconUrl: faviconUrl.trim() || null,
            });
          }}
        >
          <FormSection
            title={tr(
              locale,
              'Mağaza İkonu və Brendinq',
              'Store Icon & Branding',
              'Иконка и брендинг магазина',
            )}
            description={tr(
              locale,
              'Vitrində, admin paneldə və brauzer tabında görünən mağaza ikonunu yükləyin və ya URL daxil edin.',
              'Upload or link the store logo and browser tab favicon shown across your storefront and admin studio.',
              'Загрузите или укажите ссылку на логотип и фавикон магазина для витрины, админ-панели и вкладки браузера.',
            )}
            columns={2}
            footer={
              <Button
                type="submit"
                variant="primary"
                disabled={
                  !canManageSettings ||
                  brandingMutation.isPending ||
                  uploadingLogo ||
                  uploadingFavicon ||
                  !brandingDirty
                }
              >
                {brandingMutation.isPending
                  ? t.common.saving
                  : tr(
                      locale,
                      'İkon və brendinqi yadda saxla',
                      'Save icon & branding',
                      'Сохранить иконку и брендинг',
                    )}
              </Button>
            }
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 'var(--r-card)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--line)',
                    display: 'grid',
                    placeItems: 'center',
                    overflow: 'hidden',
                    flexShrink: 0,
                  }}
                >
                  {resolvedLogoSrc && !logoImgError ? (
                    <img
                      src={resolvedLogoSrc}
                      alt={tenant.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={() => setLogoImgError(true)}
                    />
                  ) : (
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: 'var(--fs-20)',
                        color: 'var(--text-2)',
                      }}
                    >
                      {storeInitial}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2 min-w-0">
                  <div className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>
                    {tr(
                      locale,
                      'Mağaza İkonu / Loqo',
                      'Store Icon / Logo',
                      'Иконка / Логотип магазина',
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      aria-label={tr(
                        locale,
                        'Mağaza ikonu faylı seç',
                        'Choose store icon file',
                        'Выбрать файл иконки магазина',
                      )}
                      onChange={(e) => {
                        const picked = e.target.files?.[0];
                        e.target.value = '';
                        void handleFileUpload('logo', picked);
                      }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={!canManageSettings || uploadingLogo || brandingMutation.isPending}
                      onClick={() => logoInputRef.current?.click()}
                    >
                      <Upload size={15} aria-hidden />
                      <span>
                        {uploadingLogo
                          ? tr(locale, 'Yüklənir...', 'Uploading...', 'Загрузка...')
                          : tr(locale, 'İkon yüklə', 'Upload icon', 'Загрузить иконку')}
                      </span>
                    </Button>
                    {logoUrl.trim() ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canManageSettings || brandingMutation.isPending}
                        onClick={() => {
                          setLogoUrl('');
                          void brandingMutation.mutate({
                            logoUrl: null,
                            faviconUrl: faviconUrl.trim() || null,
                          });
                        }}
                      >
                        <Trash2 size={15} aria-hidden />
                        <span>{tr(locale, 'Sil', 'Remove', 'Удалить')}</span>
                      </Button>
                    ) : null}
                  </div>
                  <p style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
                    {tr(
                      locale,
                      'PNG, JPG və ya WEBP · maks. 5 MB (tövsiyə: kvadrat 256×256)',
                      'PNG, JPG, or WEBP · max 5 MB (recommended: square 256×256)',
                      'PNG, JPG или WEBP · макс. 5 МБ (рек.: квадрат 256×256)',
                    )}
                  </p>
                </div>
              </div>

              <Field
                label={tr(
                  locale,
                  'Mağaza İkonu URL (və ya yüklənmiş yol)',
                  'Store Icon URL (or uploaded path)',
                  'URL иконки магазина (или путь)',
                )}
              >
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    placeholder="https://... /uploads/..."
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                  />
                )}
              </Field>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <div
                  style={{
                    minWidth: 72,
                    height: 72,
                    padding: '0 14px',
                    borderRadius: 'var(--r-card)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--line)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexShrink: 0,
                  }}
                >
                  {resolvedFaviconSrc && !faviconImgError ? (
                    <img
                      src={resolvedFaviconSrc}
                      alt=""
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '6px',
                        objectFit: 'cover',
                        flexShrink: 0,
                      }}
                      onError={() => setFaviconImgError(true)}
                    />
                  ) : (
                    <Globe size={20} style={{ color: 'var(--text-3)', flexShrink: 0 }} aria-hidden />
                  )}
                  <span
                    style={{
                      fontSize: 'var(--fs-12)',
                      fontWeight: 600,
                      color: 'var(--text-2)',
                      maxWidth: 92,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tenant.name}
                  </span>
                </div>

                <div className="flex flex-col gap-2 min-w-0">
                  <div className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>
                    {tr(
                      locale,
                      'Brauzer Tab İkonu (Favicon)',
                      'Browser Tab Icon (Favicon)',
                      'Иконка вкладки браузера (Favicon)',
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={faviconInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      aria-label={tr(
                        locale,
                        'Favicon faylı seç',
                        'Choose favicon file',
                        'Выбрать файл фавикона',
                      )}
                      onChange={(e) => {
                        const picked = e.target.files?.[0];
                        e.target.value = '';
                        void handleFileUpload('favicon', picked);
                      }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={!canManageSettings || uploadingFavicon || brandingMutation.isPending}
                      onClick={() => faviconInputRef.current?.click()}
                    >
                      <ImageIcon size={15} aria-hidden />
                      <span>
                        {uploadingFavicon
                          ? tr(locale, 'Yüklənir...', 'Uploading...', 'Загрузка...')
                          : tr(locale, 'Favicon yüklə', 'Upload favicon', 'Загрузить фавикон')}
                      </span>
                    </Button>
                    {faviconUrl.trim() ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canManageSettings || brandingMutation.isPending}
                        onClick={() => {
                          setFaviconUrl('');
                          void brandingMutation.mutate({
                            logoUrl: logoUrl.trim() || null,
                            faviconUrl: null,
                          });
                        }}
                      >
                        <Trash2 size={15} aria-hidden />
                        <span>{tr(locale, 'Sil', 'Remove', 'Удалить')}</span>
                      </Button>
                    ) : null}
                  </div>
                  <p style={{ fontSize: 'var(--fs-12)', color: 'var(--text-3)' }}>
                    {tr(
                      locale,
                      'Boş saxlanarsa avtomatik olaraq Mağaza İkonu istifadə olunur.',
                      'Falls back automatically to your Store Icon if left empty.',
                      'Если оставить пустым, автоматически используется иконка магазина.',
                    )}
                  </p>
                </div>
              </div>

              <Field
                label={tr(
                  locale,
                  'Favicon URL (ixtiyari)',
                  'Favicon URL (optional)',
                  'URL фавикона (необязательно)',
                )}
              >
                {(id) => (
                  <TextInput
                    id={id}
                    type="text"
                    placeholder="https://... /uploads/..."
                    value={faviconUrl}
                    onChange={(e) => setFaviconUrl(e.target.value)}
                  />
                )}
              </Field>
            </div>
          </FormSection>
        </form>
      </Panel>

      <Panel>
        <PanelSection>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1 max-w-xl">
              <h2 className="panel__title">{t.settings.operationalState}</h2>
              <p className="panel__desc">
                {isActive ? t.settings.activeDesc : t.settings.suspendedDesc}
              </p>
            </div>

            <Button
              type="button"
              variant={isActive ? 'danger' : 'primary'}
              disabled={!canManageSettings || statusMutation.isPending}
              onClick={() =>
                statusMutation.mutate(
                  isActive ? TenantStatus.Suspended : TenantStatus.Active,
                )
              }
            >
              {statusMutation.isPending
                ? t.common.saving
                : isActive
                  ? t.settings.suspendBtn
                  : t.settings.activateBtn}
            </Button>
          </div>
        </PanelSection>
      </Panel>
    </div>
  );
}
