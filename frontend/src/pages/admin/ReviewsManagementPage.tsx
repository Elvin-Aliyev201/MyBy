import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Search, Star, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { reviewsApi } from '@/api/reviewsApi';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Panel, PanelSection } from '@/components/ui/Panel';
import { Segmented, type SegmentOption } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatDateTime } from '@/lib/format';
import type { ProductReviewResponse } from '@/types/api';

type ApprovalFilter = 'all' | 'pending' | 'approved';

export function ReviewsManagementPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const queryClient = useQueryClient();
  const { locale } = useTranslation();
  const isAz = locale === 'az';

  const [filter, setFilter] = useState<ApprovalFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReview, setSelectedReview] = useState<ProductReviewResponse | null>(null);

  const copy = {
    title: isAz ? 'Müştəri rəyləri' : 'Product Reviews',
    subtitle: isAz
      ? 'Məhsul rəylərini nəzərdən keçirin, təsdiqləyin və ya silin'
      : 'Moderate customer product reviews, approve visibility, or remove entries',
    searchPlaceholder: isAz
      ? 'Məhsul, müəllif və ya rəy mətni üzrə axtar...'
      : 'Search by product, author, or comment...',
    tabAll: isAz ? 'Hamısı' : 'All',
    tabPending: isAz ? 'Gözləyən' : 'Pending',
    tabApproved: isAz ? 'Təsdiqlənmiş' : 'Approved',
    emptyTitle: isAz ? 'Rəy tapılmadı' : 'No reviews found',
    emptyDesc: isAz
      ? 'Bu filtr üzrə hələ heç bir müştəri rəyi mövcud deyil.'
      : 'There are no customer reviews matching the selected filter yet.',
    colProduct: isAz ? 'Məhsul' : 'Product',
    colAuthor: isAz ? 'Müəllif' : 'Author',
    colRating: isAz ? 'Reytinq' : 'Rating',
    colReview: isAz ? 'Rəy' : 'Review',
    colStatus: isAz ? 'Status' : 'Status',
    colCreated: isAz ? 'Tarix' : 'Created',
    colActions: isAz ? 'Əməliyyatlar' : 'Actions',
    approvedStatus: isAz ? 'Təsdiqlənib' : 'Approved',
    pendingStatus: isAz ? 'Gözləmədə' : 'Pending',
    approve: isAz ? 'Təsdiqlə' : 'Approve',
    unapprove: isAz ? 'Gizlət' : 'Unapprove',
    deleteLabel: isAz ? 'Sil' : 'Delete',
    approvedToast: isAz ? 'Rəy təsdiqləndi' : 'Review approved',
    unapprovedToast: isAz ? 'Rəy gizlədildi' : 'Review unapproved',
    deletedToast: isAz ? 'Rəy silindi' : 'Review deleted',
    modalSubtitle: isAz ? 'Rəy təfərrüatları və moderasiya' : 'Review details and moderation',
  };

  const reviewsQuery = useQuery({
    queryKey: ['admin-reviews', tenantId],
    queryFn: () => reviewsApi.getAdminReviews(tenantId!),
    enabled: Boolean(tenantId),
  });

  const approvalMutation = useMutation({
    mutationFn: ({ reviewId, isApproved }: { reviewId: string; isApproved: boolean }) =>
      reviewsApi.setReviewApproval(tenantId!, reviewId, isApproved),
    onSuccess: (updated) => {
      toast.success(updated.isApproved ? copy.approvedToast : copy.unapprovedToast);
      if (selectedReview?.id === updated.id) {
        setSelectedReview(updated);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-reviews', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (reviewId: string) => reviewsApi.deleteReview(tenantId!, reviewId),
    onSuccess: (_, reviewId) => {
      toast.success(copy.deletedToast);
      if (selectedReview?.id === reviewId) {
        setSelectedReview(null);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-reviews', tenantId] });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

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

  const columns: TableColumn<ProductReviewResponse>[] = [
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
            disabled={approvalMutation.isPending}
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
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(review.id)}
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
          title={isAz ? undefined : 'Failed to load reviews'}
          description={isAz ? undefined : 'Could not fetch product reviews. Please try again.'}
          retryLabel={isAz ? undefined : 'Retry'}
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
                  {isAz ? 'Filtrləri sıfırla' : 'Reset filters'}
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
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(selectedReview.id)}
                >
                  {copy.deleteLabel}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={approvalMutation.isPending}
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
    </div>
  );
}
