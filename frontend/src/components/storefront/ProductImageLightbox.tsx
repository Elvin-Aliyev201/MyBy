import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { resolveMediaUrl } from '@/lib/format';

export interface ProductImageLightboxProps {
  open: boolean;
  images: string[];
  initialIndex: number;
  alt: string;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}

export function ProductImageLightbox({
  open,
  images,
  initialIndex,
  alt,
  onClose,
  onIndexChange,
}: ProductImageLightboxProps) {
  const { locale } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');

  const count = images.length;

  useEffect(() => {
    if (!open) return;
    const clamped = count > 0 ? Math.max(0, Math.min(initialIndex, count - 1)) : 0;
    setCurrentIndex(clamped);
    setIsZoomed(false);
    setZoomOrigin('50% 50%');
  }, [open, initialIndex, count]);

  const goTo = useCallback(
    (nextIndex: number) => {
      if (count === 0) return;
      const wrapped = ((nextIndex % count) + count) % count;
      setCurrentIndex(wrapped);
      setIsZoomed(false);
      setZoomOrigin('50% 50%');
      onIndexChange?.(wrapped);
    },
    [count, onIndexChange],
  );

  const goPrev = useCallback(() => goTo(currentIndex - 1), [goTo, currentIndex]);
  const goNext = useCallback(() => goTo(currentIndex + 1), [goTo, currentIndex]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft' && count > 1) {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight' && count > 1) {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, count, onClose, goPrev, goNext]);

  if (!open || count === 0) return null;

  const activeUrl = images[currentIndex] ?? images[0];

  function handleToggleZoom(event?: MouseEvent<HTMLElement>) {
    if (!isZoomed && event) {
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
      }
    } else {
      setZoomOrigin('50% 50%');
    }
    setIsZoomed((prev) => !prev);
  }

  function handleImageMouseMove(event: MouseEvent<HTMLImageElement>) {
    if (!isZoomed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  const content = (
    <div
      className="sf-lightbox z-[120]"
      role="dialog"
      aria-modal="true"
      aria-label={tr(
        locale,
        `${alt} — şəkil qalereyası`,
        `${alt} — image lightbox`,
        `${alt} — просмотр изображений`,
      )}
    >
      <div className="sf-lightbox__topbar">
        <span
          className="sf-lightbox__counter tabular-nums"
          aria-live="polite"
        >
          {currentIndex + 1} / {count}
        </span>

        <div className="sf-lightbox__controls">
          <button
            type="button"
            className="sf-lightbox__btn"
            onClick={() => handleToggleZoom()}
            aria-pressed={isZoomed}
            aria-label={
              isZoomed
                ? tr(locale, 'Kiçilt (1x)', 'Zoom out (1x)', 'Уменьшить (1x)')
                : tr(locale, 'Böyüt (2x)', 'Zoom in (2x)', 'Увеличить (2x)')
            }
            title={isZoomed ? '1x' : '2x'}
          >
            {isZoomed ? (
              <ZoomOut className="w-5 h-5" aria-hidden />
            ) : (
              <ZoomIn className="w-5 h-5" aria-hidden />
            )}
            <span className="sf-lightbox__zoom-label tabular-nums">
              {isZoomed ? '2x' : '1x'}
            </span>
          </button>

          <button
            type="button"
            className="sf-lightbox__btn sf-lightbox__btn--close"
            onClick={onClose}
            aria-label={tr(locale, 'Bağla', 'Close lightbox', 'Закрыть')}
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
      </div>

      <div
        className="sf-lightbox__stage"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
      >
        {count > 1 ? (
          <button
            type="button"
            className="sf-lightbox__nav sf-lightbox__nav--prev"
            onClick={goPrev}
            aria-label={tr(locale, 'Əvvəlki şəkil', 'Previous image', 'Предыдущее изображение')}
          >
            <ChevronLeft className="w-6 h-6" aria-hidden />
          </button>
        ) : null}

        <div
          className={`sf-lightbox__viewport${isZoomed ? ' is-zoomed' : ''}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <img
            src={resolveMediaUrl(activeUrl)}
            alt={count > 1 ? `${alt} (${currentIndex + 1}/${count})` : alt}
            className={`sf-lightbox__img${isZoomed ? ' is-zoomed' : ''}`}
            style={{ transformOrigin: zoomOrigin }}
            onClick={handleToggleZoom}
            onMouseMove={handleImageMouseMove}
            draggable={false}
          />
        </div>

        {count > 1 ? (
          <button
            type="button"
            className="sf-lightbox__nav sf-lightbox__nav--next"
            onClick={goNext}
            aria-label={tr(locale, 'Növbəti şəkil', 'Next image', 'Следующее изображение')}
          >
            <ChevronRight className="w-6 h-6" aria-hidden />
          </button>
        ) : null}
      </div>

      {count > 1 ? (
        <div
          className="sf-lightbox__thumbs"
          role="tablist"
          aria-label={tr(locale, 'Şəkil eskizləri', 'Image thumbnails', 'Миниатюры изображений')}
        >
          {images.map((url, idx) => {
            const isActive = idx === currentIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={tr(
                  locale,
                  `Şəkil ${idx + 1}`,
                  `View image ${idx + 1}`,
                  `Изображение ${idx + 1}`,
                )}
                onClick={() => goTo(idx)}
                className={`sf-lightbox__thumb${isActive ? ' is-active' : ''}`}
              >
                <img
                  src={resolveMediaUrl(url)}
                  alt=""
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
