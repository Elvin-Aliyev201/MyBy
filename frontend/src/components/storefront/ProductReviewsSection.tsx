import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Star } from 'lucide-react';
import { toast } from 'sonner';
import { reviewsApi } from '@/api/reviewsApi';
import { tr, useTranslation } from '@/i18n/useTranslation';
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
          className={iconClass}
          style={
            value <= rounded
              ? {
                  color: 'var(--color-status-draft)',
                  fill: 'var(--color-status-draft)',
                }
              : { color: 'var(--sf-border, var(--border-strong))' }
          }
        />
      ))}
    </div>
  );
}

export function ProductReviewsSection({ slug, productSlug }: ProductReviewsSectionProps) {
  const queryClient = useQueryClient();
  const { locale } = useTranslation();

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
    heading: tr(locale, 'Müştəri rəyləri', 'Customer Reviews', 'Отзывы покупателей'),
    reviewCountSingular: tr(locale, 'rəy', 'review', 'отзыв'),
    reviewCountPlural: tr(locale, 'rəy', 'reviews', 'отзывов'),
    averageLabel: tr(locale, 'Orta reytinq', 'Average rating', 'Средняя оценка'),
    writeReview: tr(locale, 'Rəy yazın', 'Write a review', 'Написать отзыв'),
    authorLabel: tr(locale, 'Adınız', 'Your name', 'Ваше имя'),
    authorPlaceholder: tr(locale, 'Məsələn: Aysel M.', 'e.g. Alex M.', 'Напр.: Анна М.'),
    ratingLabel: tr(locale, 'Qiymətləndirmə', 'Rating', 'Оценка'),
    titleLabel: tr(locale, 'Başlıq', 'Title', 'Заголовок'),
    titlePlaceholder: tr(
      locale,
      'Qısa təəssüratınız',
      'Summary of your experience',
      'Краткое впечатление',
    ),
    commentLabel: tr(locale, 'Şərh', 'Review', 'Отзыв'),
    commentPlaceholder: tr(
      locale,
      'Məhsul haqqında fikirlərinizi paylaşın...',
      'Share what you liked or disliked...',
      'Поделитесь впечатлениями о товаре...',
    ),
    submit: tr(locale, 'Rəyi göndər', 'Submit review', 'Отправить отзыв'),
    submitting: tr(locale, 'Göndərilir...', 'Submitting...', 'Отправка...'),
    submitSuccess: tr(
      locale,
      'Rəyiniz göndərildi və təsdiq gözləyir.',
      'Your review was submitted and is awaiting moderation.',
      'Ваш отзыв отправлен и ожидает модерации.',
    ),
    validationRequired: tr(
      locale,
      'Zəhmət olmasa ad, başlıq və şərh sahələrini doldurun.',
      'Please fill in your name, title, and review comment.',
      'Пожалуйста, заполните имя, заголовок и текст отзыва.',
    ),
    emptyTitle: tr(locale, 'Hələ rəy yoxdur', 'No reviews yet', 'Отзывов пока нет'),
    emptyDesc: tr(
      locale,
      'Bu məhsul haqqında ilk rəyi siz yazın.',
      'Be the first to share your thoughts about this product.',
      'Станьте первым, кто оставит отзыв об этом товаре.',
    ),
    loading: tr(locale, 'Rəylər yüklənir...', 'Loading reviews...', 'Загрузка отзывов...'),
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
    <section
      className="flex flex-col gap-6 pt-8 border-t"
      style={{ borderColor: 'var(--sf-border, var(--border))' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2
            className="text-[22px] font-bold tracking-[-0.02em]"
            style={{
              fontFamily: 'var(--sf-font-heading, var(--font-ui))',
              color: 'var(--sf-text, var(--text))',
            }}
          >
            {copy.heading}
          </h2>
          <div className="flex items-center gap-3">
            <StarRow rating={averageRating} size="md" />
            <span
              className="font-mono text-[14px] font-semibold tabular-nums"
              style={{ color: 'var(--sf-text, var(--text))' }}
            >
              {averageRating.toFixed(1)}
            </span>
            <span
              className="text-[13px]"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              ({totalCount}{' '}
              {totalCount === 1 ? copy.reviewCountSingular : copy.reviewCountPlural})
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 sf-card border p-6 flex flex-col gap-4"
          style={{ borderColor: 'var(--sf-border, var(--border))' }}
        >
          <h3
            className="text-[16px] font-semibold"
            style={{
              fontFamily: 'var(--sf-font-heading, var(--font-ui))',
              color: 'var(--sf-text, var(--text))',
            }}
          >
            {copy.writeReview}
          </h3>

          <div className="flex flex-col gap-1.5">
            <span
              className="text-[12px] font-medium"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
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
                  className="p-1 rounded hover:opacity-80 transition-opacity"
                >
                  <Star
                    className="w-5 h-5 transition-colors"
                    style={
                      value <= displayedRating
                        ? {
                            color: 'var(--color-status-draft)',
                            fill: 'var(--color-status-draft)',
                          }
                        : { color: 'var(--sf-border, var(--border-strong))' }
                    }
                  />
                </button>
              ))}
              <span
                className="ml-2 font-mono text-[12px] tabular-nums"
                style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
              >
                {rating}/5
              </span>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span
              className="text-[12px] font-medium"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              {copy.authorLabel}
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={copy.authorPlaceholder}
              className="px-3 py-2 border text-[13px]"
              style={{
                borderRadius: 'var(--sf-radius-control, var(--r-control))',
                borderColor: 'var(--sf-border, var(--border))',
                background: 'var(--sf-surface, var(--surface))',
                color: 'var(--sf-text, var(--text))',
              }}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span
              className="text-[12px] font-medium"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              {copy.titleLabel}
            </span>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={copy.titlePlaceholder}
              className="px-3 py-2 border text-[13px]"
              style={{
                borderRadius: 'var(--sf-radius-control, var(--r-control))',
                borderColor: 'var(--sf-border, var(--border))',
                background: 'var(--sf-surface, var(--surface))',
                color: 'var(--sf-text, var(--text))',
              }}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span
              className="text-[12px] font-medium"
              style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
            >
              {copy.commentLabel}
            </span>
            <textarea
              required
              rows={4}
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={copy.commentPlaceholder}
              className="px-3 py-2 border text-[13px] resize-y"
              style={{
                borderRadius: 'var(--sf-radius-control, var(--r-control))',
                borderColor: 'var(--sf-border, var(--border))',
                background: 'var(--sf-surface, var(--surface))',
                color: 'var(--sf-text, var(--text))',
              }}
            />
          </label>

          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="sf-btn sf-btn--primary sf-btn--block"
          >
            {submitMutation.isPending ? copy.submitting : copy.submit}
          </button>
        </form>

        <div className="lg:col-span-7 flex flex-col gap-3">
          {reviewsQuery.isLoading ? (
            <div
              className="sf-card border p-8 text-center text-[13px]"
              style={{
                borderColor: 'var(--sf-border, var(--border))',
                color: 'var(--sf-text-muted, var(--text-2))',
              }}
            >
              {copy.loading}
            </div>
          ) : reviews.length === 0 ? (
            <div className="sf-empty bg-[var(--sf-surface,var(--surface))]">
              <MessageSquare aria-hidden="true" />
              <h3>{copy.emptyTitle}</h3>
              <p className="max-w-sm text-[13px]">{copy.emptyDesc}</p>
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="sf-card border p-5 flex flex-col gap-2.5"
                style={{ borderColor: 'var(--sf-border, var(--border))' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <StarRow rating={review.rating} />
                    <span
                      className="text-[13px] font-semibold"
                      style={{ color: 'var(--sf-text, var(--text))' }}
                    >
                      {review.authorName}
                    </span>
                  </div>
                  <span
                    className="font-mono text-[11px] tabular-nums"
                    style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                  >
                    {formatDateTime(review.createdAtUtc)}
                  </span>
                </div>

                <h4
                  className="text-[14px] font-semibold"
                  style={{ color: 'var(--sf-text, var(--text))' }}
                >
                  {review.title}
                </h4>

                <p
                  className="text-[13px] leading-relaxed whitespace-pre-line"
                  style={{ color: 'var(--sf-text-muted, var(--text-2))' }}
                >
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
