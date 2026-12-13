# HPS — Premium Monoxrom (Ağ & Qara) UI/UX Dizayn Spesifikasiyası və Visual AI Brief-i

- **Sənəd Məqsədi:** Bu sənəd HPS (Configurable Commerce Platform) layihəsinin **Admin Configuration Studio** və **Dinamik 6-Slotlu Storefront** interfeyslərini yaratmaq üçün həm insan UI/UX dizaynerlərinə, həm də Visual AI alətlərinə (**v0, Lovable, Google Stitch, Bolt, Figma AI**) birbaşa verilə bilən tam texniki-estetik təlimatdır.
- **Estetik İstiqamət:** **Monochrome Editorial Minimalism + Subtle Glassmorphism** *(Ağ və Qaranın yüksək kontrastlı, Apple / Linear / Vercel / COS səviyyəsində təmiz, bahalı və müasir görünüşü)*.

---

## 1. Visual AI Üçün Hazır Master Prompt (Birbaşa Kopyalayıb Yapışdırın)

> Aşağıdakı İngiliscə prompt-u birbaşa **v0 / Lovable / Stitch / Bolt / Figma AI**-a yapışdıraraq layihənin bütün dizayn dilini və ekranlarını dəqiq tələb edə bilərsiniz:

```text
Design a premium, ultra-clean SaaS Admin Studio and Dynamic Storefront web application for "HPS — Configurable Commerce Platform".

CORE PRODUCT CONCEPT:
HPS is NOT a rigid e-commerce template builder. It is a vertical-agnostic configurable commerce engine where merchants activate modules, define custom product attributes (select, multi-select, range, boolean, text), and place custom-named Search and Filter widgets into any of 6 storefront layout slots (header, top_bar, left_sidebar, right_sidebar, category_header, above_product_grid). The exact same UI dynamically adapts to Electronics (sidebar-heavy technical specs like RAM/CPU) and Fashion (top-bar size pills and color swatches) with zero hardcoded vertical layouts.

VISUAL AESTHETIC & COLOR SYSTEM (STRICT MONOCHROME BLACK & WHITE):
- Primary palette: Pure White (#FFFFFF), Soft Alabaster (#FAFAFA), Mist Gray (#F5F5F7), Hairline Borders (#E5E5E7), Muted Slate (#71717A), Charcoal (#27272A), Obsidian Black (#0A0A0B).
- Accent rule: NO colorful marketing gradients, NO neon buttons. Primary CTAs are solid Obsidian Black (#0A0A0B) with crisp White text; secondary CTAs are Hairline Ghost/Glass buttons. Only tiny 6px–8px semantic status dots may use subtle muted tones (emerald for Published/Active, amber for Draft, rose for Validation Error).
- Glassmorphism surfaces:
  - Sticky Top Navigation & Floating Filter Bar: rgba(255, 255, 255, 0.72) + backdrop-filter: blur(20px) saturate(180%) + 1px solid rgba(10, 10, 11, 0.08).
  - Slide-over Cart Drawer & Modals: rgba(255, 255, 255, 0.86) + backdrop-filter: blur(24px) + soft ambient shadow (0 24px 60px -12px rgba(0, 0, 0, 0.12)).
  - Product Card Hover Quick-Add Overlay: dark translucent glass rgba(10, 10, 11, 0.78) + blur(12px) + white crisp text.

TYPOGRAPHY & FONTS:
- Display / Headings: "Geist" or "Plus Jakarta Sans" (semi-bold/bold, tight tracking -0.025em).
- Body / UI Controls: "Inter" (regular/medium, clean legibility).
- Technical / Prices / SKUs / Order Numbers / JSON Keys: "JetBrains Mono" with font-variant-numeric: tabular-nums.

MICRO-INTERACTIONS & SOFT ANIMATIONS:
- Easing: cubic-bezier(0.22, 1, 0.36, 1) across 180ms–300ms transitions.
- Product cards: subtle 1.03x image zoom + 2px lift + glass Quick-Add reveal on hover.
- Accordions, pill toggles, and slide-over Cart drawer: smooth GPU-composited transform/opacity transitions. Respect prefers-reduced-motion.

REQUIRED PAGES (14 SCREENS TOTAL):
1. Auth: Minimalist centered glass cards for Login, Register, and Account Security (Change Password).
2. Admin Studio:
   - My Stores Dashboard (store cards with status badge, active config version, quick actions).
   - Store Overview & Settings (rename store, suspend/activate toggle).
   - Visual Configuration Studio (hero screen): 3-zone split workspace — Left: Module switches + Custom Attribute builder; Center: Visual 6-Slot Layout & Custom-Named Filter/Search Builder enforcing slot capacity limits; Right/Bottom: Version History (Draft/Validated/Published/Archived), inline VAL-* Validation error inspector, and Publish CTA.
   - Categories Tree Manager (hierarchical parent/child + active/inactive toggle).
   - Products & Dynamic Attributes Manager (table + drawer/page that dynamically renders form inputs from store attributes + drag-and-drop image upload dropzone).
   - Orders Management (status filter tabs, order detail drawer showing immutable product attribute snapshot JSON, status transitions Pending -> Confirmed -> Completed | Cancelled).
3. Dynamic 6-Slot Storefront (/s/:slug):
   - Storefront Discovery & Catalog: Dynamically renders ONLY active layout slots from API, rendering all 7 filter widget types (checkbox, radio, dropdown, range_slider, toggle, pill_select, color_swatch with hex dots) + custom-named search bar + live facet counts + monochrome product grid.
   - Product Detail Page (gallery, price, stock badge, clean monochrome technical/spec attribute table, Add to Cart).
   - Glass Slide-over Cart Drawer (quantity +/- controls, currency subtotal, Proceed to Checkout).
   - Minimalist Two-Column Checkout Page (shipping form, Cash on Delivery / Manual Transfer radio cards, sticky order summary).
   - Order Confirmation & Phone-Verified Tracking Page (order number + phone verification input -> order receipt timeline).

UX STANDARDS:
- 8px spacing grid, generous whitespace, skeleton loaders (no jarring spinners), empty states with clear action CTA, mobile bottom filter sheet drawer, WCAG AA contrast on all monochrome surfaces.
```

