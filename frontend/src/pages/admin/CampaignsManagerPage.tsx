import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flame, Pencil, Plus, Search, Trash2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { growthApi } from '@/api/growthApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Switch } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { FormSection } from '@/components/ui/FormSection';
import { Modal } from '@/components/ui/Modal';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { Table, type TableColumn } from '@/components/ui/Table';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/lib/cn';
import { extractProblemMessage, formatCurrency, formatDateTime, parseUtcDate } from '@/lib/format';
import { CouponDiscountType, TENANT_PERMISSIONS, type CouponDiscountTypeValue } from '@/types/api';
import type { CampaignResponse, UpsertCampaignRequest } from '@/types/growth';

type CampaignFilter = 'all' | 'live' | 'scheduled' | 'ended' | 'inactive';

function toLocalDateTimeInput(iso: string): string {
  const d = parseUtcDate(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getCampaignLifecycle(
  campaign: CampaignResponse,
): 'live' | 'scheduled' | 'ended' | 'inactive' {
  if (!campaign.isActive) return 'inactive';
  const now = Date.now();
  const start = parseUtcDate(campaign.startsAtUtc).getTime();
  const end = parseUtcDate(campaign.endsAtUtc).getTime();
  if (now < start) return 'scheduled';
  if (now > end) return 'ended';
  return 'live';
}

export function CampaignsManagerPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { t, locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);

  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<CampaignFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CampaignResponse | null>(null);
  const [deletingCampaign, setDeletingCampaign] = useState<CampaignResponse | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [isFlashSale, setIsFlashSale] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [discountType, setDiscountType] = useState<CouponDiscountTypeValue>(
    CouponDiscountType.Percentage,
  );
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [startsAtLocal, setStartsAtLocal] = useState('');
  const [endsAtLocal, setEndsAtLocal] = useState('');
  const [priority, setPriority] = useState('10');

  const canViewCampaigns = !accessLoading && !accessError && can(TENANT_PERMISSIONS.OrdersRead);

  const campaignsQuery = useQuery({
    queryKey: ['campaigns', tenantId],
    queryFn: () => growthApi.getCampaigns(tenantId!),
    enabled: Boolean(tenantId) && canViewCampaigns,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: UpsertCampaignRequest) => {
      if (editingCampaign) {
        return growthApi.updateCampaign(tenantId!, editingCampaign.id, payload);
      }
      return growthApi.createCampaign(tenantId!, payload);
    },
    onSuccess: () => {
      toast.success(
        editingCampaign
          ? tr(locale, 'Kampaniya yeniləndi', 'Campaign updated', 'Кампания обновлена')
          : tr(locale, 'Kampaniya yaradıldı', 'Campaign created', 'Кампания создана'),
      );
      queryClient.invalidateQueries({ queryKey: ['campaigns', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'campaigns'] });
      closeModal();
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ campaignId, nextActive }: { campaignId: string; nextActive: boolean }) =>
      growthApi.setCampaignActive(tenantId!, campaignId, nextActive),
    onSuccess: (updated) => {
      toast.success(
        updated.isActive
          ? tr(locale, 'Kampaniya aktivləşdirildi', 'Campaign activated', 'Кампания активирована')
          : tr(locale, 'Kampaniya deaktiv edildi', 'Campaign deactivated', 'Кампания деактивирована'),
      );
      queryClient.invalidateQueries({ queryKey: ['campaigns', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'campaigns'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (campaignId: string) => growthApi.deleteCampaign(tenantId!, campaignId),
    onSuccess: () => {
      toast.success(tr(locale, 'Kampaniya silindi', 'Campaign deleted', 'Кампания удалена'));
      setDeletingCampaign(null);
      queryClient.invalidateQueries({ queryKey: ['campaigns', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'campaigns'] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function openCreate() {
    const now = new Date();
    const inThreeDays = new Date(now.getTime() + 72 * 3600 * 1000);
    setEditingCampaign(null);
    setName('');
    setDescription('');
    setBadgeText('FLASH -15%');
    setIsFlashSale(true);
    setIsActive(true);
    setDiscountType(CouponDiscountType.Percentage);
    setDiscountValue('15');
    setMinOrderAmount('');
    setStartsAtLocal(toLocalDateTimeInput(now.toISOString()));
    setEndsAtLocal(toLocalDateTimeInput(inThreeDays.toISOString()));
    setPriority('10');
    setModalOpen(true);
  }

  function openEdit(campaign: CampaignResponse) {
    setEditingCampaign(campaign);
    setName(campaign.name);
    setDescription(campaign.description ?? '');
    setBadgeText(campaign.badgeText ?? '');
    setIsFlashSale(campaign.isFlashSale);
    setIsActive(campaign.isActive);
    setDiscountType(campaign.discountType);
    setDiscountValue(String(campaign.discountValue));
    setMinOrderAmount(
      campaign.minOrderAmount !== null && campaign.minOrderAmount !== undefined
        ? String(campaign.minOrderAmount)
        : '',
    );
    setStartsAtLocal(toLocalDateTimeInput(campaign.startsAtUtc));
    setEndsAtLocal(toLocalDateTimeInput(campaign.endsAtUtc));
    setPriority(String(campaign.priority));
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingCampaign(null);
  }

  function handleSave() {
    if (!name.trim()) {
      toast.error(
        tr(locale, 'Kampaniya adını daxil edin', 'Enter campaign name', 'Введите название кампании'),
      );
      return;
    }

    const parsedDiscount = Number(discountValue);
    if (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0) {
      toast.error(
        tr(
          locale,
          'Endirim dəyəri müsbət ədəd olmalıdır',
          'Discount value must be positive',
          'Значение скидки должно быть положительным',
        ),
      );
      return;
    }
    if (discountType === CouponDiscountType.Percentage && parsedDiscount > 100) {
      toast.error(
        tr(
          locale,
          'Faiz endirimi 100-dən böyük ola bilməz',
          'Percentage discount cannot exceed 100%',
          'Процентная скидка не может превышать 100%',
        ),
      );
      return;
    }
    if (Math.round(parsedDiscount * 100) / 100 !== parsedDiscount) {
      toast.error(
        tr(
          locale,
          'Endirim dəyəri ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
          'Discount value must have at most 2 decimal places',
          'Размер скидки должен содержать не более 2 знаков после запятой',
        ),
      );
      return;
    }

    let parsedMinOrder: number | null = null;
    if (minOrderAmount.trim()) {
      parsedMinOrder = Number(minOrderAmount);
      if (
        !Number.isFinite(parsedMinOrder) ||
        parsedMinOrder < 0 ||
        Math.round(parsedMinOrder * 100) / 100 !== parsedMinOrder
      ) {
        toast.error(
          tr(
            locale,
            'Minimum sifariş məbləği 0 və ya müsbət olmalı və ən çoxu 2 ondalıq rəqəmdən ibarət olmalıdır',
            'Minimum order amount must be non-negative with at most 2 decimal places',
            'Минимальная сумма заказа должна быть неотрицательной с не более чем 2 знаками после запятой',
          ),
        );
        return;
      }
    }

    if (!startsAtLocal || !endsAtLocal) {
      toast.error(
        tr(
          locale,
          'Başlama və bitmə tarixlərini seçin',
          'Select start and end date/time',
          'Выберите дату начала и окончания',
        ),
      );
      return;
    }

    const startsDate = new Date(startsAtLocal);
    const endsDate = new Date(endsAtLocal);
    if (Number.isNaN(startsDate.getTime()) || Number.isNaN(endsDate.getTime()) || endsDate <= startsDate) {
      toast.error(
        tr(
          locale,
          'Bitmə tarixi başlama tarixindən sonra olmalıdır',
          'End time must be after start time',
          'Время окончания должно быть позже времени начала',
        ),
      );
      return;
    }

    const trimmedPriority = priority.trim();
    const parsedPriority = Number(trimmedPriority);
    if (!trimmedPriority || !Number.isInteger(parsedPriority)) {
      toast.error(
        tr(
          locale,
          'Prioritet tam ədəd olmalıdır',
          'Priority must be an integer',
          'Приоритет должен быть целым числом',
        ),
      );
      return;
    }

    saveMutation.mutate({
      name: name.trim(),
      description: description.trim() || null,
      badgeText: badgeText.trim() || null,
      discountType,
      discountValue: parsedDiscount,
      minOrderAmount: parsedMinOrder,
      startsAtUtc: startsDate.toISOString(),
      endsAtUtc: endsDate.toISOString(),
      isFlashSale,
      isActive,
      priority: parsedPriority,
    });
  }

  const campaigns = campaignsQuery.data ?? [];

  const filteredCampaigns = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return campaigns.filter((c) => {
      const state = getCampaignLifecycle(c);
      if (filter !== 'all' && state !== filter) return false;
      if (
        q &&
        !`${c.name} ${c.badgeText ?? ''} ${c.description ?? ''}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [campaigns, searchTerm, filter]);

  const columns: TableColumn<CampaignResponse>[] = [
    {
      key: 'name',
      header: tr(locale, 'Kampaniya', 'Campaign', 'Кампания'),
      render: (campaign) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 650, color: 'var(--text)' }}>{campaign.name}</span>
            {campaign.isFlashSale ? (
              <Badge tone="warning" icon={<Zap size={12} />}>
                ⚡ Flash Sale
              </Badge>
            ) : null}
            {campaign.badgeText ? <Badge tone="info">{campaign.badgeText}</Badge> : null}
          </div>
          {campaign.description ? (
            <span
              style={{
                fontSize: 'var(--fs-12)',
                color: 'var(--text-2)',
                maxWidth: 300,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {campaign.description}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: t.common.status,
      render: (campaign) => {
        const state = getCampaignLifecycle(campaign);
        if (state === 'live') {
          if (!accessLoading && (accessError || !canViewCampaigns)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Kampaniyaları görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing campaigns requires store ownership or orders.read permission.',
            'Для просмотра кампаний требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
            <Badge tone="success" dot>
              {tr(locale, 'Canlı / Live', 'Live', 'Активна')}
            </Badge>
          );
        }
        if (state === 'scheduled') {
          if (!accessLoading && (accessError || !canViewCampaigns)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Kampaniyaları görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing campaigns requires store ownership or orders.read permission.',
            'Для просмотра кампаний требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
            <Badge tone="info" dot>
              {tr(locale, 'Planlaşdırılıb', 'Scheduled', 'Запланирована')}
            </Badge>
          );
        }
        if (state === 'ended') {
          if (!accessLoading && (accessError || !canViewCampaigns)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Kampaniyaları görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing campaigns requires store ownership or orders.read permission.',
            'Для просмотра кампаний требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
            <Badge tone="warning" dot>
              {tr(locale, 'Bitib', 'Ended', 'Завершена')}
            </Badge>
          );
        }
        if (!accessLoading && (accessError || !canViewCampaigns)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Kampaniyaları görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing campaigns requires store ownership or orders.read permission.',
            'Для просмотра кампаний требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
          <Badge tone="neutral" dot>
            {tr(locale, 'Deaktiv', 'Inactive', 'Отключена')}
          </Badge>
        );
      },
    },
    {
      key: 'discount',
      header: tr(locale, 'Endirim qaydası', 'Discount Rule', 'Правило скидки'),
      render: (campaign) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="tabular" style={{ fontWeight: 700, color: 'var(--text)' }}>
            {campaign.discountType === CouponDiscountType.Percentage
              ? `-${campaign.discountValue}%`
              : `-${formatCurrency(campaign.discountValue)}`}
          </span>
          {campaign.minOrderAmount !== null && campaign.minOrderAmount !== undefined ? (
            <span className="tabular" style={{ fontSize: 'var(--fs-11)', color: 'var(--text-3)' }}>
              {tr(locale, 'Min:', 'Min:', 'Мин:')} {formatCurrency(campaign.minOrderAmount)}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'window',
      header: tr(locale, 'Tarix aralığı', 'Schedule Window', 'Период действия'),
      render: (campaign) => (
        <div
          className="tabular"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            fontSize: 'var(--fs-12)',
            color: 'var(--text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          <span>{formatDateTime(campaign.startsAtUtc)}</span>
          <span>→ {formatDateTime(campaign.endsAtUtc)}</span>
        </div>
      ),
    },
    {
      key: 'priority',
      header: tr(locale, 'Prioritet', 'Priority', 'Приоритет'),
      render: (campaign) => (
        <Badge tone="neutral" className="tabular">
          {campaign.priority}
        </Badge>
      ),
    },
    {
      key: 'metrics',
      header: tr(locale, 'İstifadə / Endirim', 'Usage / Savings', 'Заказы / Скидка'),
      render: (campaign) => (
        <div className="tabular" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontWeight: 600, fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
            {campaign.appliedOrdersCount} {tr(locale, 'sifariş', 'orders', 'заказов')}
          </span>
          <span style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}>
            {formatCurrency(campaign.totalDiscountGiven)}
          </span>
        </div>
      ),
    },
    {
      key: 'active',
      header: tr(locale, 'Aktiv', 'Active', 'Активна'),
      render: (campaign) => (
        <div onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            role="switch"
            aria-checked={campaign.isActive}
            aria-label={`${tr(locale, 'Kampaniyanı dəyiş', 'Toggle campaign', 'Переключить кампанию')} ${campaign.name}`}
            disabled={toggleActiveMutation.isPending}
            onClick={() =>
              toggleActiveMutation.mutate({
                campaignId: campaign.id,
                nextActive: !campaign.isActive,
              })
            }
            className={cn('switch', campaign.isActive && 'is-on')}
          >
            <span className="switch__thumb" />
          </button>
        </div>
      ),
    },
    {
      key: 'actions',
      header: t.common.actions,
      align: 'right',
      render: (campaign) => (
        <div
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openEdit(campaign)}
            aria-label={`${t.common.edit} ${campaign.name}`}
            title={t.common.edit}
            leadingIcon={<Pencil size={15} />}
          />
          <Button
            size="sm"
            variant="danger"
            onClick={() => setDeletingCampaign(campaign)}
            aria-label={`${tr(locale, 'Sil', 'Delete', 'Удалить')} ${campaign.name}`}
            title={tr(locale, 'Sil', 'Delete', 'Удалить')}
            leadingIcon={<Trash2 size={15} />}
          />
        </div>
      ),
    },
  ];

  if (!accessLoading && (accessError || !canViewCampaigns)) {
    return (
      <div className="page">
        <ErrorState
          title={tr(locale, 'Bu bölməyə icazəniz yoxdur', 'Access Denied', 'Нет доступа к разделу')}
          description={tr(
            locale,
            'Kampaniyaları görmək üçün mağaza sahibi və ya orders.read icazəsi tələb olunur.',
            'Viewing campaigns requires store ownership or orders.read permission.',
            'Для просмотра кампаний требуется роль владельца или право orders.read.',
          )}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title inline-flex items-center gap-2.5">
            <Flame size={24} style={{ color: 'var(--blue-600)' }} aria-hidden />
            <span>
              {tr(
                locale,
                'Kampaniyalar & Flash Sale',
                'Campaigns & Flash Sales',
                'Кампании и Flash-акции',
              )}
            </span>
          </h1>
          <p className="page-head__desc">
            {tr(
              locale,
              'Avtomatik endirim kampaniyaları, vaxtlı Flash Sale aksiyaları və vitrin promo zolaqlarını idarə edin.',
              'Manage automatic store-wide discount campaigns, timed Flash Sales, and storefront promo strips.',
              'Управляйте автоматическими скидочными кампаниями, временными Flash-акциями и промо-баннерами.',
            )}
          </p>
        </div>
        <div className="page-head__actions">
          <Button variant="primary" leadingIcon={<Plus size={18} />} onClick={openCreate}>
            {tr(locale, 'Yeni Kampaniya', 'New Campaign', 'Новая кампания')}
          </Button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-bar__search">
          <TextInput
            type="search"
            leading={<Search size={16} />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={tr(
              locale,
              'Kampaniya adı və ya nişan ilə axtar...',
              'Search by campaign name or badge...',
              'Поиск по названию или бейджу...',
            )}
          />
        </div>
        <Segmented
          size="sm"
          label={t.common.status}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t.common.all },
            { value: 'live', label: tr(locale, 'Canlı', 'Live', 'Активные') },
            { value: 'scheduled', label: tr(locale, 'Planlaşdırılıb', 'Scheduled', 'Запланированные') },
            { value: 'ended', label: tr(locale, 'Bitib', 'Ended', 'Завершённые') },
            { value: 'inactive', label: tr(locale, 'Deaktiv', 'Inactive', 'Отключённые') },
          ]}
        />
      </div>

      {campaignsQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Kampaniyaları yükləmək mümkün olmadı',
            'Failed to load campaigns',
            'Не удалось загрузить кампании',
          )}
          description={extractProblemMessage(campaignsQuery.error)}
          onRetry={() => void campaignsQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={filteredCampaigns}
            rowKey={(c) => c.id}
            loading={accessLoading || campaignsQuery.isLoading}
            onRowClick={openEdit}
            emptyTitle={tr(locale, 'Hələ kampaniya yoxdur', 'No campaigns yet', 'Кампаний пока нет')}
            emptyDescription={tr(
              locale,
              'Müştərilərə avtomatik endirimlər və Flash Sale sayğacları göstərmək üçün kampaniya yaradın.',
              'Create a campaign to offer automatic discounts and Flash Sale countdown banners on your storefront.',
              'Создайте кампанию, чтобы предложить автоматические скидки и баннеры Flash-акций на витрине.',
            )}
            emptyActions={
              campaigns.length === 0 ? (
                <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={openCreate}>
                  {tr(locale, 'İlk Kampaniyanı Yarat', 'Create First Campaign', 'Создать кампанию')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setFilter('all');
                  }}
                >
                  {tr(locale, 'Filtrləri sıfırla', 'Reset filters', 'Сбросить фильтры')}
                </Button>
              )
            }
          />
        </Panel>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="md"
        title={
          editingCampaign
            ? tr(locale, 'Kampaniyanı Redaktə Et', 'Edit Campaign', 'Редактировать кампанию')
            : tr(locale, 'Yeni Kampaniya Yarat', 'Create Campaign', 'Создать кампанию')
        }
        description={tr(
          locale,
          'Endirim növünü, vaxt aralığını və Flash Sale görünüşünü tənzimləyin.',
          'Configure discount rule, active schedule window, and Flash Sale presentation.',
          'Настройте правило скидки, период действия и отображение Flash-акции.',
        )}
        footer={
          <>
            <Button variant="secondary" disabled={saveMutation.isPending} onClick={closeModal}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" disabled={saveMutation.isPending} onClick={handleSave}>
              {saveMutation.isPending
                ? t.common.saving
                : editingCampaign
                  ? t.common.save
                  : tr(locale, 'Kampaniya Yarat', 'Create Campaign', 'Создать')}
            </Button>
          </>
        }
      >
        <Panel flush>
          <FormSection
            title={tr(locale, 'Əsas Məlumatlar', 'Campaign Details', 'Основные данные')}
            columns={2}
          >
            <div style={{ gridColumn: '1 / -1' }}>
              <Field label={tr(locale, 'Kampaniya Adı', 'Campaign Name', 'Название кампании')}>
                {(id) => (
                  <TextInput
                    id={id}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tr(
                      locale,
                      'Həftəsonu Flash Endirim',
                      'Weekend Flash Sale',
                      'Flash-скидка выходного дня',
                    )}
                  />
                )}
              </Field>
            </div>

            <Field label={tr(locale, 'Nişan Mətni (Badge)', 'Badge Text', 'Текст бейджа')}>
              {(id) => (
                <TextInput
                  id={id}
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="FLASH -20%"
                />
              )}
            </Field>

            <Field label={tr(locale, 'Prioritet (Tam ədəd)', 'Priority (Integer)', 'Приоритет')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  step="1"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              )}
            </Field>

            <div style={{ gridColumn: '1 / -1' }}>
              <Field label={tr(locale, 'Təsvir (İstəyə bağlı)', 'Description (Optional)', 'Описание')}>
                {(id) => (
                  <textarea
                    id={id}
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--r-control)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      fontSize: 'var(--fs-14)',
                      resize: 'vertical',
                    }}
                  />
                )}
              </Field>
            </div>
          </FormSection>

          <FormSection
            title={tr(locale, 'Endirim Qaydası', 'Discount Rule', 'Правило скидки')}
            columns={2}
          >
            <Field label={tr(locale, 'Endirim Növü', 'Discount Type', 'Тип скидки')}>
              {(id) => (
                <Select
                  id={id}
                  value={String(discountType)}
                  onChange={(e) =>
                    setDiscountType(Number(e.target.value) as CouponDiscountTypeValue)
                  }
                  options={[
                    {
                      value: String(CouponDiscountType.Percentage),
                      label: tr(locale, 'Faiz (%)', 'Percentage (%)', 'Процент (%)'),
                    },
                    {
                      value: String(CouponDiscountType.FixedAmount),
                      label: tr(locale, 'Sabit Məbləğ', 'Fixed Amount', 'Фиксированная сумма'),
                    },
                  ]}
                />
              )}
            </Field>

            <Field label={tr(locale, 'Endirim Dəyəri', 'Discount Value', 'Размер скидки')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
              )}
            </Field>

            <div style={{ gridColumn: '1 / -1' }}>
              <Field
                label={tr(
                  locale,
                  'Minimum Sifariş Məbləği (İstəyə bağlı)',
                  'Minimum Order Amount (Optional)',
                  'Минимальная сумма заказа (необязательно)',
                )}
              >
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="100"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                  />
                )}
              </Field>
            </div>
          </FormSection>

          <FormSection
            title={tr(locale, 'Vaxt Aralığı və Status', 'Schedule & Flags', 'Расписание и флаги')}
            columns={2}
          >
            <Field label={tr(locale, 'Başlama Tarixi', 'Starts At', 'Дата начала')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="datetime-local"
                  value={startsAtLocal}
                  onChange={(e) => setStartsAtLocal(e.target.value)}
                />
              )}
            </Field>

            <Field label={tr(locale, 'Bitmə Tarixi', 'Ends At', 'Дата окончания')}>
              {(id) => (
                <TextInput
                  id={id}
                  type="datetime-local"
                  value={endsAtLocal}
                  onChange={(e) => setEndsAtLocal(e.target.value)}
                />
              )}
            </Field>

            <div style={{ gridColumn: '1 / -1' }}>
              <Switch
                checked={isFlashSale}
                onChange={setIsFlashSale}
                label={tr(locale, 'Flash Sale rejimi (Sayğac)', 'Flash Sale (Live Countdown)', 'Режим Flash Sale (таймер)')}
                description={tr(
                  locale,
                  'Vitrində xüsusi ⚡ Flash Sale nişanı və canlı geri sayım göstərir.',
                  'Highlights the campaign with a ⚡ Flash Sale badge and live HH:MM:SS countdown.',
                  'Выделяет кампанию бейджем ⚡ Flash Sale и живым таймером обратного отсчёта.',
                )}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <Switch
                checked={isActive}
                onChange={setIsActive}
                label={tr(locale, 'Kampaniya aktivdir', 'Campaign is active', 'Кампания активна')}
              />
            </div>
          </FormSection>
        </Panel>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingCampaign)}
        onClose={() => setDeletingCampaign(null)}
        onConfirm={() => {
          if (deletingCampaign) {
            deleteMutation.mutate(deletingCampaign.id);
          }
        }}
        tone="danger"
        loading={deleteMutation.isPending}
        title={tr(
          locale,
          `Kampaniyanı sil: ${deletingCampaign?.name ?? ''}`,
          `Delete campaign: ${deletingCampaign?.name ?? ''}`,
          `Удалить кампанию: ${deletingCampaign?.name ?? ''}`,
        )}
        description={tr(
          locale,
          'Bu kampaniyanı silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz.',
          'Are you sure you want to delete this campaign? This action cannot be undone.',
          'Вы уверены, что хотите удалить эту кампанию? Это действие необратимо.',
        )}
        confirmLabel={tr(locale, 'Sil', 'Delete', 'Удалить')}
      />
    </div>
  );
}
