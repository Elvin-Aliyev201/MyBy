import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Search, Star, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { reviewsApi } from '@/api/reviewsApi';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented, type SegmentOption } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatDateTime } from '@/lib/format';
import { TENANT_PERMISSIONS, type ProductReviewResponse } from '@/types/api';

type ApprovalFilter = 'all' | 'pending' | 'approved';

export function ReviewsManagementPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { locale } = useTranslation();
  const { can, isLoading: accessLoading, isError: accessError } = useTenantAccess(tenantId);
  const canManageCatalog = !accessLoading && !accessError && can(TENANT_PERMISSIONS.CatalogManage);

  const [filter, setFilter] = useState<ApprovalFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReview, setSelectedReview] = useState<ProductReviewResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);

  const copy = {
    title: tr(locale, 'Müştəri rəyləri', 'Product Reviews', 'Отзывы покупателей'),
    subtitle: tr(
      locale,
      'Məhsul rəylərini nəzərdən keçirin, təsdiqləyin və ya silin',
      'Moderate customer product reviews, approve visibility, or remove entries',
      'Проверяйте отзывы о товарах, подтверждайте публикацию или удаляйте записи',
    ),
    searchPlaceholder: tr(
      locale,
      'Məhsul, müəllif və ya rəy mətni üzrə axtar...',
      'Search by product, author, or comment...',
      'Поиск по товару, автору или тексту отзыва...',
    ),
    tabAll: tr(locale, 'Hamısı', 'All', 'Все'),
    tabPending: tr(locale, 'Gözləyən', 'Pending', 'Ожидают'),
    tabApproved: tr(locale, 'Təsdiqlənmiş', 'Approved', 'Одобренные'),
    emptyTitle: tr(locale, 'Rəy tapılmadı', 'No reviews found', 'Отзывы не найдены'),
    emptyDesc: tr(
      locale,
      'Bu filtr üzrə hələ heç bir müştəri rəyi mövcud deyil.',
      'There are no customer reviews matching the selected filter yet.',
      'По выбранному фильтру пока нет отзывов покупателей.',
    ),
    colProduct: tr(locale, 'Məhsul', 'Product', 'Товар'),
    colAuthor: tr(locale, 'Müəllif', 'Author', 'Автор'),
    colRating: tr(locale, 'Reytinq', 'Rating', 'Рейтинг'),
    colReview: tr(locale, 'Rəy', 'Review', 'Отзыв'),
    colStatus: tr(locale, 'Status', 'Status', 'Статус'),
    colCreated: tr(locale, 'Tarix', 'Created', 'Дата'),
    colActions: tr(locale, 'Əməliyyatlar', 'Actions', 'Действия'),
    approvedStatus: tr(locale, 'Təsdiqlənib', 'Approved', 'Одобрен'),
    pendingStatus: tr(locale, 'Gözləmədə', 'Pending', 'На проверке'),
    approve: tr(locale, 'Təsdiqlə', 'Approve', 'Одобрить'),
    unapprove: tr(locale, 'Gizlət', 'Unapprove', 'Скрыть'),
    deleteLabel: tr(locale, 'Sil', 'Delete', 'Удалить'),
    approvedToast: tr(locale, 'Rəy təsdiqləndi', 'Review approved', 'Отзыв одобрен'),
    unapprovedToast: tr(locale, 'Rəy gizlədildi', 'Review unapproved', 'Отзыв скрыт'),
    deletedToast: tr(locale, 'Rəy silindi', 'Review deleted', 'Отзыв удалён'),
    modalSubtitle: tr(
      locale,
      'Rəy təfərrüatları və moderasiya',
      'Review details and moderation',
      'Детали отзыва и модерация',
    ),
  };

  const reviewsQuery = useQuery({
    queryKey: ['admin-reviews', tenantId],
    queryFn: () => reviewsApi.getAdminReviews(tenantId!),
    enabled: Boolean(tenantId),
  });
  const [deleteTarget, setDeleteTarget] = useState<typeof selectedReview>(null);

  const approvalMutation = useMutation({
    mutationFn: ({ reviewId, isApproved }: { reviewId: string; isApproved: boolean }) =>
      reviewsApi.setReviewApproval(tenantId!, reviewId, isApproved),
    onSuccess: (updated) => {
      toast.success(updated.isApproved ? copy.approvedToast : copy.unapprovedToast);
      if (selectedReview?.id === updated.id) {
        setSelectedReview(updated);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-reviews', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (reviewId: string) => reviewsApi.deleteReview(tenantId!, reviewId),
    onSuccess: (_, reviewId) => {
      toast.success(copy.deletedToast);
      setSelectedIds((prev) => prev.filter((id) => id !== reviewId));
      if (selectedReview?.id === reviewId) {
        setSelectedReview(null);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-reviews', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const bulkApprovalMutation = useMutation({
    mutationFn: async ({
      reviewIds,
      isApproved,
    }: {
      reviewIds: string[];
      isApproved: boolean;
    }) => {
      const results = await Promise.allSettled(
        reviewIds.map((id) => reviewsApi.setReviewApproval(tenantId!, id, isApproved)),
      );
      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.length - succeeded;
      return { succeeded, failed, isApproved };
    },
    onSuccess: ({ succeeded, failed, isApproved }) => {
      setSelectedIds([]);
      if (succeeded > 0) {
        toast.success(
          isApproved
            ? tr(
                locale,
                `${succeeded} rəy təsdiqləndi`,
                `${succeeded} review(s) approved`,
                `Одобрено отзывов: ${succeeded}`,
              )
            : tr(
                locale,
                `${succeeded} rəy gizlədildi`,
                `${succeeded} review(s) hidden`,
                `Скрыто отзывов: ${succeeded}`,
              ),
        );
      }
      if (failed > 0) {
        toast.error(
          tr(
            locale,
            `${failed} rəy yenilənə bilmədi`,
            `Failed to update ${failed} review(s)`,
            `Не удалось обновить отзывов: ${failed}`,
          ),
        );
      }
      queryClient.invalidateQueries({ queryKey: ['admin-reviews', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => {
      setSelectedIds([]);
      toast.error(extractProblemMessage(err));
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (reviewIds: string[]) => {
      const results = await Promise.allSettled(
        reviewIds.map((id) => reviewsApi.deleteReview(tenantId!, id)),
      );
      const deletedIds = reviewIds.filter((_, index) => results[index].status === 'fulfilled');
      const failed = results.length - deletedIds.length;
      return { deletedIds, failed };
    },
    onSuccess: ({ deletedIds, failed }) => {
      setConfirmBulkDeleteOpen(false);
      setSelectedIds([]);
      if (selectedReview && deletedIds.includes(selectedReview.id)) {
        setSelectedReview(null);
      }
      if (deletedIds.length > 0) {
        toast.success(
          tr(
            locale,
            `${deletedIds.length} rəy silindi`,
            `${deletedIds.length} review(s) deleted`,
            `Удалено отзывов: ${deletedIds.length}`,
          ),
        );
      }
      if (failed > 0) {
        toast.error(
          tr(
            locale,
            `${failed} rəy silinə bilmədi`,
            `Failed to delete ${failed} review(s)`,
            `Не удалось удалить отзывов: ${failed}`,
          ),
        );
      }
      queryClient.invalidateQueries({ queryKey: ['admin-reviews', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview', tenantId] });
    },
    onError: (err) => {
      setConfirmBulkDeleteOpen(false);
      setSelectedIds([]);
      toast.error(extractProblemMessage(err));
    },
  });

  const isBulkPending = bulkApprovalMutation.isPending || bulkDeleteMutation.isPending;

  const allReviews = reviewsQuery.data ?? [];

  const filteredReviews = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allReviews.filter((review) => {
      if (filter === 'pending' && review.isApproved) return false;
      if (filter === 'approved' && !review.isApproved) return false;
      if (
        q &&
        !review.productTitle.toLowerCase().includes(q) &&
        !review.authorName.toLowerCase().includes(q) &&
        !review.title.toLowerCase().includes(q) &&
        !review.comment.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allReviews, filter, searchTerm]);

  const filterTabs: SegmentOption<ApprovalFilter>[] = [
    { label: `${copy.tabAll} (${allReviews.length})`, value: 'all' },
    {
      label: `${copy.tabPending} (${allReviews.filter((r) => !r.isApproved).length})`,
      value: 'pending',
    },
    {
      label: `${copy.tabApproved} (${allReviews.filter((r) => r.isApproved).length})`,
      value: 'approved',
    },
  ];

  const visibleReviewIds = useMemo(() => filteredReviews.map((review) => review.id), [filteredReviews]);
  const allVisibleSelected =
    visibleReviewIds.length > 0 && visibleReviewIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleReviewIds.includes(id)));
      return;
    }
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleReviewIds])));
  };

  const toggleReviewSelection = (reviewId: string) => {
    setSelectedIds((prev) =>
      prev.includes(reviewId) ? prev.filter((id) => id !== reviewId) : [...prev, reviewId],
    );
  };

  const columns: TableColumn<ProductReviewResponse>[] = [
    ...(canManageCatalog
      ? [
          {
            key: 'select',
            header: (
              <input
                type="checkbox"
                checked={allVisibleSelected}
                disabled={isBulkPending || visibleReviewIds.length === 0}
                onChange={toggleSelectAllVisible}
                aria-label={tr(
                  locale,
                  'Bütün görünən rəyləri seç',
                  'Select all visible reviews',
                  'Выбрать все видимые отзывы',
                )}
              />
            ),
            render: (review: ProductReviewResponse) => (
              <input
                type="checkbox"
                checked={selectedIds.includes(review.id)}
                disabled={isBulkPending}
                onClick={(e) => e.stopPropagation()}
                onChange={() => toggleReviewSelection(review.id)}
                aria-label={tr(
                  locale,
                  `${review.authorName} rəyini seç`,
                  `Select review by ${review.authorName}`,
                  `Выбрать отзыв от ${review.authorName}`,
                )}
              />
            ),
          } satisfies TableColumn<ProductReviewResponse>,
        ]
      : []),
    {
      key: 'product',
      header: copy.colProduct,
      render: (review) => (
        <span
          style={{
            display: 'block',
            maxWidth: 180,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontWeight: 650,
            color: 'var(--text)',
          }}
        >
          {review.productTitle}
        </span>
      ),
    },
    {
      key: 'author',
      header: copy.colAuthor,
      render: (review) => <span style={{ color: 'var(--text)' }}>{review.authorName}</span>,
    },
    {
      key: 'rating',
      header: copy.colRating,
      render: (review) => (
        <span
          className="tabular"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 600,
            color: 'var(--text)',
          }}
        >
          <Star
            size={16}
            style={{ color: 'var(--amber-700)', fill: 'var(--amber-700)' }}
          />
          {review.rating}/5
        </span>
      ),
    },
    {
      key: 'review',
      header: copy.colReview,
      render: (review) => (
        <div style={{ maxWidth: 260, minWidth: 0 }}>
          <p
            style={{
              fontWeight: 600,
              color: 'var(--text)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {review.title}
          </p>
          <p
            style={{
              fontSize: 'var(--fs-13)',
              color: 'var(--text-2)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {review.comment}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: copy.colStatus,
      render: (review) => (
        <StatusBadge
          kind="boolean"
          value={review.isApproved}
          label={review.isApproved ? copy.approvedStatus : copy.pendingStatus}
        />
      ),
    },
    {
      key: 'created',
      header: copy.colCreated,
      render: (review) => (
        <span
          className="tabular"
          style={{
            fontSize: 'var(--fs-12)',
            color: 'var(--text-2)',
            whiteSpace: 'nowrap',
          }}
        >
          {formatDateTime(review.createdAtUtc)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: copy.colActions,
      align: 'right',
      render: (review) => (
        <div
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            size="sm"
            variant={review.isApproved ? 'secondary' : 'soft'}
            disabled={!canManageCatalog || approvalMutation.isPending}
            onClick={() =>
              approvalMutation.mutate({
                reviewId: review.id,
                isApproved: !review.isApproved,
              })
            }
            title={review.isApproved ? copy.unapprove : copy.approve}
            leadingIcon={
              review.isApproved ? <XCircle size={16} /> : <CheckCircle2 size={16} />
            }
          >
            {review.isApproved ? copy.unapprove : copy.approve}
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={!canManageCatalog || deleteMutation.isPending}
            onClick={() => setDeleteTarget(review)}
            aria-label={copy.deleteLabel}
            leadingIcon={<Trash2 size={16} />}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-head__title">{copy.title}</h1>
          <p className="page-head__desc">{copy.subtitle}</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-bar__search">
          <TextInput
            type="search"
            leading={<Search size={16} />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
          />
        </div>
        <Segmented
          value={filter}
          onChange={setFilter}
          label={copy.colStatus}
          options={filterTabs}
        />
      </div>

      {canManageCatalog && selectedIds.length > 0 ? (
        <Panel>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <Badge tone="info">
              {tr(
                locale,
                `${selectedIds.length} rəy seçilib`,
                `${selectedIds.length} selected`,
                `Выбрано: ${selectedIds.length}`,
              )}
            </Badge>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Button
                variant="soft"
                size="sm"
                leadingIcon={<CheckCircle2 size={15} />}
                disabled={isBulkPending}
                onClick={() =>
                  bulkApprovalMutation.mutate({ reviewIds: selectedIds, isApproved: true })
                }
              >
                {tr(locale, 'Hamısını təsdiqlə', 'Bulk Approve', 'Одобрить выбранные')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<XCircle size={15} />}
                disabled={isBulkPending}
                onClick={() =>
                  bulkApprovalMutation.mutate({ reviewIds: selectedIds, isApproved: false })
                }
              >
                {tr(locale, 'Hamısını gizlət', 'Bulk Hide', 'Скрыть выбранные')}
              </Button>
              <Button
                variant="danger"
                size="sm"
                leadingIcon={<Trash2 size={15} />}
                disabled={isBulkPending}
                onClick={() => setConfirmBulkDeleteOpen(true)}
              >
                {tr(locale, 'Hamısını sil', 'Bulk Delete', 'Удалить выбранные')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isBulkPending}
                onClick={() => setSelectedIds([])}
              >
                {tr(locale, 'Təmizlə', 'Clear', 'Очистить')}
              </Button>
            </div>
          </div>
        </Panel>
      ) : null}

      {reviewsQuery.isLoading ? (
        <Panel flush>
          <div className="skeleton-stack" aria-busy="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} height={42} />
            ))}
          </div>
        </Panel>
      ) : reviewsQuery.isError ? (
        <ErrorState
          title={tr(
            locale,
            'Rəyləri yükləmək mümkün olmadı',
            'Failed to load reviews',
            'Не удалось загрузить отзывы',
          )}
          description={tr(
            locale,
            'Məhsul rəylərini almaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.',
            'Could not fetch product reviews. Please try again.',
            'Не удалось получить отзывы о товарах. Пожалуйста, попробуйте ещё раз.',
          )}
          retryLabel={tr(locale, 'Yenidən yoxla', 'Retry', 'Повторить')}
          onRetry={() => void reviewsQuery.refetch()}
        />
      ) : (
        <Panel flush>
          <Table
            columns={columns}
            data={filteredReviews}
            rowKey={(review) => review.id}
            onRowClick={(review) => setSelectedReview(review)}
            emptyTitle={copy.emptyTitle}
            emptyDescription={copy.emptyDesc}
            emptyActions={
              filter !== 'all' || searchTerm.trim() ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFilter('all');
                    setSearchTerm('');
                  }}
                >
                  {tr(locale, 'Filtrləri sıfırla', 'Reset filters', 'Сбросить фильтры')}
                </Button>
              ) : undefined
            }
          />
        </Panel>
      )}

      <Modal
        open={Boolean(selectedReview)}
        onClose={() => setSelectedReview(null)}
        title={selectedReview?.title ?? ''}
        description={
          selectedReview
            ? `${selectedReview.productTitle} · ${selectedReview.authorName}`
            : copy.modalSubtitle
        }
        size="md"
        footer={
          selectedReview ? (
            <>
              <span
                className="tabular"
                style={{ fontSize: 'var(--fs-12)', color: 'var(--text-2)' }}
              >
                {formatDateTime(selectedReview.createdAtUtc)}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={!canManageCatalog || deleteMutation.isPending}
                  onClick={() => setDeleteTarget(selectedReview)}
                >
                  {copy.deleteLabel}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!canManageCatalog || approvalMutation.isPending}
                  onClick={() =>
                    approvalMutation.mutate({
                      reviewId: selectedReview.id,
                      isApproved: !selectedReview.isApproved,
                    })
                  }
                >
                  {selectedReview.isApproved ? copy.unapprove : copy.approve}
                </Button>
              </div>
            </>
          ) : undefined
        }
      >
        {selectedReview ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    size={16}
                    style={
                      value <= selectedReview.rating
                        ? { color: 'var(--amber-700)', fill: 'var(--amber-700)' }
                        : { color: 'var(--border-strong)' }
                    }
                  />
                ))}
                <span
                  className="tabular"
                  style={{
                    marginLeft: 6,
                    fontSize: 'var(--fs-13)',
                    color: 'var(--text-2)',
                  }}
                >
                  {selectedReview.rating}/5
                </span>
              </div>
              <StatusBadge
                kind="boolean"
                value={selectedReview.isApproved}
                label={selectedReview.isApproved ? copy.approvedStatus : copy.pendingStatus}
              />
            </div>

            <Panel>
              <PanelSection>
                <p
                  style={{
                    fontSize: 'var(--fs-14)',
                    color: 'var(--text)',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {selectedReview.comment}
                </p>
              </PanelSection>
            </Panel>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget && canManageCatalog) {
            deleteMutation.mutate(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        tone="danger"
        loading={deleteMutation.isPending}
        title={copy.deleteLabel}
        description={tr(
          locale,
          'Bu rəyi tamamilə silmək istədiyinizə əminsiniz?',
          'Are you sure you want to permanently delete this review?',
          'Вы уверены, что хотите навсегда удалить этот отзыв?',
        )}
        confirmLabel={copy.deleteLabel}
      />
      <ConfirmDialog
        open={confirmBulkDeleteOpen}
        onClose={() => setConfirmBulkDeleteOpen(false)}
        onConfirm={() => {
          if (selectedIds.length > 0 && canManageCatalog) {
            bulkDeleteMutation.mutate(selectedIds);
          }
        }}
        tone="danger"
        loading={bulkDeleteMutation.isPending}
        title={tr(
          locale,
          'Seçilmiş rəylər silinsin?',
          'Delete selected reviews?',
          'Удалить выбранные отзывы?',
        )}
        description={tr(
          locale,
          `${selectedIds.length} rəy tamamilə silinəcək. Davam etmək istədiyinizə əminsiniz?`,
          `${selectedIds.length} selected review(s) will be permanently deleted. Are you sure?`,
          `${selectedIds.length} выбранных отзывов будут навсегда удалены. Вы уверены?`,
        )}
        confirmLabel={copy.deleteLabel}
      />
    </div>
  );
}
