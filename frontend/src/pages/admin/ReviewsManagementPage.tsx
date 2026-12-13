import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageSquare, Star, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { reviewsApi } from '@/api/reviewsApi';
import { EmptyState, LoadingCardSkeleton, Modal, StatusPill } from '@/components/ui/Primitives';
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
  const [selectedReview, setSelectedReview] = useState<ProductReviewResponse | null>(null);

  const copy = {
    title: isAz ? 'Müştəri rəyləri' : 'Product Reviews',
    subtitle: isAz
      ? 'Məhsul rəylərini nəzərdən keçirin, təsdiqləyin və ya silin'
      : 'Moderate customer product reviews, approve visibility, or remove entries',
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
  const filteredReviews = allReviews.filter((review) => {
    if (filter === 'pending') return !review.isApproved;
    if (filter === 'approved') return review.isApproved;
    return true;
  });

  const filterTabs: { label: string; value: ApprovalFilter }[] = [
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

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[28px] font-bold tracking-[-0.025em] text-on-surface">
            {copy.title}
          </h1>
          <p className="font-body text-[14px] text-on-surface-variant">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`px-3 py-1.5 rounded-full font-label text-[12px] font-medium border transition-colors ${
                filter === tab.value
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface text-on-surface border-outline hover:border-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {reviewsQuery.isLoading ? (
        <LoadingCardSkeleton count={3} />
      ) : filteredReviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-5 h-5" />}
          title={copy.emptyTitle}
          description={copy.emptyDesc}
        />
      ) : (
        <div className="glass-surface border border-outline rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colProduct}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colAuthor}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colRating}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colReview}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colStatus}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant">
                  {copy.colCreated}
                </th>
                <th className="px-4 py-3 font-label text-[12px] font-medium text-on-surface-variant text-right">
                  {copy.colActions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filteredReviews.map((review) => (
                <tr
                  key={review.id}
                  onClick={() => setSelectedReview(review)}
                  className="hover:bg-surface-container-low cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-label text-[13px] font-medium text-on-surface max-w-[180px] truncate">
                    {review.productTitle}
                  </td>
                  <td className="px-4 py-3 font-body text-[13px] text-on-surface">
                    {review.authorName}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-[12px] font-medium text-on-surface tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-status-draft text-status-draft" />
                      {review.rating}/5
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-[260px]">
                    <p className="font-label text-[13px] font-medium text-on-surface truncate">
                      {review.title}
                    </p>
                    <p className="font-body text-[12px] text-on-surface-variant truncate">
                      {review.comment}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      tone={review.isApproved ? 'active' : 'draft'}
                      label={review.isApproved ? copy.approvedStatus : copy.pendingStatus}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant tabular-nums whitespace-nowrap">
                    {formatDateTime(review.createdAtUtc)}
                  </td>
                  <td
                    className="px-4 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={approvalMutation.isPending}
                        onClick={() =>
                          approvalMutation.mutate({
                            reviewId: review.id,
                            isApproved: !review.isApproved,
                          })
                        }
                        title={review.isApproved ? copy.unapprove : copy.approve}
                        className="px-2.5 py-1 rounded border border-outline bg-surface hover:bg-surface-container font-label text-[11px] font-medium text-on-surface transition-colors inline-flex items-center gap-1"
                      >
                        {review.isApproved ? (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-status-draft" />
                            {copy.unapprove}
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-status-active" />
                            {copy.approve}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(review.id)}
                        aria-label={copy.deleteLabel}
                        className="p-1.5 rounded border border-outline bg-surface text-on-surface-variant hover:text-status-error hover:border-status-error/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selectedReview)}
        onClose={() => setSelectedReview(null)}
        title={selectedReview?.title ?? ''}
        subtitle={
          selectedReview
            ? `${selectedReview.productTitle} · ${selectedReview.authorName}`
            : copy.modalSubtitle
        }
        maxWidthClass="max-w-lg"
      >
        {selectedReview ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    className={`w-4 h-4 ${
                      value <= selectedReview.rating
                        ? 'fill-status-draft text-status-draft'
                        : 'text-outline-strong'
                    }`}
                  />
                ))}
                <span className="ml-1.5 font-mono text-[12px] text-on-surface-variant tabular-nums">
                  {selectedReview.rating}/5
                </span>
              </div>
              <StatusPill
                tone={selectedReview.isApproved ? 'active' : 'draft'}
                label={selectedReview.isApproved ? copy.approvedStatus : copy.pendingStatus}
              />
            </div>

            <div className="p-4 rounded-lg bg-surface-container-low border border-outline">
              <p className="font-body text-[13px] text-on-surface leading-relaxed whitespace-pre-line">
                {selectedReview.comment}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-outline">
              <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                {formatDateTime(selectedReview.createdAtUtc)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(selectedReview.id)}
                  className="px-3 py-1.5 rounded-lg border border-outline bg-surface text-status-error hover:bg-rose-surface font-label text-[12px] font-medium transition-colors"
                >
                  {copy.deleteLabel}
                </button>
                <button
                  type="button"
                  disabled={approvalMutation.isPending}
                  onClick={() =>
                    approvalMutation.mutate({
                      reviewId: selectedReview.id,
                      isApproved: !selectedReview.isApproved,
                    })
                  }
                  className="px-4 py-1.5 rounded-lg bg-primary text-on-primary font-label text-[12px] font-medium hover:opacity-90 transition-opacity"
                >
                  {selectedReview.isApproved ? copy.unapprove : copy.approve}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
