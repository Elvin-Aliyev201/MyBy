import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Star } from 'lucide-react';
import { toast } from 'sonner';
import { reviewsApi } from '@/api/reviewsApi';
import { useTranslation } from '@/i18n/useTranslation';
import { extractProblemMessage, formatDateTime } from '@/lib/format';

interface ProductReviewsSectionProps {
  slug: string;
  productSlug: string;
}

function StarRow({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const iconClass = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const rounded = Math.round(rating);
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`${iconClass} ${
            value <= rounded
              ? 'fill-status-draft text-status-draft'
              : 'text-outline-strong'
          }`}
        />
      ))}
    </div>
  );
}

export function ProductReviewsSection({ slug, productSlug }: ProductReviewsSectionProps) {
  const queryClient = useQueryClient();
  const { locale } = useTranslation();
  const isAz = locale === 'az';

  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const reviewsQuery = useQuery({
    queryKey: ['storefront', 'reviews', slug, productSlug],
    queryFn: () => reviewsApi.getStorefrontReviews(slug, productSlug),
    enabled: Boolean(slug && productSlug),
  });

  const copy = {
    heading: isAz ? 'Müştəri rəyləri' : 'Customer Reviews',
    reviewCountSingular: isAz ? 'rəy' : 'review',
    reviewCountPlural: isAz ? 'rəy' : 'reviews',
    averageLabel: isAz ? 'Orta reytinq' : 'Average rating',
    writeReview: isAz ? 'Rəy yazın' : 'Write a review',
    authorLabel: isAz ? 'Adınız' : 'Your name',
    authorPlaceholder: isAz ? 'Məsələn: Aysel M.' : 'e.g. Alex M.',
    ratingLabel: isAz ? 'Qiymətləndirmə' : 'Rating',
    titleLabel: isAz ? 'Başlıq' : 'Title',
    titlePlaceholder: isAz ? 'Qısa təəssüratınız' : 'Summary of your experience',
    commentLabel: isAz ? 'Şərh' : 'Review',
    commentPlaceholder: isAz
      ? 'Məhsul haqqında fikirlərinizi paylaşın...'
      : 'Share what you liked or disliked...',
    submit: isAz ? 'Rəyi göndər' : 'Submit review',
    submitting: isAz ? 'Göndərilir...' : 'Submitting...',
    submitSuccess: isAz
      ? 'Rəyiniz göndərildi və təsdiq gözləyir.'
      : 'Your review was submitted and is awaiting moderation.',
    validationRequired: isAz
      ? 'Zəhmət olmasa ad, başlıq və şərh sahələrini doldurun.'
      : 'Please fill in your name, title, and review comment.',
    emptyTitle: isAz ? 'Hələ rəy yoxdur' : 'No reviews yet',
    emptyDesc: isAz
      ? 'Bu məhsul haqqında ilk rəyi siz yazın.'
      : 'Be the first to share your thoughts about this product.',
    loading: isAz ? 'Rəylər yüklənir...' : 'Loading reviews...',
  };

  const submitMutation = useMutation({
    mutationFn: () =>
      reviewsApi.submitStorefrontReview(slug, productSlug, {
        authorName: authorName.trim(),
        rating,
        title: title.trim(),
        comment: comment.trim(),
      }),
    onSuccess: () => {
      toast.success(copy.submitSuccess);
      setAuthorName('');
      setRating(5);
      setTitle('');
      setComment('');
      queryClient.invalidateQueries({
        queryKey: ['storefront', 'reviews', slug, productSlug],
      });
    },
    onError: (err) => toast.error(extractProblemMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!authorName.trim() || !title.trim() || !comment.trim()) {
      toast.error(copy.validationRequired);
      return;
    }
    submitMutation.mutate();
  }

  const summary = reviewsQuery.data;
  const reviews = summary?.reviews ?? [];
  const totalCount = summary?.totalCount ?? 0;
  const averageRating = summary?.averageRating ?? 0;
  const displayedRating = hoverRating ?? rating;

  return (
    <section className="flex flex-col gap-6 pt-8 border-t border-outline">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-[22px] font-bold tracking-[-0.02em] text-on-surface">
            {copy.heading}
          </h2>
          <div className="flex items-center gap-3">
            <StarRow rating={averageRating} size="md" />
            <span className="font-mono text-[14px] font-semibold text-on-surface tabular-nums">
              {averageRating.toFixed(1)}
            </span>
            <span className="font-body text-[13px] text-on-surface-variant">
              ({totalCount}{' '}
              {totalCount === 1 ? copy.reviewCountSingular : copy.reviewCountPlural})
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 glass-surface border border-outline rounded-xl p-6 flex flex-col gap-4"
        >
          <h3 className="font-title text-[16px] font-semibold text-on-surface">
            {copy.writeReview}
          </h3>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              {copy.ratingLabel}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  onMouseEnter={() => setHoverRating(value)}
                  onMouseLeave={() => setHoverRating(null)}
                  aria-label={`${value} / 5`}
                  className="p-1 rounded hover:bg-surface-container transition-colors"
                >
                  <Star
                    className={`w-5 h-5 transition-colors ${
                      value <= displayedRating
                        ? 'fill-status-draft text-status-draft'
                        : 'text-outline-strong'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 font-mono text-[12px] text-on-surface-variant tabular-nums">
                {rating}/5
              </span>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              {copy.authorLabel}
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={copy.authorPlaceholder}
              className="px-3 py-2 rounded-lg border border-outline bg-surface font-body text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              {copy.titleLabel}
            </span>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={copy.titlePlaceholder}
              className="px-3 py-2 rounded-lg border border-outline bg-surface font-body text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-medium text-on-surface-variant">
              {copy.commentLabel}
            </span>
            <textarea
              required
              rows={4}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={copy.commentPlaceholder}
              className="px-3 py-2 rounded-lg border border-outline bg-surface font-body text-[13px] text-on-surface focus:outline-none focus:border-primary resize-y"
            />
          </label>

          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="w-full py-2.5 px-4 rounded-lg glass-cta text-on-primary font-label text-[13px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {submitMutation.isPending ? copy.submitting : copy.submit}
          </button>
        </form>

        <div className="lg:col-span-7 flex flex-col gap-3">
          {reviewsQuery.isLoading ? (
            <div className="glass-surface border border-outline rounded-xl p-8 text-center font-body text-[13px] text-on-surface-variant">
              {copy.loading}
            </div>
          ) : reviews.length === 0 ? (
            <div className="glass-surface border border-dashed border-outline-strong rounded-xl p-10 flex flex-col items-center justify-center text-center gap-2">
              <MessageSquare className="w-7 h-7 text-on-surface-variant" />
              <p className="font-title text-[15px] font-semibold text-on-surface">
                {copy.emptyTitle}
              </p>
              <p className="font-body text-[13px] text-on-surface-variant max-w-sm">
                {copy.emptyDesc}
              </p>
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="glass-surface border border-outline rounded-xl p-5 flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <StarRow rating={review.rating} />
                    <span className="font-label text-[13px] font-semibold text-on-surface">
                      {review.authorName}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {formatDateTime(review.createdAtUtc)}
                  </span>
                </div>

                <h4 className="font-title text-[14px] font-semibold text-on-surface">
                  {review.title}
                </h4>

                <p className="font-body text-[13px] text-on-surface-variant leading-relaxed whitespace-pre-line">
                  {review.comment}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