---

## 2. Layihənin Təsviri (Visual AI Konteksti)

HPS adi bir onlayn mağaza deyil, **konfiqurasiya edilə bilən e-commerce platformasıdır**. Dizayn ediləcək UI iki tam fərqli, lakin eyni monoxrom dizayn dilini paylaşan dünyadan ibarətdir:

1. **Merchant Admin Studio:** Mağaza sahibinin biznesini qurduğu, modulları aktivləşdirdiyi, atributları təyin etdiyi və **Storefront-un 6 layout slotuna istənilən adda Filtr/Axtarış widget-ləri yerləşdirdiyi** idarəetmə paneli.
2. **Dynamic Storefront (`/s/{slug}`):** Heç bir sahəyə (Electronics və ya Fashion) görə sərt kodlanmamış, backend-dən gələn `GET /api/v1/storefront/{slug}/discovery/layout` cavabına görə özünü dinamik quran alıcı vitrini.

---

## 3. Premium Monoxrom Dizayn Sistemi (Ağ & Qara)

### 3.1 Rəng Palitrası (Color Tokens)

Rəngarəng düymələr və ağır qradientlər istifadə **edilməməlidir**. Bütün lüks hissiyyat ağ-qara kontrastı, incə sərhədlər (hairline borders) və şüşə dərinliyi ilə verilir.

| Token Adı | Hex / RGBA Dəyəri | İstifadə Yeri |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FFFFFF` | Storefront əsas fonu, aktiv kartların içi |
| `--bg-surface` | `#FAFAFA` | Admin Studio ümumi arxa planı |
| `--bg-subtle` | `#F5F5F7` | İkinci dərəcəli panellər, input fonları, cədvəl başlıqları |
| `--bg-elevated` | `#FFFFFF` | Modal, Drawer və aktiv kartlar |
| `--ink-primary` | `#0A0A0B` | Əsas başlıqlar, qiymətlər, Primary CTA düymələri |
| `--ink-secondary` | `#3F3F46` | Mətnlər, menyu bəndləri, filtr etiketləri |
| `--ink-muted` | `#71717A` | Köməkçi izahlar, placeholder, facet sayları `(12)` |
| `--border-hairline` | `rgba(10, 10, 11, 0.08)` | Kart sərhədləri, bölmə ayırıcı xətlər |
| `--border-strong` | `rgba(10, 10, 11, 0.22)` | Fokus və ya aktiv pill/kart seçimi |
| `--btn-primary-bg` | `#0A0A0B` *(hover: `#18181B`)* | Bütün əsas əməliyyat düymələri (ağ mətnlə `#FFFFFF`) |
| `--status-published` | `#10B981` *(yalnız 6px nöqtə + incə border)* | `Published`, `Active`, `Completed` status göstəricisi |
| `--status-draft` | `#F59E0B` *(yalnız 6px nöqtə)* | `Draft`, `Pending` status göstəricisi |
| `--status-error` | `#E11D48` *(yalnız validation xəta xətti)* | `VAL-*` bloklayıcı səhvlər, `Cancelled` |

