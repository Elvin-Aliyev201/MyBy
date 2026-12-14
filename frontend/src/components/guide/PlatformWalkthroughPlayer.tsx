import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Eye,
  Layers,
  Link2,
  Palette,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { tr, useTranslation } from '@/i18n/useTranslation';
import type { Locale } from '@/i18n/types';

type SpeedOption = 0.75 | 1 | 1.5;
type SubStep = 0 | 1 | 2 | 3;

interface CursorWaypoint {
  left: number;
  top: number;
  label: string;
  clicking: boolean;
}

interface ChapterDefinition {
  id: string;
  num: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  url: string;
  steps: [string, string, string, string];
  tip: string;
  cursors: [CursorWaypoint, CursorWaypoint, CursorWaypoint, CursorWaypoint];
}

const CHAPTER_DURATION_MS = 8500;
const TICK_MS = 50;
const SPEED_OPTIONS: readonly SpeedOption[] = [0.75, 1, 1.5];

function getInitialPlaying(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getSubStep(progress: number): SubStep {
  if (progress < 25) return 0;
  if (progress < 50) return 1;
  if (progress < 75) return 2;
  return 3;
}

function getChapters(locale: Locale): ChapterDefinition[] {
  return [
    {
      id: 'wizard',
      num: '01',
      title: tr(
        locale,
        'Mağaza Yarat və Şablon Seç',
        'Create Store & Pick Preset',
        'Создайте магазин и выберите шаблон',
      ),
      shortTitle: tr(locale, 'Mağaza & Şablon', 'Store & Preset', 'Магазин и шаблон'),
      subtitle: tr(
        locale,
        'Ad daxil edin, sahə şablonunu seçin — modullar və atributlar avtomatik aktivləşsin.',
        'Enter your store name and pick a vertical preset — modules and attributes auto-activate.',
        'Введите название и выберите шаблон ниши — модули и атрибуты включатся автоматически.',
      ),
      url: 'studio.hps.az/stores/new',
      steps: [
        tr(
          locale,
          'Mağaza adını daxil edin: «Baku Tech Studio»',
          'Enter store name: "Baku Tech Studio"',
          'Введите название магазина: «Baku Tech Studio»',
        ),
        tr(
          locale,
          '«Elektronika» şablonunu seçin — uyğun struktur hazırdır',
          'Pick the "Electronics" preset — tailored structure ready',
          'Выберите шаблон «Электроника» — структура готова',
        ),
        tr(
          locale,
          'Modullar (Məhsullar, Filtrlər, Axtarış, Səbət) və atributlar (RAM, Yaddaş) aktivləşir',
          'Modules (Products, Filters, Search, Cart) & attributes (RAM, Storage) auto-enable',
          'Модули (Товары, Фильтры, Поиск, Корзина) и атрибуты (RAM, Память) включаются сами',
        ),
        tr(
          locale,
          'Studio açılır — vitrini qurmağa başlaya bilərsiniz',
          'Studio opens — ready to customize your storefront',
          'Открывается Studio — всё готово к настройке витрины',
        ),
      ],
      tip: tr(
        locale,
        'İstənilən şablonu sonradan Studio daxilində sıfırdan dəyişə bilərsiniz.',
        'Every preset remains 100% customizable later inside Studio.',
        'Любой шаблон можно полностью перенастроить позже в Studio.',
      ),
      cursors: [
        { left: 34, top: 24, label: tr(locale, 'Ad yazılır…', 'Typing name…', 'Ввод имени…'), clicking: false },
        { left: 24, top: 50, label: tr(locale, 'Elektronika', 'Electronics', 'Электроника'), clicking: true },
        { left: 62, top: 72, label: tr(locale, 'Modullar aktiv', 'Modules active', 'Модули активны'), clicking: false },
        { left: 78, top: 86, label: tr(locale, 'Studio-nu aç', 'Launch Studio', 'Открыть Studio'), clicking: true },
      ],
    },
    {
      id: 'zones',
      num: '02',
      title: tr(
        locale,
        'Semantik Builder (D&D) — 6 Zona Xəritəsi',
        'Semantic Builder (D&D) — 6-Zone Map',
        'Семантический Builder (D&D) — Карта 6 зон',
      ),
      shortTitle: tr(locale, '6 Zona Xəritəsi', '6-Zone Map', 'Карта 6 зон'),
      subtitle: tr(
        locale,
        'Vitrin 6 semantik zonaya bölünür. Hər blok öz təyinatlı zonasında səliqəli yerləşir.',
        'Your storefront is divided into 6 semantic zones so every block lands cleanly where it belongs.',
        'Витрина разделена на 6 семантических зон — каждый блок занимает своё логичное место.',
      ),
      url: 'studio.hps.az/baku-tech-studio/builder?view=zones',
      steps: [
        tr(
          locale,
          'Header & Nav: Logo, Axtarış, Menyu və Səbət düyməsi',
          'Header & Nav: Logo, Search bar, Menu links, and Cart button',
          'Header & Nav: Логотип, Поиск, Меню и кнопка корзины',
        ),
        tr(
          locale,
          'Ana Səhifə (Main) və Yan Panel (Sidebar): Hero Slayd, Kateqoriyalar, Seçilmiş Məhsullar, Kataloq, Filtrlər və Promo kart',
          'Main Home & Sidebar: Hero Slide, Categories, Featured Products, Catalog, Filters & Promo card',
          'Главная (Main) и Боковая панель: Hero, Категории, Избранные товары, Каталог, Фильтры и Промо',
        ),
        tr(
          locale,
          'Məhsul Səhifəsi (PDP): Qalereya, Variantlar və Xüsusiyyətlər cədvəli',
          'Product Page (PDP): Gallery, Variants, and Specs table',
          'Страница товара (PDP): Галерея, Варианты и Таблица характеристик',
        ),
        tr(
          locale,
          'Səbət Drawer və Footer: Pulsuz çatdırılma limiti barı, Əlaqə və müəllif hüququ sütunları',
          'Cart Drawer & Footer: Free-shipping progress bar, Contact & copyright columns',
          'Корзина Drawer и Footer: Порог бесплатной доставки, Контакты и копирайт',
        ),
      ],
      tip: tr(
        locale,
        '6 zona sayəsində masaüstü və mobil görünüş avtomatik balanslanır.',
        'The 6-zone map keeps desktop and mobile layouts balanced automatically.',
        'Благодаря 6 зонам десктоп и мобильная версия выстраиваются без поломок.',
      ),
      cursors: [
        { left: 48, top: 18, label: 'Header & Nav', clicking: false },
        { left: 60, top: 44, label: tr(locale, 'Main & Sidebar', 'Main & Sidebar', 'Main & Sidebar'), clicking: true },
        { left: 26, top: 68, label: tr(locale, 'Məhsul (PDP)', 'Product (PDP)', 'Товар (PDP)'), clicking: false },
        { left: 68, top: 76, label: tr(locale, 'Drawer & Footer', 'Drawer & Footer', 'Drawer & Footer'), clicking: true },
      ],
    },
    {
      id: 'dnd',
      num: '03',
      title: tr(
        locale,
        'Semantik Builder (D&D) — Blok Əlavə Et, Sürüklə, Redaktə Et',
        'Semantic Builder (D&D) — Add, Drag & Edit Blocks',
        'Семантический Builder (D&D) — Добавление и редактура',
      ),
      shortTitle: tr(locale, 'Blok & İnspector', 'Blocks & Inspector', 'Блоки и Инспектор'),
      subtitle: tr(
        locale,
        'Sol paneldən blok əlavə edin, üzən alətlərlə sıralayın, sağ İnspectorda yalnız lazım olan sahələri görün.',
        'Add blocks from the left palette, reorder via floating controls, and edit only contextual fields on the right.',
        'Добавляйте блоки слева, меняйте порядок на холсте и редактируйте только нужные поля справа.',
      ),
      url: 'studio.hps.az/baku-tech-studio/builder',
      steps: [
        tr(
          locale,
          '«Hədəf zona: Ana Səhifə» aktivdir və «+ Hero Slayd» blokuna kliklənir',
          '"Target zone: Home" is active and "+ Hero Slide" is clicked',
          'Выбрана зона «Главная», нажимаем «+ Hero Слайд»',
        ),
        tr(
          locale,
          'Mərkəz kətanında üzən alətlər (↑ ↓ 👁 🗑) sıranı dəyişir, ««Hero Slayd» → Ana Səhifə · Geri al» bildirişi çıxır',
          'Canvas reorders via floating toolbar (↑ ↓ 👁 🗑) with "Undo" toast',
          'На холсте работает панель (↑ ↓ 👁 🗑) и появляется уведомление отмены',
        ),
        tr(
          locale,
          'Sağ İnspectorda Hero Slayd üçün yalnız Slayd #1 / #2 tabları açılır — artıq qarışıqlıq yoxdur',
          'Right Inspector opens ONLY Slide #1 / #2 tabs for Hero Slide — zero clutter',
          'Справа в Инспекторе открываются только вкладки слайдов #1 / #2 — ничего лишнего',
        ),
        tr(
          locale,
          'Şəkli birbaşa Yükləmə qutusuna atın — slayd dərhal yenilənir',
          'Drop a banner image directly into the Upload box — slide updates live',
          'Загрузите картинку прямо в окно загрузки — слайд обновится мгновенно',
        ),
      ],
      tip: tr(
        locale,
        'Hər blok növü yalnız özünə aid sahələri açır — İnspector həmişə sadə və təmizdir.',
        'Each block type reveals only its own controls, keeping the inspector noise-free.',
        'Каждый тип блока открывает только свои настройки — интерфейс остаётся чистым.',
      ),
      cursors: [
        { left: 16, top: 44, label: tr(locale, '+ Hero Slayd', '+ Hero Slide', '+ Hero Слайд'), clicking: true },
        { left: 50, top: 34, label: tr(locale, 'Sıra dəyişir', 'Reordering', 'Порядок'), clicking: true },
        { left: 84, top: 30, label: tr(locale, 'Slayd #2', 'Slide #2', 'Слайд #2'), clicking: true },
        { left: 82, top: 64, label: tr(locale, 'Şəkil yüklənir', 'Uploading image', 'Загрузка фото'), clicking: false },
      ],
    },
    {
      id: 'bridge',
      num: '04',
      title: tr(
        locale,
        'Layout & Widget-lər ↔ Semantik Builder Fərqi və Bağlantısı',
        'Layout & Widgets ↔ Semantic Builder Bridge',
        'Layout & Виджеты ↔ Семантический Builder',
      ),
      shortTitle: tr(locale, 'Slot ↔ Builder', 'Slots ↔ Builder', 'Слоты ↔ Builder'),
      subtitle: tr(
        locale,
        '6 Layout Slotu qayda və datanı müəyyənləşdirir, Semantik Builder isə onları səhifədə vizuallaşdırır.',
        'The 6 Layout Slots define widget rules & data; Semantic Builder renders and positions them cleanly.',
        '6 слотов Layout задают данные и правила виджетов, а Builder размещает и рисует их на странице.',
      ),
      url: 'studio.hps.az/baku-tech-studio/layout-bridge',
      steps: [
        tr(
          locale,
          'Sol Yan Panel (Qiymət, RAM 16GB/32GB filtrləri) Builder-də «Filtr Qrupu» blokunu bəsləyir',
          'Left Sidebar (Price, RAM 16GB/32GB filters) feeds the "Filter Group" block',
          'Левая панель (Цена, RAM 16GB/32GB) питает блок «Группа фильтров»',
        ),
        tr(
          locale,
          'Header Slot (Axtarış widget-i, Menyu linkləri) «Axtarış» (Sol/Mərkəz/Sağ) və «Naviqasiya» bloklarına bağlanır',
          'Header Slot connects Search widget (Left/Center/Right) and Menu links to Builder blocks',
          'Слот Header связывает виджет Поиска (Слева/Центр/Справа) и ссылки с блоками Builder',
        ),
        tr(
          locale,
          'Kateqoriya Üstü (Endirim banneri) kataloq səhifəsinin başında vizuallaşır',
          'Category Header (Discount banner) renders cleanly above catalog listings',
          'Слот над категорией (Баннер скидок) отображается над каталогом',
        ),
        tr(
          locale,
          'Artıq hamısı Builder-in içində! Filtr, Axtarış və Naviqasiyanı tab dəyişmədən İnspectorda redaktə edin',
          'Now all inside Builder! Add & edit Filters, Search & Nav right inside Builder Inspector',
          'Теперь всё внутри Builder! Редактируйте Фильтры, Поиск и Навигацию прямо в Инспекторе',
        ),
      ],
      tip: tr(
        locale,
        'İki tab arasında keçid etməyə ehtiyac yoxdur — Builder İnspectoru hər üçünü bir yerdə açır.',
        'No tab-hopping needed — Builder Inspector exposes Filters, Search, and Nav directly.',
        'Не нужно прыгать по вкладкам — Фильтры, Поиск и Навигация доступны прямо в Инспекторе.',
      ),
      cursors: [
        { left: 20, top: 34, label: tr(locale, 'Sol Yan Panel → Filtr', 'Sidebar → Filter', 'Панель → Фильтр'), clicking: false },
        { left: 50, top: 50, label: tr(locale, 'Header → Axtarış & Nav', 'Header → Search & Nav', 'Header → Поиск и Нав'), clicking: false },
        { left: 20, top: 76, label: tr(locale, 'Endirim banneri', 'Promo banner', 'Баннер скидок'), clicking: true },
        { left: 78, top: 78, label: tr(locale, 'Artıq hamısı Builder-də!', 'All inside Builder!', 'Всё в Builder!'), clicking: true },
      ],
    },
    {
      id: 'theme',
      num: '05',
      title: tr(
        locale,
        'Tema, Şriftlər və Real Məhsul Önizləməsi',
        'Theme, Fonts & Live Product Preview',
        'Тема, Шрифты и предпросмотр товара',
      ),
      shortTitle: tr(locale, 'Tema & Kontrast', 'Theme & Contrast', 'Тема и контраст'),
      subtitle: tr(
        locale,
        'Açıq səthdən «Obsidian Glass» qaranlıq rejiminə keçid, şrift cütləri və real məhsul önizləməsi.',
        'Transition from Light surface to Obsidian Glass dark mode with live typography and WCAG AA contrast.',
        'Переход со светлой палитры на тёмную «Obsidian Glass», шрифты и живая проверка WCAG AA.',
      ),
      url: 'studio.hps.az/baku-tech-studio/theme',
      steps: [
        tr(
          locale,
          'Təmiz Açıq (Light) səth və Plus Jakarta Sans şrift cütü ilə başlanğıc görünüşü',
          'Initial clean Light surface pairing with Plus Jakarta Sans typography',
          'Стартовый вид: чистая светлая поверхность и шрифт Plus Jakarta Sans',
        ),
        tr(
          locale,
          'Builder kətanında real mağaza məhsulu («MacBook Pro M4 · 3,499 AZN») canlı yenilənir',
          'Real store product card ("MacBook Pro M4 · 3,499 AZN") updates inside the Builder canvas',
          'Карточка товара («MacBook Pro M4 · 3,499 AZN») обновляется на холсте Builder',
        ),
        tr(
          locale,
          '«Obsidian Glass» qaranlıq temasına keçid — şüşə effekti və Space Grotesk tətbiq edilir',
          'Smooth transition to "Obsidian Glass" dark mode with Space Grotesk typography',
          'Плавный переход в тёмную тему «Obsidian Glass» со шрифтом Space Grotesk',
        ),
        tr(
          locale,
          'WCAG AA 12.4:1 KEÇDİ — bütün mətn və düymə kontrastları avtomatik təsdiqlənir',
          'WCAG AA 12.4:1 PASS — all text and button contrasts verified automatically',
          'WCAG AA 12.4:1 ПРОЙДЕН — контраст текста и кнопок подтверждён автоматически',
        ),
      ],
      tip: tr(
        locale,
        'Canlı WCAG AA kontrast indikatoru oxunmayan rəng kombinasiyalarının qarşısını alır.',
        'The live WCAG AA indicator prevents low-contrast color combinations before publish.',
        'Индикатор WCAG AA заранее защищает от нечитаемых цветовых сочетаний.',
      ),
      cursors: [
        { left: 24, top: 34, label: tr(locale, 'Açıq səth', 'Light mode', 'Светлая тема'), clicking: false },
        { left: 74, top: 54, label: 'MacBook Pro M4', clicking: false },
        { left: 24, top: 58, label: 'Obsidian Glass', clicking: true },
        { left: 74, top: 24, label: 'WCAG AA 12.4:1', clicking: false },
      ],
    },
    {
      id: 'publish',
      num: '06',
      title: tr(
        locale,
        'Yoxlama (VAL-*) və Canlı Yayımlama',
        'Validation (VAL-*) & Live Publishing',
        'Валидация (VAL-*) и публикация',
      ),
      shortTitle: tr(locale, 'Yoxla & Yayımla', 'Validate & Publish', 'Проверка и релиз'),
      subtitle: tr(
        locale,
        'Qaralama saxlayın, deterministik VAL-* qaydaları ilə yoxlayın və tək kliklə vitrini canlı yayımlayın.',
        'Save a versioned draft, run deterministic VAL-* checks with Fix cues, and launch live.',
        'Сохраните черновик, пройдите детерминированные правила VAL-* и опубликуйте магазин.',
      ),
      url: 'studio.hps.az/baku-tech-studio/publish',
      steps: [
        tr(
          locale,
          '1. Qaralama Saxla — cari versiya təhlükəsiz arxivə yazılır',
          '1. Save Draft — stores the current configuration snapshot safely',
          '1. Сохранить черновик — текущая версия конфигурации фиксируется',
        ),
        tr(
          locale,
          '2. Yoxla (VAL-*) — xəta aşkarlansa «Düzəlt →» düyməsi birbaşa həllə aparır',
          '2. Validate (VAL-*) — displays a direct "Fix →" shortcut if any rule flags an issue',
          '2. Проверить (VAL-*) — показывает быструю кнопку «Исправить →» при замечании',
        ),
        tr(
          locale,
          'Bütün VAL-* qaydaları yaşıl KEÇDİ statusuna dönür — yayım üçün tam hazırdır',
          'All VAL-* rules resolve cleanly to green PASS — ready for release',
          'Все правила VAL-* переходят в зелёный статус PASS — готово к релизу',
        ),
        tr(
          locale,
          '3. Canlı Yayımla — /s/baku-tech-studio artıq CANLI-dır!',
          '3. Publish Live — /s/baku-tech-studio is now LIVE for shoppers!',
          '3. Опубликовать — витрина /s/baku-tech-studio уже в эфире!',
        ),
      ],
      tip: tr(
        locale,
        'Hər yayım əvvəlki versiyanı qoruyur — istənilən vaxt təhlükəsiz geri dönüş mümkündür.',
        'Every publish preserves previous versions for instant rollback if needed.',
        'Каждая публикация сохраняет историю версий для мгновенного отката.',
      ),
      cursors: [
        { left: 20, top: 44, label: tr(locale, 'Qaralama Saxla', 'Save Draft', 'Черновик'), clicking: true },
        { left: 50, top: 58, label: tr(locale, 'Düzəlt →', 'Fix →', 'Исправить →'), clicking: true },
        { left: 50, top: 40, label: tr(locale, 'VAL-* KEÇDİ', 'VAL-* PASS', 'VAL-* PASS'), clicking: false },
        { left: 82, top: 44, label: tr(locale, 'Canlı Yayımla', 'Publish Live', 'В эфир'), clicking: true },
      ],
    },
  ];
}

function WizardScene({ subStep, locale }: { subStep: SubStep; locale: Locale }) {
  const typedName = subStep === 0 ? 'Baku Tech St|' : 'Baku Tech Studio';
  const presets = [
    { id: 'electronics', label: tr(locale, 'Elektronika', 'Electronics', 'Электроника') },
    { id: 'fashion', label: tr(locale, 'Moda', 'Fashion', 'Мода') },
    { id: 'beauty', label: tr(locale, 'Kosmetika', 'Beauty', 'Косметика') },
  ];
  const modules = [
    tr(locale, 'Məhsullar', 'Products', 'Товары'),
    tr(locale, 'Filtrlər', 'Filters', 'Фильтры'),
    tr(locale, 'Axtarış', 'Search', 'Поиск'),
    tr(locale, 'Səbət', 'Cart', 'Корзина'),
  ];
  const attributes = ['RAM', tr(locale, 'Yaddaş', 'Storage', 'Память')];

  return (
    <div className="wt-scene">
      <div className="wt-wizard-box">
        <div className="wt-wizard-input">
          <span>{typedName}</span>
          <span style={{ opacity: 0.65, fontSize: '11px' }}>/s/baku-tech-studio</span>
        </div>

        <div className="wt-preset-row">
          {presets.map((preset) => {
            const picked = preset.id === 'electronics' && subStep >= 1;
            return (
              <div
                key={preset.id}
                className={`wt-preset-card ${picked ? 'is-picked' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: '12px', color: 'var(--surface)' }}>
                    {preset.label}
                  </span>
                  {picked && <CheckCircle2 size={13} color="var(--cyan-400)" aria-hidden />}
                </div>
                <span style={{ fontSize: '11px', color: 'var(--navy-text-dim)' }}>
                  {preset.id === 'electronics'
                    ? tr(locale, 'Texnologiya & Qadjet', 'Tech & Gadgets', 'Техника и гаджеты')
                    : preset.id === 'fashion'
                      ? tr(locale, 'Geyim & Aksessuar', 'Apparel', 'Одежда')
                      : tr(locale, 'Baxım & Ətir', 'Skincare', 'Уход и парфюм')}
                </span>
              </div>
            );
          })}
        </div>

        {subStep >= 2 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {modules.map((mod) => (
              <span key={mod} className="wt-chip-pop">
                <Sparkles size={11} aria-hidden />
                <span>{mod}</span>
              </span>
            ))}
            {attributes.map((attr) => (
              <span key={attr} className="wt-chip-pop">
                <span>{attr}</span>
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: '11px', color: 'var(--navy-text-dim)' }}>
            {subStep >= 3
              ? tr(locale, 'Studio işə salınır…', 'Launching Studio…', 'Запуск Studio…')
              : tr(locale, 'Şablon parametrləri tətbiq olunur', 'Applying preset defaults', 'Применяем шаблон')}
          </span>
          <span
            className={`wt-ctrl-btn ${subStep >= 3 ? 'wt-ctrl-btn--play' : ''}`}
            style={{ pointerEvents: 'none', padding: '5px 11px' }}
          >
            <span>{tr(locale, 'Studio-nu Aç', 'Launch Studio', 'Открыть Studio')}</span>
            <ArrowRight size={13} aria-hidden />
          </span>
        </div>
      </div>
    </div>
  );
}

function ZonesScene({ subStep, locale }: { subStep: SubStep; locale: Locale }) {
  const tiles = [
    {
      id: 'header',
      className: 'wt-zone-tile wt-zone-tile--header',
      title: 'Header & Nav',
      detail: tr(locale, 'Logo · Axtarış · Menyu · Səbət', 'Logo · Search · Menu · Cart', 'Лого · Поиск · Меню · Корзина'),
      lit: subStep === 0,
    },
    {
      id: 'sidebar',
      className: 'wt-zone-tile',
      title: tr(locale, 'Yan Panel (Sidebar)', 'Sidebar', 'Боковая панель'),
      detail: tr(locale, 'Filtrlər · Promo kart', 'Filters · Promo card', 'Фильтры · Промо-карта'),
      lit: subStep === 1,
    },
    {
      id: 'main',
      className: 'wt-zone-tile wt-zone-tile--main',
      title: tr(locale, 'Ana Səhifə (Main)', 'Home (Main)', 'Главная (Main)'),
      detail: tr(
        locale,
        'Hero Slayd · Kateqoriyalar · Seçilmiş Məhsullar · Kataloq',
        'Hero Slide · Categories · Featured · Catalog',
        'Hero Слайд · Категории · Избранные · Каталог',
      ),
      lit: subStep === 1,
    },
    {
      id: 'pdp',
      className: 'wt-zone-tile',
      title: tr(locale, 'Məhsul Səhifəsi (PDP)', 'Product Page (PDP)', 'Страница товара (PDP)'),
      detail: tr(locale, 'Qalereya · Variantlar · Xüsusiyyətlər', 'Gallery · Variants · Specs table', 'Галерея · Варианты · Характеристики'),
      lit: subStep === 2,
    },
    {
      id: 'cart',
      className: 'wt-zone-tile',
      title: tr(locale, 'Səbət Drawer', 'Cart Drawer', 'Корзина Drawer'),
      detail: tr(locale, 'Pulsuz çatdırılma limiti barı', 'Free-shipping threshold bar', 'Шкала бесплатной доставки'),
      lit: subStep === 3,
    },
    {
      id: 'footer',
      className: 'wt-zone-tile wt-zone-tile--footer',
      title: 'Footer',
      detail: tr(locale, 'Əlaqə və müəllif hüququ sütunları', 'Contact & copyright columns', 'Контакты и копирайт'),
      lit: subStep === 3,
    },
  ];

  return (
    <div className="wt-scene">
      <div className="wt-zones-grid">
        {tiles.map((tile) => (
          <div key={tile.id} className={`${tile.className} ${tile.lit ? 'is-lit' : ''}`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
              <span>{tile.title}</span>
              <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--navy-text-dim)' }}>
                {tile.detail}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DndScene({ subStep, locale }: { subStep: SubStep; locale: Locale }) {
  const heroAdded = subStep >= 1;
  const activeSlide = subStep >= 2 ? 2 : 1;
  const uploaded = subStep >= 3;

  const blocks = heroAdded
    ? [
        { id: 'hero', label: tr(locale, 'Hero Slayd', 'Hero Slide', 'Hero Слайд'), active: true },
        { id: 'cats', label: tr(locale, 'Kateqoriyalar', 'Categories', 'Категории'), active: false },
        { id: 'grid', label: tr(locale, 'Məhsul Şəbəkəsi', 'Product Grid', 'Сетка товаров'), active: false },
      ]
    : [
        { id: 'cats', label: tr(locale, 'Kateqoriyalar', 'Categories', 'Категории'), active: false },
        { id: 'grid', label: tr(locale, 'Məhsul Şəbəkəsi', 'Product Grid', 'Сетка товаров'), active: false },
      ];

  return (
    <div className="wt-scene">
      <div className="wt-dnd-grid">
        <div className="wt-dnd-col">
          <div className="wt-dnd-banner">
            {tr(locale, 'Hədəf zona: Ana Səhifə', 'Target zone: Home', 'Целевая зона: Главная')}
          </div>
          <div className={`wt-dnd-chip ${subStep === 0 ? 'is-clicking' : ''}`}>
            <span>{tr(locale, '+ Hero Slayd', '+ Hero Slide', '+ Hero Слайд')}</span>
          </div>
          <div className="wt-dnd-chip">
            <span>{tr(locale, '+ Kateqoriyalar', '+ Categories', '+ Категории')}</span>
          </div>
          <div className="wt-dnd-chip">
            <span>{tr(locale, '+ Məhsul Şəbəkəsi', '+ Product Grid', '+ Сетка товаров')}</span>
          </div>
        </div>

        <div className="wt-dnd-canvas">
          {blocks.map((block) => (
            <div key={block.id} className={`wt-dnd-block ${block.active ? 'is-active' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span>{block.label}</span>
                {block.active && (
                  <div className="wt-dnd-toolbar" aria-label="Block toolbar">
                    <ArrowUp size={11} aria-hidden />
                    <ArrowDown size={11} aria-hidden />
                    <Eye size={11} aria-hidden />
                    <Trash2 size={11} aria-hidden />
                  </div>
                )}
              </div>
            </div>
          ))}

          {heroAdded && (
            <div className="wt-dnd-toast">
              <span>
                {tr(
                  locale,
                  '«Hero Slayd» → Ana Səhifə · Geri al',
                  '"Hero Slide" → Home · Undo',
                  '«Hero Слайд» → Главная · Отменить',
                )}
              </span>
            </div>
          )}
        </div>

        <div className="wt-dnd-inspector">
          <div style={{ fontWeight: 700, color: 'var(--surface)' }}>
            {tr(locale, 'Hero Slayd', 'Hero Slide', 'Hero Слайд')}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <span className={`wt-speed-btn ${activeSlide === 1 ? 'is-active' : ''}`}>#1</span>
            <span className={`wt-speed-btn ${activeSlide === 2 ? 'is-active' : ''}`}>#2</span>
          </div>
          <div className="wt-dnd-upload-box">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
              <Upload size={15} aria-hidden />
              <span>
                {uploaded
                  ? 'hero-macbook-m4.webp ✓'
                  : tr(locale, 'Şəkli birbaşa yüklə', 'Direct image upload', 'Загрузка фото')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BridgeScene({ subStep, locale }: { subStep: SubStep; locale: Locale }) {
  const pillText =
    subStep === 0
      ? tr(locale, 'Filtr datası', 'Filter data', 'Фильтры')
      : subStep === 1
        ? tr(locale, 'Header sinxron', 'Header sync', 'Синхр. Header')
        : subStep === 2
          ? tr(locale, 'Slot → Blok', 'Slot → Block', 'Слот → Блок')
          : tr(locale, 'Hamısı Builder-də!', 'All in Builder!', 'Всё в Builder!');

  return (
    <div className="wt-scene">
      <div className="wt-bridge-grid">
        <div className="wt-bridge-side">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11px', fontWeight: 700, color: 'var(--cyan-400)' }}>
            <Layers size={13} aria-hidden />
            <span>{tr(locale, 'Layout & Widget-lər (6 Slot)', 'Layout & Widgets (6 Slots)', 'Layout & Виджеты (6 слотов)')}</span>
          </div>

          <div className={`wt-bridge-card ${subStep === 0 ? 'is-lit' : ''}`}>
            <div>{tr(locale, 'Sol Yan Panel', 'Left Sidebar', 'Левая панель')}</div>
            <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--navy-text-dim)' }}>
              {tr(locale, 'Qiymət · RAM 16GB/32GB filtrləri', 'Price · RAM 16GB/32GB filters', 'Цена · Фильтры RAM 16GB/32GB')}
            </div>
          </div>

          <div className={`wt-bridge-card ${subStep === 1 ? 'is-lit' : ''}`}>
            <div>Header Slot</div>
            <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--navy-text-dim)' }}>
              {tr(locale, 'Axtarış widget-i · Menyu linkləri', 'Search widget · Menu links', 'Виджет поиска · Ссылки меню')}
            </div>
          </div>

          <div className={`wt-bridge-card ${subStep === 2 ? 'is-lit' : ''}`}>
            <div>{tr(locale, 'Kateqoriya Üstü', 'Category Header', 'Над категорией')}</div>
            <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--navy-text-dim)' }}>
              {tr(locale, 'Endirim banneri', 'Discount banner', 'Баннер скидок')}
            </div>
          </div>
        </div>

        <div className="wt-bridge-flow">
          <div className="wt-flow-beam" aria-hidden />
          <div className="wt-flow-pill">{pillText}</div>
        </div>

        <div className="wt-bridge-side">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11px', fontWeight: 700, color: 'var(--cyan-400)' }}>
            <Sparkles size={13} aria-hidden />
            <span>{tr(locale, 'Semantik Builder (D&D)', 'Semantic Builder (D&D)', 'Семантический Builder (D&D)')}</span>
          </div>

          <div className={`wt-bridge-card ${subStep === 0 || subStep === 3 ? 'is-lit' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sliders size={12} aria-hidden />
              <span>{tr(locale, 'Filtr Qrupu bloku', 'Filter Group block', 'Блок «Группа фильтров»')}</span>
            </div>
            <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--navy-text-dim)' }}>
              {tr(locale, 'Filtrləri səhifədə göstərir', 'Renders filters on page', 'Отрисовывает фильтры')}
            </div>
          </div>

          <div className={`wt-bridge-card ${subStep === 1 || subStep === 3 ? 'is-lit' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Search size={12} aria-hidden />
              <span>{tr(locale, 'Axtarış bloku (Sol/Mərkəz/Sağ)', 'Search block (Left/Center/Right)', 'Поиск (Слева/Центр/Справа)')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
              <Link2 size={12} aria-hidden />
              <span style={{ fontSize: '11px' }}>
                {tr(locale, 'Naviqasiya bloku', 'Navigation block', 'Блок навигации')}
              </span>
            </div>
          </div>

          {subStep === 3 && (
            <div className="wt-chip-pop">
              {tr(
                locale,
                'Artıq hamısı Builder-in içində! İnspectorda redaktə edin.',
                'Now all inside Builder! Edit right in Inspector.',
                'Теперь всё внутри Builder! Правьте в Инспекторе.',
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ThemeScene({ subStep, locale }: { subStep: SubStep; locale: Locale }) {
  const isDark = subStep >= 2;
  const activeFont = isDark ? 'Space Grotesk' : 'Plus Jakarta Sans';

  return (
    <div className="wt-scene">
      <div className="wt-theme-split">
        <div className="wt-wizard-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', fontWeight: 700, color: 'var(--surface)' }}>
            <Palette size={14} aria-hidden />
            <span>{tr(locale, 'Tema & Şrift Seçimi', 'Theme & Font Tokens', 'Тема и шрифты')}</span>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className={`wt-speed-btn ${!isDark ? 'is-active' : ''}`}>
              {tr(locale, 'Açıq (Light)', 'Light', 'Светлая')}
            </span>
            <span className={`wt-speed-btn ${isDark ? 'is-active' : ''}`}>
              Obsidian Glass
            </span>
          </div>

          <div style={{ fontSize: '11px', color: 'var(--navy-text-dim)' }}>
            {tr(locale, 'Aktiv şrift', 'Active font', 'Активный шрифт')}:{' '}
            <strong style={{ color: 'var(--surface)' }}>{activeFont}</strong>
          </div>

          <div className="wt-wcag-pill">
            <CheckCircle2 size={13} aria-hidden />
            <span>
              {tr(
                locale,
                'WCAG AA 12.4:1 KEÇDİ',
                'WCAG AA 12.4:1 PASS',
                'WCAG AA 12.4:1 ПРОЙДЕН',
              )}
            </span>
          </div>
        </div>

        <div className={`wt-theme-preview ${isDark ? 'is-dark' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', opacity: 0.72 }}>
            <span>{isDark ? 'Obsidian Glass' : 'Light Surface'}</span>
            <span>{activeFont}</span>
          </div>

          <div
            style={{
              height: 58,
              borderRadius: 'var(--r-small)',
              background: isDark
                ? 'linear-gradient(135deg, rgba(56,189,248,0.22), rgba(10,95,232,0.35))'
                : 'linear-gradient(135deg, #e7f0ff, #cfe2ff)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            M4 Pro · 16&quot;
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <strong style={{ fontSize: '14px' }}>MacBook Pro M4</strong>
            <span style={{ fontSize: '11px', opacity: 0.72 }}>24GB RAM · 1TB SSD</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <strong style={{ fontSize: '15px' }}>3,499 AZN</strong>
            <span className="wt-ctrl-btn wt-ctrl-btn--play" style={{ pointerEvents: 'none', padding: '5px 10px' }}>
              {tr(locale, 'Səbətə at', 'Add to cart', 'В корзину')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PublishScene({ subStep, locale }: { subStep: SubStep; locale: Locale }) {
  const draftDone = subStep >= 0;
  const valFixing = subStep === 1;
  const valDone = subStep >= 2;
  const liveDone = subStep >= 3;

  return (
    <div className="wt-scene">
      <div className="wt-publish-flow">
        <div className={`wt-publish-node ${draftDone ? 'is-done' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', fontWeight: 700 }}>
            <CheckCircle2 size={14} aria-hidden />
            <span>{tr(locale, 'Qaralama Saxla', 'Save Draft', 'Черновик')}</span>
          </div>
          <span style={{ fontSize: '11px', opacity: 0.8 }}>
            {tr(locale, 'Versiya v4 yaddaşdadır', 'Version v4 saved', 'Версия v4 сохранена')}
          </span>
        </div>

        <div
          className={`wt-publish-node ${valDone ? 'is-done' : valFixing ? 'is-active' : ''}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', fontWeight: 700 }}>
            <CheckCircle2 size={14} aria-hidden />
            <span>{tr(locale, 'Yoxla (VAL-*)', 'Validate (VAL-*)', 'Проверка (VAL-*)')}</span>
          </div>
          {valFixing ? (
            <div className="wt-publish-fix">
              <span>VAL-04 · </span>
              <strong>{tr(locale, 'Düzəlt →', 'Fix →', 'Исправить →')}</strong>
            </div>
          ) : (
            <span style={{ fontSize: '11px', opacity: 0.85 }}>
              {valDone
                ? tr(locale, 'Bütün VAL-* KEÇDİ', 'All VAL-* PASS', 'Все VAL-* PASS')
                : tr(locale, 'Hazırdır…', 'Ready…', 'Готово…')}
            </span>
          )}
        </div>

        <div className={`wt-publish-node ${liveDone ? 'is-done' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', fontWeight: 700 }}>
            <Rocket size={14} aria-hidden />
            <span>{tr(locale, 'Canlı Yayımla 🚀', 'Publish Live 🚀', 'В эфир 🚀')}</span>
          </div>
          <span style={{ fontSize: '11px', opacity: 0.85 }}>
            {liveDone
              ? tr(locale, 'Vitrin aktivdir', 'Storefront active', 'Витрина активна')
              : tr(locale, 'Yayıma hazır', 'Ready to ship', 'Готово к запуску')}
          </span>
        </div>
      </div>

      <div className="wt-publish-live">
        <span>/s/baku-tech-studio</span>
        <span>
          {liveDone
            ? tr(locale, 'CANLI · LIVE', 'LIVE', 'В ЭФИРЕ · LIVE')
            : tr(locale, 'YOXLANILIR', 'STAGING', 'ПРОВЕРКА')}
        </span>
      </div>
    </div>
  );
}

export function PlatformWalkthroughPlayer() {
  const { locale } = useTranslation();
  const [chapterIndex, setChapterIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(getInitialPlaying);
  const [speed, setSpeed] = useState<SpeedOption>(1);
  const [progress, setProgress] = useState<number>(0);

  const chapters = useMemo(() => getChapters(locale), [locale]);
  const activeChapter = chapters[chapterIndex] ?? chapters[0];
  const subStep = getSubStep(progress);
  const activeCursor = activeChapter.cursors[subStep];
  const isCompleted = chapterIndex === chapters.length - 1 && !isPlaying && progress >= 100;

  useEffect(() => {
    if (!isPlaying) return undefined;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const increment = (TICK_MS / (CHAPTER_DURATION_MS / speed)) * 100;
        const next = prev + increment;
        if (next < 100) {
          return next;
        }
        if (chapterIndex < chapters.length - 1) {
          setChapterIndex((idx) => Math.min(idx + 1, chapters.length - 1));
          return 0;
        }
        setIsPlaying(false);
        return 100;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, chapterIndex, chapters.length]);

  const handleTogglePlay = () => {
    if (isCompleted) {
      setChapterIndex(0);
      setProgress(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleSelectChapter = (idx: number) => {
    const bounded = Math.max(0, Math.min(idx, chapters.length - 1));
    setChapterIndex(bounded);
    setProgress(0);
  };

  const handlePrev = () => {
    if (chapterIndex > 0) {
      handleSelectChapter(chapterIndex - 1);
    } else {
      setProgress(0);
    }
  };

  const handleNext = () => {
    if (chapterIndex < chapters.length - 1) {
      handleSelectChapter(chapterIndex + 1);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === ' ' || e.code === 'Space') {
      if (e.target instanceof HTMLElement && e.target.closest('button')) {
        return;
      }
      e.preventDefault();
      handleTogglePlay();
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
      return;
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    }
  };

  return (
    <div
      className="wt-player"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label={tr(
        locale,
        'Platforma Animasiyalı Bələdçisi',
        'Interactive Platform Walkthrough',
        'Интерактивный видеогид по платформе',
      )}
    >
      <div className="wt-topbar">
        <div className="wt-topbar__left">
          <span className="wt-topbar__badge">
            {activeChapter.num} / 0{chapters.length}
          </span>
          <h2 className="wt-topbar__title">{activeChapter.title}</h2>
        </div>

        <div
          className="wt-speed-group"
          role="group"
          aria-label={tr(locale, 'Sürət', 'Playback speed', 'Скорость')}
        >
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`wt-speed-btn ${speed === opt ? 'is-active' : ''}`}
              onClick={() => setSpeed(opt)}
            >
              {opt}x
            </button>
          ))}
        </div>
      </div>

      <div className="wt-body">
        <div className="wt-stage-wrap">
          <div className="wt-stage">
            <div className="wt-stage__chrome">
              <div className="wt-stage__dots" aria-hidden>
                <span />
                <span />
                <span />
              </div>
              <div className="wt-stage__url">{activeChapter.url}</div>
            </div>

            <div className="wt-stage__viewport">
              {chapterIndex === 0 && <WizardScene subStep={subStep} locale={locale} />}
              {chapterIndex === 1 && <ZonesScene subStep={subStep} locale={locale} />}
              {chapterIndex === 2 && <DndScene subStep={subStep} locale={locale} />}
              {chapterIndex === 3 && <BridgeScene subStep={subStep} locale={locale} />}
              {chapterIndex === 4 && <ThemeScene subStep={subStep} locale={locale} />}
              {chapterIndex === 5 && <PublishScene subStep={subStep} locale={locale} />}

              <div
                className={`wt-cursor ${activeCursor.clicking ? 'is-clicking' : ''}`}
                style={{ left: `${activeCursor.left}%`, top: `${activeCursor.top}%` }}
                aria-hidden
              >
                <div className="wt-cursor__dot">
                  <div className="wt-cursor__ring" />
                </div>
                <span className="wt-cursor__badge">{activeCursor.label}</span>
              </div>
            </div>
          </div>
        </div>

        <aside className="wt-narration">
          <div>
            <div className="wt-narration__step">
              {tr(locale, 'Fəsil', 'Chapter', 'Глава')} {activeChapter.num} / 0{chapters.length}
            </div>
            <h3 className="wt-narration__title">{activeChapter.shortTitle}</h3>
          </div>

          <div className="wt-narration__caption">{activeChapter.steps[subStep]}</div>

          <div className="wt-narration__substeps" aria-hidden>
            {[0, 1, 2, 3].map((dotIdx) => (
              <span
                key={dotIdx}
                className={`wt-narration__subdot ${dotIdx === subStep ? 'is-active' : dotIdx < subStep ? 'is-done' : ''}`}
              />
            ))}
          </div>

          <ol className="wt-narration__list">
            {activeChapter.steps.map((stepText, idx) => (
              <li
                key={stepText}
                style={{
                  color: idx === subStep ? 'var(--surface)' : 'var(--navy-text-dim)',
                  fontWeight: idx === subStep ? 600 : 400,
                }}
              >
                {stepText}
              </li>
            ))}
          </ol>

          <div style={{ fontSize: '12px', color: 'var(--navy-text-dim)', lineHeight: 1.45 }}>
            <strong style={{ color: 'var(--cyan-400)' }}>
              {tr(locale, 'Qeyd', 'Tip', 'Совет')}:
            </strong>{' '}
            {activeChapter.tip}
          </div>
        </aside>
      </div>

      <div className="wt-controls">
        <div className="wt-controls__btns">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="wt-ctrl-btn"
              onClick={handlePrev}
              aria-label={tr(locale, 'Əvvəlki fəsil', 'Previous chapter', 'Предыдущая глава')}
            >
              <SkipBack size={15} aria-hidden />
              <span>{tr(locale, 'Əvvəlki', 'Prev', 'Назад')}</span>
            </button>

            <button
              type="button"
              className="wt-ctrl-btn wt-ctrl-btn--play"
              onClick={handleTogglePlay}
              aria-label={
                isCompleted
                  ? tr(locale, 'Yenidən oynat', 'Replay walkthrough', 'Повторить гид')
                  : isPlaying
                    ? tr(locale, 'Dayandır', 'Pause', 'Пауза')
                    : tr(locale, 'Oynat', 'Play', 'Воспроизвести')
              }
            >
              {isCompleted ? (
                <>
                  <RotateCcw size={15} aria-hidden />
                  <span>{tr(locale, 'Yenidən', 'Replay', 'Повтор')}</span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause size={15} aria-hidden />
                  <span>{tr(locale, 'Dayandır', 'Pause', 'Пауза')}</span>
                </>
              ) : (
                <>
                  <Play size={15} aria-hidden />
                  <span>{tr(locale, 'Oynat', 'Play', 'Старт')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="wt-ctrl-btn"
              onClick={handleNext}
              disabled={chapterIndex === chapters.length - 1}
              aria-label={tr(locale, 'Növbəti fəsil', 'Next chapter', 'Следующая глава')}
            >
              <span>{tr(locale, 'Növbəti', 'Next', 'Далее')}</span>
              <SkipForward size={15} aria-hidden />
            </button>
          </div>

          <span style={{ fontSize: '11px', color: 'var(--navy-text-dim)' }}>
            {tr(
              locale,
              'Space: Oynat/Dayandır · ← →: Fəsillər',
              'Space: Play/Pause · ← →: Chapters',
              'Space: Пауза/Старт · ← →: Главы',
            )}
          </span>
        </div>

        <nav
          className="wt-timeline"
          aria-label={tr(locale, 'Fəsil xətti', 'Chapter timeline', 'Навигация по главам')}
        >
          {chapters.map((chapter, idx) => {
            const isActive = idx === chapterIndex;
            const isDone = idx < chapterIndex || (isActive && progress >= 100);
            const fillWidth = isActive ? progress : idx < chapterIndex ? 100 : 0;
            return (
              <button
                key={chapter.id}
                type="button"
                className={`wt-timeline__item ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                onClick={() => handleSelectChapter(idx)}
              >
                <span className="wt-timeline__bar" aria-hidden>
                  <span className="wt-timeline__fill" style={{ width: `${fillWidth}%` }} />
                </span>
                <span className="wt-timeline__label">
                  {chapter.num} · {chapter.shortTitle}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
