import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { useLiveTourStore } from '@/stores/liveTourStore';
import { tr, useTranslation } from '@/i18n/useTranslation';

type StudioTargetSection = 'builder' | 'layout' | 'theme' | 'modules';

interface TourStepDef {
  id: string;
  section: StudioTargetSection;
  selector: string;
  fallbackSelector?: string;
  tag: { az: string; en: string; ru: string };
  title: { az: string; en: string; ru: string };
  body: { az: string; en: string; ru: string };
}

const STEP_DURATION_MS = 7000;

const TOUR_STEPS: readonly TourStepDef[] = [
  {
    id: 'studio-head',
    section: 'builder',
    selector: '.studio-head',
    tag: { az: 'Studio Başlığı', en: 'Studio Header', ru: 'Шапка студии' },
    title: {
      az: '1. İdarəetmə Başlığı və Yayımlama',
      en: '1. Studio Control Bar',
      ru: '1. Панель управления студией',
    },
    body: {
      az: 'Burada mağazanızı seçir, versiya statusunu görür, "Qaralama Saxla" ilə yaddaşa alır və "Canlı Yayımla" ilə vitrinə çıxarırsınız. "Digər" menyusunda Nümunə Sxem, Yoxla və Xam JSON yerləşir.',
      en: 'Switch stores, check version status, save drafts, and publish live. Preset templates, validation, and raw JSON live inside the "More" menu.',
      ru: 'Здесь выбирается магазин, статус версии, сохранение черновика и публикация. Шаблоны, проверка и JSON находятся в меню «Ещё».',
    },
  },
  {
    id: 'zone-tabs',
    section: 'builder',
    selector: '.builder-zone-tabs',
    tag: { az: 'Semantik Builder (D&D)', en: 'Semantic Builder (D&D)', ru: 'Семантический Builder' },
    title: {
      az: '2. Saytın 6 Semantik Zonası',
      en: '2. Six Semantic Storefront Zones',
      ru: '2. Шесть семантических зон',
    },
    body: {
      az: 'Sayt 6 hissəyə bölünür: Header & Nav (yuxarı menyu), Ana Səhifə, PDP (məhsul səhifəsi), Yan Panel, Səbət Drawer və Footer. Hansı zonaya klikləsəniz, kanvas dərhal ora fokuslanır.',
      en: 'Your storefront is organized into Header & Nav, Home Page, PDP, Sidebar, Cart Drawer, and Footer. Click any tab to focus directly on that area.',
      ru: 'Сайт разделён на 6 зон: Шапка, Главная, Карточка товара (PDP), Боковая панель, Корзина и Подвал. Нажмите на вкладку для фокуса.',
    },
  },
  {
    id: 'target-palette',
    section: 'builder',
    selector: '.builder-left .panel:nth-of-type(2)',
    fallbackSelector: '.builder-palette',
    tag: { az: 'Semantik Builder (D&D)', en: 'Semantic Builder (D&D)', ru: 'Семантический Builder' },
    title: {
      az: '3. Hədəf Zona və "+ Blok Əlavə Et"',
      en: '3. Target Zone & Add Block Palette',
      ru: '3. Целевая зона и палитра блоков',
    },
    body: {
      az: 'Mavi xəbərdarlıq zolağı yeni kliklənən blokun dəqiq haraya düşəcəyini göstərir (Header-də Sol / Mərkəz / Sağ). Hər əlavəetmədə aşağıda 1 kliklə "Geri al" düyməsi çıxır.',
      en: 'The highlighted target banner tells you exactly where new blocks land (Left / Center / Right in Header). Every add action shows a 1-click Undo toast.',
      ru: 'Синяя плашка точно показывает, куда добавится блок (Слева / Центр / Справа в шапке). Для отмены есть кнопка «Отменить».',
    },
  },
  {
    id: 'layers-dnd',
    section: 'builder',
    selector: '.builder-layers',
    fallbackSelector: '.builder-left',
    tag: { az: 'Semantik Builder (D&D)', en: 'Semantic Builder (D&D)', ru: 'Семантический Builder' },
    title: {
      az: '4. Qat Ağacı — Sürüklə və Sırala',
      en: '4. Drag & Drop Layer Ordering',
      ru: '4. Дерево слоёв и перетаскивание',
    },
    body: {
      az: 'Sol tutacaqdan sürükləyərək blokların səhifədəki sırasını dəyişin. Göz ikonu bloku silmədən müvəqqəti gizlədir, kilidli əsas bloklar isə təsadüfən silinməkdən qorunur.',
      en: 'Drag handles reorder sections in real time. Toggle the eye icon to hide blocks non-destructively; required core blocks stay locked.',
      ru: 'Перетаскивайте блоки за ручку слева для смены порядка. Иконка глаза скрывает блок без удаления.',
    },
  },
  {
    id: 'live-canvas',
    section: 'builder',
    selector: '.builder-canvas-panel',
    tag: { az: 'Semantik Builder (D&D)', en: 'Semantic Builder (D&D)', ru: 'Семантический Builder' },
    title: {
      az: '5. Real Məhsullarla Canlı Kanvas',
      en: '5. Live Storefront Canvas & Mini-Toolbar',
      ru: '5. Живой холст с реальными товарами',
    },
    body: {
      az: 'Kanvas bazadakı real məhsul, kateqoriya və brendlərinizi göstərir. İstənilən bloka kliklədikdə üzərində sürətli panel (↑ ↓ gizlət, sil) açılır; Desktop, Planşet və Mobil ölçüləri yoxlaya bilərsiniz.',
      en: 'Displays your real catalog products, categories, and brands. Click any canvas block to use its floating mini-toolbar (↑ ↓ hide/delete) across viewports.',
      ru: 'Показывает ваши реальные товары, категории и бренды. Клик по блоку открывает мини-панель управления.',
    },
  },
  {
    id: 'block-inspector',
    section: 'builder',
    selector: '.builder-inspector',
    tag: { az: 'Semantik Builder (D&D)', en: 'Semantic Builder (D&D)', ru: 'Семантический Builder' },
    title: {
      az: '6. Kontekstual Blok Xüsusiyyətləri',
      en: '6. Smart Context-Aware Inspector',
      ru: '6. Умный инспектор свойств',
    },
    body: {
      az: 'Sağ paneldə YALNIZ seçilən blokun real işləyən sahələri görünür (Hero Slaydda slaydlar + birbaşa şəkil yükləmə, Filtr Qrupunda və Menyuda isə daxili +Filtr / +Link redaktoru).',
      en: 'Shows ONLY the properties used on the live storefront (slides & direct image upload for sliders, or inline Filter/Menu editors right inside Inspector).',
      ru: 'Отображает только рабочие поля выбранного блока: слайды, загрузку картинок, а также встроенный редактор фильтров и меню.',
    },
  },
  {
    id: 'layout-slots',
    section: 'layout',
    selector: '.studio-preview',
    tag: { az: 'Layout & Widget-lər', en: 'Layout & Widgets', ru: 'Макет и виджеты' },
    title: {
      az: '7. Layout & Widget-lər (Funksional 6 Slot)',
      en: '7. Functional Slot Configuration (6 Slots)',
      ru: '7. Настройка 6 функциональных слотов',
    },
    body: {
      az: 'Builder səhifə strukturunu qurursa, bu bölmə 6 slotdakı kataloq funksionallıqlarını (Qiymət/RAM filtrləri, axtarış, menyu səhifələri, slot bannerləri) idarə edir. Hər iki bölmə eyni qaralamanı yeniləyir.',
      en: 'While Builder arranges page layout, this view configures functional widgets (filters, search, custom pages, slot banners) across 6 slots on the same draft.',
      ru: 'Если Builder отвечает за структуру, здесь настраиваются фильтры, поиск, ссылки и баннеры в 6 слотах того же черновика.',
    },
  },
  {
    id: 'slot-map',
    section: 'layout',
    selector: '.studio-col--sticky',
    tag: { az: 'Layout & Widget-lər', en: 'Layout & Widgets', ru: 'Макет и виджеты' },
    title: {
      az: '8. İnteraktiv Vitrin Slot Xəritəsi',
      en: '8. Interactive Slot Placement Map',
      ru: '8. Интерактивная карта слотов',
    },
    body: {
      az: 'Sağdakı istənilən slotun üzərinə kursoru gətirdikdə bu xəritə həmin widget-in canlı vitrində tam olaraq hansı hissədə görünəcəyini dərhal işıqlandırır.',
      en: 'Hover any slot card on the right and this map instantly highlights the exact region where those widgets render on your storefront.',
      ru: 'При наведении на любой слот справа эта карта сразу подсвечивает его реальное место на витрине.',
    },
  },
  {
    id: 'theme-presets',
    section: 'theme',
    selector: '.preset-grid',
    fallbackSelector: '.studio-grid--theme',
    tag: { az: 'Tema & Dizayn', en: 'Theme & Design', ru: 'Тема и дизайн' },
    title: {
      az: '9. Tema, Rənglər və WCAG Kontrast',
      en: '9. Presets, Palette & WCAG Check',
      ru: '9. Шаблоны тем, палитра и WCAG',
    },
    body: {
      az: '1 kliklə hazır tema seçin və ya rəngləri, şriftləri, kart/düymə üslublarını dəyişin. Sistem hər rəng sahəsinin nəyə təsir etdiyini və oxunaqlıq kontrastını canlı yoxlayır.',
      en: 'Apply a curated preset in one click or customize palette, fonts, cards, and buttons with live accessibility contrast checks.',
      ru: 'Выберите готовую тему в 1 клик или настройте цвета, шрифты, карточки и кнопки с живой проверкой контраста.',
    },
  },
  {
    id: 'modules-grid',
    section: 'modules',
    selector: '.studio-grid--theme',
    tag: { az: 'Modullar', en: 'Modules', ru: 'Модули' },
    title: {
      az: '10. Aktiv Mağaza Modulları',
      en: '10. Modular Store Capabilities',
      ru: '10. Модули магазина',
    },
    body: {
      az: 'Filtrlər, Axtarış, Səbət, Kuponlar, Rəylər və Çatdırılma kimi modulları açıb-bağlayın. Yayımladıqdan sonra həm vitrin, həm də Mağaza Admin Paneli aktiv modullara uyğunlaşır.',
      en: 'Toggle Filters, Search, Cart, Coupons, Reviews, and Shipping. Publishing updates both your storefront features and the Store Admin sidebar.',
      ru: 'Включайте фильтры, поиск, корзину, купоны, отзывы и доставку. Это обновляет и витрину, и меню админ-панели.',
    },
  },
  {
    id: 'publish-live',
    section: 'builder',
    selector: '[data-help-key="publishLive"]',
    fallbackSelector: '.studio-head__actions',
    tag: { az: 'Yayımlama', en: 'Publish', ru: 'Публикация' },
    title: {
      az: '11. Yoxlama (VAL-*) və Canlı Yayımlama',
      en: '11. Validate & Publish Live',
      ru: '11. Проверка и публикация',
    },
    body: {
      az: 'Hər şey hazır olanda "Canlı Yayımla" düyməsini sıxın. Sistem əvvəl qaralamanı yaddaşa alır, VAL-* qaydalarını yoxlayır (xəta olarsa "Düzəlt →" ilə ora aparır) və mağazanızı canlı yayımlayır.',
      en: 'When ready, click "Publish Live". HPS saves your draft, validates rules (with direct "Fix →" jumps on errors), and makes your storefront live immediately.',
      ru: 'Когда всё готово, нажмите «Опубликовать». Система сохранит черновик, проверит правила и сразу откроет витрину покупателям.',
    },
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function LiveSiteTourOverlay() {
  const { active, stepIndex, autoPlay, tenantId, stopTour, setStepIndex, toggleAutoPlay } =
    useLiveTourStore();
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const { locale } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [stepProgress, setStepProgress] = useState(0);
  const lastScrolledStepRef = useRef<string | null>(null);

  const effectiveTenantId = tenantId || activeTenantId;
  const clampedIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, stepIndex));
  const step = TOUR_STEPS[clampedIdx]!;

  useEffect(() => {
    if (!active) return;
    if (!effectiveTenantId) {
      toast.info(
        tr(
          locale,
          'Canlı tur üçün əvvəlcə bir mağaza seçin və ya yaradın.',
          'Select or create a store first to launch the live tour.',
          'Сначала выберите или создайте магазин для запуска тура.',
        ),
      );
      stopTour();
      return;
    }

    const expectedPath = `/admin/stores/${effectiveTenantId}/studio`;
    const params = new URLSearchParams(location.search);
    const currentSection = params.get('section') ?? 'builder';
    if (location.pathname !== expectedPath || currentSection !== step.section) {
      navigate(`${expectedPath}?section=${step.section}`);
    }
  }, [active, effectiveTenantId, location.pathname, location.search, navigate, step.section, locale, stopTour]);

  useEffect(() => {
    if (!active) {
      setTargetRect(null);
      setStepProgress(0);
      lastScrolledStepRef.current = null;
      return;
    }

    setStepProgress(0);
    let cancelled = false;
    let retryTimer: number | null = null;
    let rafId: number | null = null;

    const measure = (scrollIfNew: boolean) => {
      if (cancelled) return false;
      const el =
        (document.querySelector(step.selector) as HTMLElement | null) ??
        (step.fallbackSelector
          ? (document.querySelector(step.fallbackSelector) as HTMLElement | null)
          : null);

      if (!el) return false;

      if (scrollIfNew && lastScrolledStepRef.current !== step.id) {
        lastScrolledStepRef.current = step.id;
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }

      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return false;

      const pad = 8;
      setTargetRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: r.width + pad * 2,
        height: r.height + pad * 2,
      });
      return true;
    };

    let attempts = 0;
    const poll = () => {
      if (cancelled) return;
      if (measure(true)) {
        retryTimer = window.setTimeout(() => measure(false), 320);
        return;
      }
      attempts += 1;
      if (attempts < 25) {
        retryTimer = window.setTimeout(poll, 100);
      } else {
        setTargetRect(null);
      }
    };

    poll();

    const onViewportChange = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => measure(false));
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [active, step.id, step.selector, step.fallbackSelector, step.section, location.pathname, location.search]);

  useEffect(() => {
    if (!active || !autoPlay) return;
    const tickMs = 50;
    const increment = (tickMs / STEP_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setStepProgress((prev) => {
        const next = prev + increment;
        if (next >= 100) {
          if (clampedIdx < TOUR_STEPS.length - 1) {
            setStepIndex(clampedIdx + 1);
            return 0;
          }
          toggleAutoPlay();
          return 100;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [active, autoPlay, clampedIdx, setStepIndex, toggleAutoPlay]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopTour();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (clampedIdx < TOUR_STEPS.length - 1) setStepIndex(clampedIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (clampedIdx > 0) setStepIndex(clampedIdx - 1);
      } else if (e.key === ' ') {
        const target = e.target as HTMLElement | null;
        if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        toggleAutoPlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, clampedIdx, setStepIndex, stopTour, toggleAutoPlay]);

  const cardStyle = useMemo(() => {
    if (typeof window === 'undefined') return {};
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw <= 640 || !targetRect) {
      return {
        left: vw <= 640 ? 12 : Math.max(16, vw - 416),
        bottom: 16,
      };
    }

    const cardW = 392;
    const cardH = 260;
    const gap = 16;

    let top: number | null = null;
    let left = Math.max(16, Math.min(vw - cardW - 16, targetRect.left));

    if (targetRect.top + targetRect.height + gap + cardH <= vh - 12) {
      top = targetRect.top + targetRect.height + gap;
    } else if (targetRect.top - gap - cardH >= 12) {
      top = targetRect.top - gap - cardH;
    } else if (targetRect.left + targetRect.width + gap + cardW <= vw - 16) {
      left = targetRect.left + targetRect.width + gap;
      top = Math.max(16, Math.min(vh - cardH - 16, targetRect.top));
    } else if (targetRect.left - gap - cardW >= 16) {
      left = targetRect.left - gap - cardW;
      top = Math.max(16, Math.min(vh - cardH - 16, targetRect.top));
    } else {
      left = Math.max(16, vw - cardW - 20);
      top = Math.max(16, vh - cardH - 20);
    }

    return { top, left };
  }, [targetRect]);

  if (!active || !effectiveTenantId) return null;

  const isLastStep = clampedIdx === TOUR_STEPS.length - 1;
  const isFinished = isLastStep && stepProgress >= 100 && !autoPlay;

  return (
    <div
      className="tour-overlay"
      role="dialog"
      aria-modal="false"
      aria-label={tr(locale, 'Canlı Sayt Turu', 'Live Site Tour', 'Живой тур по сайту')}
    >
      {targetRect ? (
        <div
          className="tour-spotlight"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
          }}
        >
          <span className="tour-pointer" aria-hidden>
            <span className="tour-pointer__ring" />
            <span className="tour-pointer__dot" />
          </span>
        </div>
      ) : (
        <div className="tour-backdrop" />
      )}

      <div className="tour-card" style={cardStyle}>
        <div className="tour-card__head">
          <div className="flex items-center gap-2 min-w-0">
            <span className="tour-card__tag">
              <Sparkles size={12} aria-hidden />
              <span>{step.tag[locale]}</span>
            </span>
            <span className="tour-card__counter tabular">
              {String(clampedIdx + 1).padStart(2, '0')} /{' '}
              {String(TOUR_STEPS.length).padStart(2, '0')}
            </span>
          </div>
          <button
            type="button"
            className="tour-card__close"
            onClick={stopTour}
            aria-label={tr(locale, 'Turu bağla', 'Close tour', 'Закрыть тур')}
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <h3 className="tour-card__title">{step.title[locale]}</h3>
        <p className="tour-card__body">{step.body[locale]}</p>

        <div className="tour-progress" aria-hidden>
          <div
            className="tour-progress__fill"
            style={{ width: `${Math.min(100, stepProgress)}%` }}
          />
        </div>

        <div className="tour-card__dots">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`tour-dot${idx === clampedIdx ? ' is-active' : idx < clampedIdx ? ' is-done' : ''}`}
              onClick={() => setStepIndex(idx)}
              aria-label={s.title[locale]}
              title={s.title[locale]}
            />
          ))}
        </div>

        <div className="tour-card__foot">
          <div className="flex items-center gap-1.5">
            {isFinished ? (
              <button
                type="button"
                className="tour-btn tour-btn--soft"
                onClick={() => {
                  setStepIndex(0);
                  setStepProgress(0);
                  if (!autoPlay) toggleAutoPlay();
                }}
              >
                <RotateCcw size={14} aria-hidden />
                <span>{tr(locale, 'Yenidən', 'Replay', 'Сначала')}</span>
              </button>
            ) : (
              <button
                type="button"
                className="tour-btn tour-btn--soft"
                onClick={toggleAutoPlay}
              >
                {autoPlay ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
                <span>
                  {autoPlay
                    ? tr(locale, 'Dayandır', 'Pause', 'Пауза')
                    : tr(locale, 'Davam et', 'Play', 'Старт')}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="tour-btn tour-btn--ghost"
              disabled={clampedIdx === 0}
              onClick={() => setStepIndex(clampedIdx - 1)}
            >
              <ArrowLeft size={14} aria-hidden />
              <span>{tr(locale, 'Geri', 'Prev', 'Назад')}</span>
            </button>
            {isLastStep ? (
              <button
                type="button"
                className="tour-btn tour-btn--primary"
                onClick={stopTour}
              >
                <span>{tr(locale, 'Turu Bitir', 'Finish', 'Готово')}</span>
              </button>
            ) : (
              <button
                type="button"
                className="tour-btn tour-btn--primary"
                onClick={() => setStepIndex(clampedIdx + 1)}
              >
                <span>{tr(locale, 'Növbəti', 'Next', 'Далее')}</span>
                <ArrowRight size={14} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