*(Opsional Dark Mode Storefront / Studio dəstəyi üçün invert tokenlər: Canvas `#09090B`, Surface `#111114`, Ink `#FAFAFA`, Hairline `rgba(255, 255, 255, 0.10)`.)*

---

### 3.2 Şüşə Görünüşləri (Glassmorphism Tokenləri)

Şüşə effekti yalnız **üst-üstə düşən (floating/sticky)** qatlarda tətbiq edilir; adi cədvəl və kartların hamısına blur qoyulmamalıdır ki, UI ağırlaşmasın:

1. **Glass Sticky Navbar & Top Filter Bar:**
   - Fon: `rgba(255, 255, 255, 0.72)`
   - Blur: `backdrop-filter: blur(20px) saturate(180%)`
   - Sərhəd: `border-bottom: 1px solid rgba(10, 10, 11, 0.08)`
2. **Glass Slide-Over Cart Drawer & Modals:**
   - Fon: `rgba(255, 255, 255, 0.86)`
   - Blur: `backdrop-filter: blur(24px)`
   - Arxa pərdə (Backdrop): `rgba(10, 10, 11, 0.28)` + `blur(4px)`
   - Kölgə: `0 24px 60px -12px rgba(0, 0, 0, 0.14)`
3. **Glass Quick-Add Pill (Məhsul Kartı Hover Overlay):**
   - Fon: `rgba(10, 10, 11, 0.78)`
   - Blur: `backdrop-filter: blur(12px)`
   - Mətn: `#FFFFFF`, `border: 1px solid rgba(255, 255, 255, 0.18)`
4. **Glass Validation Banner (Configuration Studio):**
   - Fon: `rgba(250, 250, 250, 0.82)` + `blur(16px)` + sol tərəfdə `2px` status xətti.

---

### 3.3 Tipografiya və Şrift Sistemi

- **Başlıq Şrifti (Display):** `Geist` *(alternativ: `Plus Jakarta Sans`)* — təmiz həndəsi görünüş.
- **İnterfeys & Mətn (Body):** `Inter` — uzun cədvəl, form və filtr siyahılarında maksimal oxunaqlılıq.
- **Texniki Dəyərlər (Mono):** `JetBrains Mono` — qiymətlər (`2,899.00 AZN`), SKU-lar (`TP-X1`), sifariş nömrələri (`HPS-20261212-...`), atribut açarları (`ram_gb`) və `VAL-*` xəta kodları üçün **`font-variant-numeric: tabular-nums`** ilə.

| Rol | Ölçü / Line-Height | Weight | Letter-Spacing |
| :--- | :--- | :---: | :--- |
| `Display / Page H1` | `32px / 40px` | `600` | `-0.025em` |
| `Section H2` | `22px / 30px` | `600` | `-0.02em` |
| `Card Title / H3` | `16px / 24px` | `600` | `-0.01em` |
| `Body Regular` | `14px / 22px` | `400` | `0` |
| `UI Control / Button` | `13px / 18px` | `500` | `0.005em` |
| `Micro Label / Badge` | `11px / 16px` | `500` | `0.04em` *(uppercase)* |

---

### 3.4 Kart Anatomiyası, Radius və Boşluq Sistemi

- **Grid & Spacing:** `8px` baza vahidi (kart daxili padding `20px–24px`, grid boşluğu `20px–24px`, konteyner maks eni `1360px`).
- **Radiuslar:** Böyük kartlar `16px` (`rounded-2xl`), düymə/input-lar `10px` (`rounded-xl`), badge/pill-lər `9999px` (`rounded-full`).
- **4 Əsas Kart Tipi:**
  1. **Storefront Product Card:**
     - Üst: `4:5` (Fashion) və ya `4:3` (adaptiv) təmiz `#F5F5F7` şəkil konteyneri, yuxarı sağda stok/kateqoriya micro-pill, aşağıda hover zamanı çıxan **Glass "Səbətə at"** düyməsi.
     - Alt: Məhsul başlığı (2 sətir clamp), maksimum 2–3 əsas dinamik atribut micro-tag-i (məs: `16 GB` · `Intel i7` və ya `M, L` · `Kətan`), sağda/aşağıda `tabular-nums` qiymət.
  2. **Admin Store Card:** Mağaza adı, mono `slug`, status nöqtəsi (`Active`/`Suspended`), aktiv konfiqurasiya versiyası (`v3 · Published`), **"Studionu Aç"** və **"Storefront-a Bax"** düymələri.
  3. **Widget Config Card (Configuration Studio):** Sürüşdürmə/sıra nömrəsi (`sortOrder`), widget-in **fərdi `displayName`-i**, tip badge-i (`range_slider`, `color_swatch`, `search`), bağlandığı atribut (`ram_gb`) və slot seçicisi (`placementSlot`).
  4. **Order Receipt / Admin Order Card:** Mono `OrderNumber`, müştəri adı/telefonu, status pill-i (`Pending`, `Confirmed`, `Completed`, `Cancelled`), `tabular-nums` ümumi məbləğ və açılan atribut snapshot siyahısı.

---

### 3.5 Yumşaq Animasiyalar və Mikro-İnteraksiyalar

- **Standart Keçid Əyrisi:** `transition: all 220ms cubic-bezier(0.22, 1, 0.36, 1)`.
- **Məhsul Kartı Hover:** Şəkil `scale(1.03)` (`320ms`), kart `-2px` yuxarı qalxır, sərhəd `rgba(10,10,11,0.18)` olur və glass quick-add yuxarı sürüşür.
- **Filter Accordion & Pill Seçimi:** Filtr qrupları yumşaq hündürlük/opacity açılışı ilə işləyir; seçilmiş pill ağdan təmiz qara fona (`#0A0A0B`) ani amma yumşaq rəng keçidi edir.
- **Cart Drawer:** Sağdan `translateX(100%) → 0` (`280ms`) + backdrop fade-in.
- **Loading States:** Çırpınan spinner-lər əvəzinə `#F5F5F7` üzərindən keçən incə monoxrom **shimmer skeleton** blokları.
- **Əlçatanlıq:** `@media (prefers-reduced-motion: reduce)` olduqda bütün transform/shimmer animasiyaları sönür.

---

## 4. Tam Səhifə və Ekran İnventarı (14 Ekran + Backend API Bağlantısı)

### A. Auth & Hesab Ekranları (3 Ekran)
1. **Login (`/login`)** — Mərkəzləşdirilmiş təmiz ağ-qara kart, email + şifrə, "Daxil ol" (`POST /api/v1/auth/login`).
2. **Register (`/register`)** — Ad, email, güclü şifrə göstəricisi (`8+ simvol, A-Z, a-z, 0-9`) (`POST /api/v1/auth/register`).
3. **Account Security (`/account/security`)** — Profil məlumatı (`GET /api/v1/auth/me`) və Şifrə Dəyişmə kartı (`POST /api/v1/auth/change-password`).

### B. Merchant Admin Studio (6 Ekran)
4. **My Stores Dashboard (`/admin/stores`)** — Mağaza kartları (`GET /api/v1/tenants/mine`) və "Yeni Mağaza Yarat" modalı (`POST /api/v1/tenants`).
5. **Store Settings (`/admin/stores/:id/settings`)** — Mağaza adını yeniləmə (`PUT /api/v1/tenants/:id`), `Active`/`Suspended` keçidi (`PATCH /api/v1/tenants/:id/status`).
6. **Visual Configuration Studio (`/admin/stores/:id/config`) — Məhsulun Ürək Ekranı:**
   - **Sol Panel:** 8 modul açarı (`products`, `categories`, `brands`, `attributes`, `filters`, `search`, `cart`, `orders`) + Dinamik Atribut yaradıcısı (`select`, `multi-select`, `range`, `boolean`, `text`, rəng hex seçicisi).
   - **Mərkəz Panel (6-Slot Placement Map):** Sistem slot qaydalarını `GET /api/v1/layout-slots`-dan oxuyub hər slotu (`header`, `top_bar`, `left_sidebar`, `right_sidebar`, `category_header`, `above_product_grid`) vizual göstərir; admin istənilən adda (`displayName`) filtr/axtarış widget-ini istənilən icazəli slota əlavə edir (tutum limiti `maxWidgets` canlı göstərilir!).
   - **Sağ / Alt Panel:** Versiya tarixçəsi dropdown-u (`GET /api/v1/tenants/:id/configs` — `Draft`, `Validated`, `Published`, `Archived`), **Draft Saxla** (`POST .../configs`), **Validasiya Et** (`POST .../validate` — bütün `VAL-*` xətalarını mono kodlarla göstərir), **Canlıya Çıxar / Publish** (`POST .../publish` — `VAL-SAFE-001` qorumalı).
7. **Categories Manager (`/admin/stores/:id/categories`)** — İyerarxik kateqoriya ağacı, aktiv/deaktiv switch-i (`GET/POST/PUT .../categories`).
8. **Products & Media Manager (`/admin/stores/:id/products`)** — Axtarışlı məhsul cədvəli + sağdan açılan **Product Editor Drawer**: seçilən kateqoriyaya uyğun dinamik atribut formaları (`GET .../attributes`) + Drag-and-Drop şəkil yükləmə zonası (`POST /api/v1/tenants/:id/media`) + Status pill-i (`Draft`, `Active`, `Archived`).
9. **Orders Management (`/admin/stores/:id/orders`)** — Status tabları (`All`, `Pending`, `Confirmed`, `Completed`, `Cancelled`), sifariş detalları drawer-i (`OrderItem.AttributesSnapshotJson` oxunaqlı badge-lər şəklində) və status düymələri (`PATCH .../orders/:orderId/status`).

### C. Dinamik 6-Slotlu Storefront (`/s/:slug`, 5 Ekran)
10. **Storefront Discovery & Catalog (`/s/:slug`):**
    - `GET /api/v1/storefront/{slug}/discovery/layout` cavabına əsasən **yalnız aktiv slotları** render edir:
      - `header`: Glass sticky üst zolaqda axtarış + maks 1 dropdown
      - `top_bar`: Üfüqi glass filtr çubuğu (`pill_select`, `color_swatch` və s.)
      - `category_header`: Kateqoriya başlığı + daxili axtarış/pill-lər
      - `left_sidebar` / `right_sidebar`: Masaüstündə `280px` panel, mobildə aşağıdan/yandan açılan **Glass Filter Drawer**
      - `above_product_grid`: Yığcam sıralama (`newest`, `price_asc`, `price_desc`, `title_asc`) + inline toggle/range
    - Bütün 7 filtr tipi dəstəklənir: `checkbox`, `radio`, `dropdown`, `range_slider` (iki başlıqlı sürüşdürücü), `toggle`, `pill_select`, `color_swatch` (real `meta.hex` dairələri).
    - Hər filtr seçimi `POST .../discovery/search` və ya URL-dostu `GET .../discovery/products?flt_*=...` sorğusu göndərir və canlı facet saylarını yeniləyir.
11. **Product Detail Page (`/s/:slug/p/:productSlug`)** — Böyük qalereya, SKU, stok vəziyyəti, dinamik atributların təmiz 2-sütunlu spesifikasiya cədvəli, miqdar seçici + "Səbətə əlavə et".
12. **Glass Slide-Over Cart Drawer** — `X-Cart-Session` ilə sinxronlaşan sağ glass panel (`GET/POST/PUT/DELETE .../cart`), canlı valyuta yekunu və "Sifarişi tamamla".
13. **Minimalist Checkout (`/s/:slug/checkout`)** — Sol: Müştəri məlumatları (Ad, Telefon, Email, Ünvan, Qeyd) + Ödəniş üsulu radio kartları (*Qapıda Ödəniş* / *Bank Köçürməsi*); Sağ: Sticky sifariş xülasəsi (`POST .../cart/checkout`).
14. **Order Confirmation & Tracking (`/s/:slug/orders` & `/s/:slug/orders/:orderNumber`)** — Checkout sonrası qəbzi göstərir; ictimai izləmə ekranında isə **Sifariş Nömrəsi + Telefon Nömrəsi** doğrulaması ilə (`GET .../orders/{orderNumber}?phone=...`) status xronologiyasını (`Pending → Confirmed → Completed`) açır.

---

## 5. UI/UX Keyfiyyət və Əlçatanlıq Qaydaları

1. **Zero Hardcoded Vertical UI:** Storefront komponentləri `"ram_gb"` və ya `"body_size"` adlarını tanımamalıdır — yalnız `filterType`, `placementSlot`, `displayName`, `unit`, `options` və `rangeBounds` əsasında render etməlidir.
2. **Backend Xəta Göstəricisi (`ProblemDetails`):** Backend-dən gələn `400/401/403/404/409/429` cavablarındakı `errors[]` (`VAL-*` kodları) Admin Studio-da birbaşa problemli atribut/filtr kartının üzərində qırmızı hairline xətt və dəqiq izahla göstərilməlidir.
3. **Kontrast & Klaviatura:** Ağ-qara elementlərdə minimum WCAG AA (`4.5:1`) kontrastı qorunmalı, bütün drawer/modal-lar `Esc` düyməsi ilə bağlanmalı, `Tab` naviqasiyası görünən focus ring (`2px solid #0A0A0B`) daşımalıdır.
