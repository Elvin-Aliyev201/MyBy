# HPS (MyBy) — Gələcək Viziyon, Drag & Drop Builder və Yüksək Yük (Scale) Arxitekturası (`v1.0 GO` Yol Xəritəsi)

> **Sənəd Statusu:** Arxitektura və Məhsul Strategiyası (`v0.2.0` → `v1.0 GO`)  
> **Hədəf Auditoriya:** Qurucu / Product Architect, Senior Backend & Frontend Mühəndisləri, DevOps / SRE  
> **Əsas Məqsəd:** HPS platformasını işlək PoC/MVP mərhələsindən **100+ aktiv biznes və hər mağazada 10,000+ paralel istifadəçi** yükünə dözən, biznes sahibinin *"burada hər şey var, niyə əlavə developerə pul verim ki?"* deyəcəyi tam kommersiya **SaaS E-Commerce Engine** səviyyəsinə çıxarmaq.

---

## 1. İcra Xülasəsi və Məhsul Viziyonu ("Niyə Developerə Pul Verim ki?" Səviyyəsi)

### Hazırkı Baza (`v0.2.0` — İndiki Vəziyyət)
HPS artıq sağlam və sərt arxitektura təməli üzərində qurulub:
- **Backend:** `.NET 10` Modular Monolith + Clean Architecture + CQRS (`ISender`, `ValidationPipelineBehavior`) + MSSQL Server + `Result<T>` xəta modeli + **Zero Vertical Hardcoding**.
- **Engine & Modullar:** 17 müstəqil aktiv/deaktiv edilə bilən modul (`products`, `categories`, `brands`, `attributes`, `filters`, `search`, `cart`, `orders`, `banners`, `wishlist`, `compare`, `reviews`, `coupons`, `shipping`, `variants`, `customers`, `support`), versiyalanmış konfiqurasiya lifecycle-ı (`Draft → Validated → Published → Archived`) və deterministik `VAL-*` Validation Engine.
- **UX Ayrımı:** Gündəlik əməliyyatlar üçün **Mağaza Admin Paneli** və sayt quruluşu üçün **Vizual Studio** artıq iki ayrı iş sahəsinə bölünüb.

### Hədəf Mərhələ (`v1.0 GO` — Kommersiya SaaS)
Biznes sahibinin xüsusi proqramlaşdırma komandası tutmadan öz mağazasını tam səviyyədə qurub idarə etməsi üçün sistem 6 əsas sütun üzrə inkişaf etdirilməlidir:

| Sütun | Hazırkı Vəziyyət (`v0.2.0`) | Hədəf (`v1.0 GO`) |
| :--- | :--- | :--- |
| **Semantik Layout** | 6 sabit slot (`header`, `top_bar`, sidebar-lar) | **Tam Semantik Drag & Drop Builder** (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, PDP və Drawer-lər) |
| **Dizayn & Rənglər** | Sabit ağ/qara/boz glass tema | **Guardrailed Theme & Design Token Sistemi** (rənglər, şriftlər, qlobal kart & düymə tipləri) |
| **Sektor Uyğunluğu** | Manual Studio preseti (3 nümunə) | **Declarative Industry Blueprints** (Electronics, Fashion, Barber Shop, Cosmetics, Furniture və s.) |
| **Admin Əməliyyatları** | Əsas CRUD + sifariş statusu | **Enterprise Admin** (Analitika, RBAC, Faktura/PDF, İadələr, Ödəniş & Kuryer inteqrasiyaları, Custom Domain) |
| **Miqyaslanma (Scale)** | Tək server + birbaşa SQL Server | **100 Biznes × 10,000 İstifadəçi:** Redis `HybridCache`, Read Replicas, Meilisearch, CDN, Outbox |
| **Təhlükəsizlik & Limit** | Tək-node yaddaşda Rate Limiter | **Redis Distributed Rate Limiting**, Tenant Bulkhead, EXIF/Re-encode Media Pipeline, 2FA, Audit Log |

---

## 2. Sütun 1 — Tam Semantik Drag & Drop Vizual Qurucu (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`)

Biznes sahibi yalnız `top_bar` və ya header hissəsi ilə məhdudlaşmamalıdır — **saytın bütün semantik HTML5 hissələri** (yuxarı elan zolağı, header, naviqasiya, əsas səhifə bölmələri, məhsul detal səhifəsi, yan panellər, səbət drawer-i və footer) tam sürüşdürülə bilən (Drag & Drop) bloklar kimi qurulmalıdır. Lakin burada **ən kritik mühəndislik qaydası** budur:

> **Qızıl Qayda:** İstifadəçiyə sərbəst piksel koordinatı (`position: absolute; top: 142px; left: 317px`) **heç vaxt** verilməməlidir — əks halda istifadəçi öz saytının mobil görünüşünü dərhal dağıdacaq. Bunun əvəzinə **Semantik Zona → Section → Row/Grid → Block (Shopify OS 2.0 / Framer Grid modeli)** tətbiq edilir.

### 2.1. Bütün Semantik Bölgələr üzrə Fərdiləşdirmə Xəritəsi

| Semantik Bölgə | Vizual Qurucuda Nələri İdarə Etmək Olur? | Sürüşdürülə Bilən Bloklar (`BlockType`) |
| :--- | :--- | :--- |
| **`<header>` (Başlıq)** | `announcement_bar` + 3 elastik zona (`left`, `center`, `right`), sticky rejim, glass fon, hündürlük (`compact`, `standard`, `tall`), mobil menyu stili | `logo`, `nav_menu`, `search_bar` (inline/modal), `cart_trigger`, `wishlist_trigger`, `account_trigger`, `language_currency_switcher`, `cta_button` |
| **`<nav>` (Naviqasiya)** | Header daxili meqa-menyu, ayrıca üfüqi kateqoriya zolağı, breadcrumb yolu və mobil alt naviqasiya paneli | `mega_menu_dropdown`, `category_ribbon`, `breadcrumb_trail`, `custom_page_links`, `promo_badge_link` |
| **`<main>` (Əsas Canvas)** | **Ana Səhifə**, **Kataloq**, **Məhsul Detalı (PDP)** və **Xüsusi Səhifələr** — istənilən sayda bölmə əlavə etmə, sıralama və sütun seçimi | **Home/Kataloq:** `hero_slider`, `category_bento`, `product_carousel`, `catalog_explorer` (grid sıxlığı & sıralama), `brand_marquee`, `promo_split`, `trust_badges`, `reviews_showcase`, `faq_accordion`, `newsletter`<br>**PDP (Məhsul Səhifəsi):** `product_gallery` (grid/slider), `buy_box` (qiymət, variantlar, stok, səbət düyməsi sıralaması), `spec_tabs_or_accordion`, `size_or_usage_guide`, `related_products` |
| **`<aside>` (Yan Panellər & Drawer-lər)** | Sol/Sağ filtr panelləri (`left_sidebar`, `right_sidebar`), kampaniya kartları və **Səbət / Seçilmişlər Drawer-i** içi | `filter_group` (məs: dinamik atributlar), `sidebar_promo_banner`, `recent_viewed_widget`, `cart_free_shipping_bar`, `cart_upsell_strip`, `cart_coupon_box` |
| **`<footer>` (Alt Hissə)** | 1–4 elastik sütunlu grid layout, tünd/açıq və ya glass fon, alt müəllif hüququ zolağı | `brand_about_block`, `footer_link_column`, `contact_and_hours`, `whatsapp_social_links`, `footer_newsletter`, `payment_method_badges`, `copyright_bar` |

### 2.2. Semantik HTML5, SEO və Əlçatanlıq (Accessibility) Zəmanəti
- Biznes sahibi blokların yerini nə qədər dəyişsə də, Storefront Renderer hər bölgəni düzgün semantik teqlərlə (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`) render edir.
- Bu yanaşma Google SEO indeksləməsinin (Structured Landmarks & Schema.org) və klaviatura/ekran oxuyucu dəstəyinin pozulmasının qarşısını alır.
- **Responsiv Sütun İdarəsi:** Hər bölmədə `columnsDesktop` (1–4), `columnsTablet` (1–2), `columnsMobile` (1–2) və `visibility` (desktop-da göstər / mobildə gizlət) parametrləri JSON sxemində saxlanılır.

### 2.3. Texniki Stack və Engine İnteqrasiyası
- **Frontend Drag & Drop Kitabxanası:** `@dnd-kit/core` + `@dnd-kit/sortable` (klaviatura əlçatanlığı, touch dəstəyi, yüksək performans).
- **Redaktor Mühiti (Full-Site Visual Builder):**
  - Üst bölgə seçicisi: **`Header & Nav`** · **`Ana Səhifə (<main>)`** · **`Kataloq & Yan Panel (<aside>)`** · **`Məhsul Səhifəsi (PDP)`** · **`Footer (<footer>)`** · **`Səbət Drawer`**
  - Sol panel: Seçilmiş semantik bölgəyə uyğun Blok Kitabxanası & Layer Tree (Səhifə Ağacı)
  - Mərkəz: **Canlı İnteraktiv Canvas** (`Desktop 1440px` / `Tablet 768px` / `Mobile 390px` ölçülərində anında keçid)
  - Sağ panel: Seçilmiş blokun Properties Inspector-u
  - **Command Stack (Undo / Redo):** `Ctrl+Z` / `Ctrl+Y` dəstəyi ilə 50 addımlıq əməliyyat tarixçəsi.
- **Backend ilə Əlaqə (Sıfır Kırılma):** Bütün sürüklə-burax dəyişiklikləri yenə də **Declarative JSON (`StoreConfigDocument v2.0`)** formatında `StoreConfigVersion` cədvəlinə yazılır və backend `StoreConfigValidator` (`VAL-LAY-*` qaydaları) tərəfindən hər semantik zona üçün limit/uyğunluq baxımından yoxlanılır.

---

## 3. Sütun 2 — Guardrailed Theme & Design Token Sistemi

İstifadəçi mağazasının rənglərini, şriftlərini, kart və düymə görünüşünü tam dəyişə bilməlidir — **amma dizayn bütövlüyü qorunmaq şərti ilə**.

### 3.1. Qlobal Tutarlılıq Qaydası ("Birini Dəyiş — Hamısı Dəyişsin")
Əgər biznes sahibi məhsul kartının stilini (`bordered`, `elevated`, `glass`, `minimal`) və ya əsas düymə formasını (`pill`, `sharp`, `soft`) dəyişərsə, fərdi elementləri bir-bir redaktə etməyə ehtiyac qalmamalıdır — **bütün saytdakı kartlar, düymələr və başlıqlar avtomatik olaraq həmin token-ə keçməlidir**.

### 3.2. Declarative `theme` JSON Sxem Nümunəsi

```json
{
  "theme": {
    "presetId": "obsidian-glass",
    "colors": {
      "background": "#FAFAFA",
      "surface": "#FFFFFF",
      "surfaceGlass": "rgba(255, 255, 255, 0.72)",
      "primary": "#111827",
      "onPrimary": "#FFFFFF",
      "accent": "#2563EB",
      "textPrimary": "#0F172A",
      "textSecondary": "#475569",
      "border": "#E2E8F0"
    },
    "typography": {
      "headingFont": "Plus Jakarta Sans",
      "bodyFont": "Inter",
      "monoFont": "JetBrains Mono",
      "scale": "standard"
    },
    "components": {
      "cardStyle": "glass_elevated",
      "cardRadius": "16px",
      "cardImageRatio": "4:5",
      "buttonVariant": "pill",
      "buttonHoverEffect": "lift",
      "badgeStyle": "soft_pill"
    },
    "effects": {
      "enableGlassmorphism": true,
      "blurIntensity": "16px"
    }
  }
}
```

### 3.3. Texniki Tətbiq və Sərhədlər (Guardrails)
1. **Runtime CSS Custom Properties:** Storefront yüklənəndə `theme` obyekti root elementə `--hps-bg`, `--hps-primary`, `--hps-radius-card`, `--hps-font-heading` kimi CSS dəyişənləri olaraq tətbiq olunur. Əlavə CSS faylı compile etməyə ehtiyac qalmır; dəyişiklik **< 1ms** ərzində bütün səhifəyə yayılır.
2. **Kurasiya Olunmuş Şrift Cütlükləri (`ə, ö, ü, ğ, ş, ç, ı` Dəstəyi):** İstifadəçiyə ixtiyari zəif şrift yükləmək əvəzinə, **Azərbaycan əlifbasını 100% dəstəkləyən** 10–12 peşəkar font cütlüyü təqdim olunur (məsələn: *Plus Jakarta Sans + Inter*, *Playfair Display + DM Sans* lüks/moda üçün, *Space Grotesk + IBM Plex Sans* elektronika/tech üçün, *Outfit + Noto Sans* universal).
3. **Kart və Düymə Tipləri Kitabxanası:**
   - **Kart Variantları:** `flat_minimal`, `clean_bordered`, `soft_shadow`, `frosted_glass`, `editorial_overlay`
   - **Düymə Tipləri:** `solid_sharp`, `solid_rounded`, `pill_filled`, `outline_minimal`, `glass_button`
4. **Avtomatik Kontrast Qoruması (`VAL-THM-001`):** İstifadəçi məsələn ağ fon (`#FFFFFF`) üzərində açıq sarı mətn (`#FEF08A`) seçərsə, **Validation Engine** `WCAG AA` kontrast nisbətini (`>= 4.5:1`) yoxlayır — ya xəbərdarlıqla bloklayır, ya da `onPrimary` / `textPrimary` rəngini avtomatik oxunaqlı tonda təklif edir.

---

## 4. Sütun 3 — Vertical-Agnostic Core üzərində Sektor Blueprint Sistemi

**Mütləq Arxitektura Qaydası (`AGENTS.md`):** Backend C# kodunda `if (store.Type == "BarberShop")` və ya `switch (vertical)` kimi heç bir sərt kodlaşdırma (hardcoding) **olmayacaq**. Bütün sektor fərqləri **Declarative Industry Blueprints + Ümumi Engine Qabiliyyətləri** ilə həll edilir.

### 4.1. Onboarding Zamanı Sektor Seçimi (`Industry Blueprint`)
Biznes sahibi yeni mağaza yaradanda birbaşa sıfırdan başlamaq əvəzinə sektorunu seçir:

1. **Elektronika & Texnologiya (Electronics)**
   - **Aktiv Modullar:** `attributes`, `filters`, `search`, `compare`, `variants`, `reviews`, `brands`, `shipping`, `support`
   - **Standart Atributlar:** `ram_gb` (range/select), `storage_gb` (select), `processor` (select), `screen_size_inch` (range), `warranty_months` (select)
   - **Layout & Tema:** Sol sidebar filtr xəritəsi, texniki müqayisə masası (`compare`) aktiv, `Space Grotesk` + yüksək informasiyalı kartlar.
2. **Moda & Geyim (Fashion / Apparel)**
   - **Aktiv Modullar:** `variants` (Rəng × Ölçü 2D matrisa), `wishlist`, `coupons`, `banners`, `reviews`, `brands`, `customers`
   - **Standart Atributlar:** `size` (XS–XXL multi-select), `color` (`color_swatch` rəng nöqtələri), `material` (Pambıq, Yun, İpək), `season` (Yaz/Yay, Payız/Qış), `fit` (Slim, Regular, Oversize)
   - **Layout & Tema:** Üst bar (`top_bar`) + Kateqoriya başlığı (`category_header`), 4:5 portret kartlar, `Playfair Display` şrifti.
3. **Barber Shop & Kişi Baxım Məhsulları (Barber & Grooming Supplies)**
   - **Aktiv Modullar:** `products`, `categories`, `brands`, `variants` (həcm: `50ml`, `100ml`, `250ml`), `reviews`, `coupons`, `shipping`, `support`
   - **Standart Atributlar:** `hair_type` (Quru, Yağlı, Normal, Buruq), `hold_strength` (Yüngül, Orta, Güclü — `pill_select`), `finish_type` (Mat, Parlaq, Təbii), `scent_notes` (Sidr, Berqamot, Mentol), `volume_ml` (`select`), `usage_area` (Saç, Saqqal, Bığ, Dəri)
   - **Layout & Tema:** Tünd/Qızılı və ya Monoxrom editorial tema, sağ/üst filtr paneli, sürətli yenidən sifariş ("Daimi istifadə").
4. **Kosmetika & Parfümeriya / Mebel & Ev Dekoru / Boş Şablon (Blank):** Eyni JSON blueprint mexanizmi ilə dərhal əlavə olunur — kod yazmadan yalnız yeni JSON blueprint faylı əlavə etməklə!

### 4.2. Sektorları Gücləndirən Ümumi Backend Qabiliyyətləri (Generic Capabilities)
Sektorların fərqli ehtiyaclarını qarşılamaq üçün backend-də **universal komponentlər** qurulur (hansı mağaza istəsə modul kimi açır):
- **2D Variant Matrisası (`Option1 × Option2`):** Fashion-da `Rəng × Ölçü`, Barber-də `Ətir × Həcm`, Elektronikada `RAM × Rəng` — eyni universal `ProductOptionAxis` + `ProductVariant` strukturu.
- **Bələdçi / Spesifikasiya Cədvəli (`RichGuideJson`):** Fashion üçün *"Ölçü Cədvəli (sm)"*, Elektronika üçün *"Texniki Müqayisə"*, Barber/Kosmetika üçün *"Tərkib və İstifadə Qaydası"*.
- **Qarışıq Paketlər / Bundle Dəstəyi:** *"Saqqal Baxım Dəsti (Yağ + Şampun + Daraq)"* və ya *"Noutbuk + Çanta + Siçan"* — hamısı eyni `ProductBundle` mexanizmi.
- **Təkrar Sifariş & Stok Bildirişi ("Stoka gələndə xəbər ver"):** İstənilən sektorda bitən məhsul üçün email/WhatsApp xəbərdarlığı.

---

## 5. Sütun 4 — Enterprise Admin Panel & Real E-Commerce (GO İterasiyası)

*"Niyə developerə pul verim ki?"* hissini vermək üçün Mağaza Admin Paneli aşağıdakı real biznes alətləri ilə tamamlanmalıdır:

1. **Real-Time Analitika & Hesabat Paneli (Dashboard):**
   - Gündəlik/həftəlik/aylıq **Gəlir (Revenue)**, **Sifariş sayı**, **Orta Səbət Dəyəri (AOV)**, **Konversiya nisbəti**, **Ən çox satılan məhsullar** və **Azalan stok xəbərdarlıqları** (Low Stock Alerts).
2. **Sifariş İdarəetməsinin Dərinləşdirilməsi:**
   - **Bulk Operations:** Çoxlu sifariş seçib statusunu kütləvi yeniləmək.
   - **PDF Faktura / Çek Çapı:** Azərbaycanca avtomatik generasiya olunan qaimə/faktura (`QuestPDF`).
   - **İadə və Geri Ödəniş (Returns / RMA):** Sifarişin tam və ya qismən iadə edilməsi və stokun avtomatik geri bərpası.
3. **Çox-İstifadəçili Mağaza İdarəetməsi (Tenant RBAC + Audit Log):**
   - Hər mağazaya komanda üzvü dəvət etmək: `Owner` (tam hüquq), `StoreManager` (kataloq + kampaniyalar), `OrderOperator` (yalnız sifariş emalı), `ContentEditor` (Studio dizaynı).
   - **Audit Log:** *"Kim, nə vaxt məhsulun qiymətini dəyişdi və ya v5 konfiqurasiyasını yayımladı?"* — dəyişməz tarixçə.
4. **Bildiriş Mühərriki (Notification Engine):**
   - Sifariş yarandıqda / status dəyişdikdə avtomatik **Email**, **SMS**, **WhatsApp Business API** və ya mağaza sahibinə **Telegram Bot** bildirişi.
5. **Ödəniş və Çatdırılma Plugin İnterfeysləri (`IPaymentGateway`, `IShippingProvider`):**
   - **Ödəniş Şlüzləri:** Nağd / Qapıda ödənişə əlavə olaraq Azərbaycan bank kartları üçün adapterlər (`Kapital Bank / Birbank`, `PASHA Bank`, `Epoint`, `Payriff`, `Stripe`) — *Clean Architecture* adapter pattern-i ilə əsas biznes məntiqindən tam izolyasiya olunmuş.
   - **Kuryer API Adapterləri:** Kuryer sifarişi və avtomatik tracking kodu alma (`Azerpost`, lokal kuryer xidmətləri).
6. **Xüsusi Domen (Custom Domain + Auto SSL):**
   - Mağazanın `/s/baku-tech-studio` əvəzinə öz `https://bakutech.az` domenində açılması (CNAME doğrulaması + Cloudflare for SaaS / Caddy ilə avtomatik SSL sertifikatı).
7. **SaaS Abunəlik & Kvotlar (Billing Plans):**
   - `Starter`, `Growth`, `Pro` paketləri — məhsul limiti, komanda üzvü sayı, custom domain və analitika modullarının abunə planına görə avtomatik idarəsi.

---

## 6. Sütun 5 — Yüksək Yük və Miqyaslanma Arxitekturası (100 Biznes × 10,000 İstifadəçi)

### 6.1. Yük Hesablaması (Capacity Planning)
- **100 aktiv mağaza × 10,000 istifadəçi** = ümumilikdə **~1,000,000 paralel/aktiv istifadəçi sessiyası**.
- Tipik e-commerce trafik profili: **95% Oxuma (Read)** (vitrini açmaq, kateqoriya/filtr gəzmək, məhsula baxmaq) və **5% Yazma (Write)** (səbətə atmaq, sifariş vermək, rəy yazmaq).
- **Təxmini Pik Yük:**
  - Read: **5,000 – 20,000 RPS** (saniyədə sorğu)
  - Write (Checkout / Cart): **200 – 1,000 RPS** (kampaniya/endirim anlarında tək bir mağazada birdən-birə pik ola bilər).

> **Əsas Mühəndislik Qərarı:** Bu yük üçün mikroservislərə bölünməyə **tələsməyin**. Düzgün dizayn edilmiş **Stateless Modular Monolith Cluster + Redis + SQL Read Replica + CDN + Search Index** bu yükü daha az əməliyyat mürəkkəbliyi və 2–3x aşağı gecikmə (latency) ilə rahatlıqla daşıyır.

### 6.2. Hədəf Sistem Arxitekturası

```mermaid
flowchart TD
    Users["100x10,000 İstifadəçilər & Adminlər"] --> CDN["Cloudflare CDN / WAF\n(Statik Fayllar, Edge Cache, DDoS Qorunması)"]
    CDN --> LB["Load Balancer (NGINX / YARP / Cloud ALB)"]
    LB --> API1["HPS.Api Node 1 (Stateless .NET 10)"]
    LB --> API2["HPS.Api Node 2 (Stateless .NET 10)"]
    LB --> APIN["HPS.Api Node N (Auto-Scale)"]

    API1 --> Redis["Redis Cluster\n(HybridCache L2, Distributed Rate Limit, Cart Session)"]
    API2 --> Redis
    APIN --> Redis

    API1 --> Search["Meilisearch / Typesense\n(Tenant-izolyasiyalı Fasetli Axtarış & Filtr)"]
    API1 --> SqlPrimary[("SQL Server Primary\n(Yalnız Commands / Writes + Atomic Stock)")]
    API1 --> SqlReplica[("SQL Server Read Replicas\n(Queries / Analytics)")]

    SqlPrimary --> Outbox["Transactional Outbox Worker"]
    Outbox --> Search
    Outbox --> Notify["Bildirişlər & Email/WhatsApp/Telegram Worker"]
    CDN --> Media["Object Storage (S3 / Cloudflare R2)\n(WebP Şəkillər, Bannerlər)"]
```

### 6.3. Redis Keşləmə Strategiyası (Sürət və Verilənlər Bazası Qoruması)
Bütün storefront sorğularının 90%-dən çoxu **SQL Server-ə dəymədən** Redis-dən `< 3 ms` ərzində cavab almalıdır:

| Keş Açarı (Key Pattern) | Məzmun | TTL | İnvalidasiya (Təmizləmə) Qaydası |
| :--- | :--- | :--- | :--- |
| `hps:v1:tenant:{slug}:meta` | Tenant ID, status, valyuta, custom domain | `15 dəq` | Tenant settings yenilənəndə `DEL` |
| `hps:v1:tenant:{id}:config:active` | Yayımlanmış `StoreConfigDocument` (layout, theme, modullar) | `30 dəq` | Yeni versiya `Publish` olanda dərhal yenilənir |
| `hps:v1:tenant:{id}:catalog:v{ver}:q:{hash}` | Filtr/sıralama sorğu nəticəsi (versiya stamp-li açar) | `5 dəq` | Məhsul/kateqoriya dəyişəndə `catalog:ver` `INCR` edilir (O(1) invalidasiya!) |
| `hps:v1:tenant:{id}:product:{slug}` | Məhsul detalı + variantlar + orta reytinq | `10 dəq` | Məhsul/stok/rəy dəyişəndə `DEL` |
| `hps:v1:cart:{tenantId}:{sessionId}` | Aktiv səbət state-i (yüksək sürətli oxu/yazı) | `7 gün` | Checkout zamanı SQL-ə immutable Order kimi yazılır |

**Kritik Problem Həlli — Cache Stampede (Thundering Herd):**
Əgər 10,000 nəfər eyni anda bir mağazaya girəndə `config:active` TTL-i bitsə, hamısı birdən SQL Server-ə hücum edər.
- **Həll:** .NET 9/10-un rəsmi **`HybridCache`** (L1 in-memory + L2 Redis) mexanizmi istifadə olunur. `HybridCache` daxilində **Single-Flight (Stampede Protection)** var: eyni açar üçün 10,000 paralel sorğu gəlsə belə, yalnız **1 sorğu** bazadan oxuyub keşə yazır, qalan 9,999 sorğu həmin nəticəni paylaşır. Əlavə olaraq TTL-lərə `±15%` təsadüfi jitter əlavə edilir.

### 6.4. Verilənlər Bazası, Paralel Sorğular və Rəqabət (Concurrency) Həlli
1. **CQRS Read / Write Ayrımı:**
   - Bütün `ICommand` (sifariş yaratma, stok azaltma, məhsul əlavəsi) əməliyyatları **SQL Primary**-yə gedir.
   - Bütün `IQuery` (analitika, admin siyahıları, cache-miss sorğular) əməliyyatları **Read Replica**-lara yönləndirilir (`ApplicationIntent=ReadOnly`).
2. **Mütləq Kompozit İndekslər:** Bütün sorğular multi-tenant olduğu üçün hər cədvəldə aparıcı sütun `TenantId` olmalıdır (məsələn: `(TenantId, Status, CategoryId)`, `(TenantId, Slug)` UNIQUE, `(TenantId, OrderNumber)`).
3. **Eyni Anda Sonuncu Məhsulu Alan 500 İstifadəçi (Overselling Qorunması):**
   - Hazırda `ProductVariant` və `Coupon` üçün atomik SQL yeniləməsi artıq mövcuddur (`WHERE Id = @Id AND StockQuantity >= @Qty`).
   - Eyni atomik pattern **Checkout zamanı məhsulun öz stoku** üçün də saxlanılır, plus yüksək yüklü kampaniyalarda **Redis `DECRBY` Soft Reservation** (10 dəqiqəlik səbət/checkout kilidi) əlavə edilə bilər.
4. **Idempotency-Key Qorunması:** Mobil şəbəkə zəif olanda istifadəçi "Sifarişi Təsdiqlə" düyməsinə 3 dəfə basarsa, 3 sifariş yaranmaması üçün `POST /orders` sorğusunda `Idempotency-Key` header-i Redis-də kilidlənir (`SETNX`) və eyni cavab qaytarılır.
5. **Transactional Outbox Pattern:** Sifariş veriləndə email göndərmək, WhatsApp mesajı atmaq və Meilisearch indeksini yeniləmək HTTP sorğusu içində **edilməməlidir**. Sifariş SQL tranzaksiyasında `OutboxMessages` cədvəlinə yazılır, arxa plan worker-i isə asinxron icra edir. Nəticə: Checkout cavab müddəti sabit `< 80 ms` qalır.
6. **Noisy Neighbor (Səs-Küylü Qonşu) İzolyasiyası:** Bir mağaza Böyük Endirim ("Black Friday") edib 10,000 sorğu qəbul edəndə digər 99 mağazanın saytı yavaşlamamalıdır:
   - Hər tenant üçün ayrıca **Bulkhead (concurrency limit)** və Redis rate-limit kvotası tətbiq olunur.
   - Axtarış/Filtr sorğuları böyük kataloqlarda SQL `LIKE '%...%'` əvəzinə **Meilisearch / Typesense**-dən icra olunur.
   - SQL Server-də **Connection Pooling** tənzimlənir və sorğu timeout-ları (məsələn, 5 saniyə) qoyulur.

---

## 7. Sütun 6 — Təhlükəsizlik, Distributed Rate Limiting və Multi-Tenant İzolyasiya

### 7.1. Multi-Tenant Data İzolyasiyası (Sıfır Məlumat Sızması)
- **EF Core Global Query Filters:** Hər tenant-a aid entity (`Product`, `Order`, `Category`, `Customer`, `Coupon`, `Review`) səviyyəsində avtomatik `HasQueryFilter(e => e.TenantId == _tenantContext.TenantId)` tətbiq olunur. Developer `Where(x => x.TenantId == ...)` yazmağı unudarsa belə, başqa mağazanın məlumatı **heç vaxt** qayıtmır.
- **Admin vs Storefront Auth Ayrılığı:** Mağaza müştərisinin sessiya tokeni (`X-Customer-Token`) Admin JWT-sindən tam ayrıdır və yalnız `StoreCustomerId` ilə scopelanır.

### 7.2. 3-Səviyyəli Redis Distributed Rate Limiting
Çoxlu API node-u (`Node 1..N`) işlədikdə tək serverin RAM-ındakı `RateLimiter` artıq kifayət etmir — hücumçu Load Balancer üzərindən fərqli serverlərə düşərək limiti aşa bilər. Buna görə **Redis Sliding Window / Token Bucket** tətbiq edilir:

| Səviyyə | Kimə / Nəyə Tətbiq Olunur | Limit Nümunəsi | Məqsəd |
| :--- | :--- | :--- | :--- |
| **1. Edge / IP WAF (Cloudflare)** | Qlobal IP / Bot trafiki | Şübhəli IP-lərə Challenge / Block | DDoS və L7 flood hücumlarını API-yə çatmadan kəsmək |
| **2. Per-Tenant Plan Kvotası** | Hər mağazanın ümumi API trafiki | `Starter`: 100 RPS · `Growth`: 500 RPS · `Pro`: 2,000 RPS | Bir mağazanın digər 99 mağazanı çökdürməsinin (Noisy Neighbor) qarşısını almaq |
| **3. Endpoint Risk Səviyyələri** | Həssas əməliyyatlar | `/auth/login`, `/customers/login`: **5 sorğu/dəq (IP+Email)**<br>`/coupons/validate`: **10 sorğu/dəq**<br>`/orders` (checkout): **10 sorğu/dəq**<br>`/storefront/discover`: **120 sorğu/dəq** | Brute-force, kupon skan etmə, saxta sifariş spam-i və scraping-in qarşısını almaq |

### 7.3. Drag & Drop Builder və Media Təhlükəsizliyi
- **Zero Raw HTML / Script Execution:** Vizual Builder-dən gələn bütün mətnlər, rənglər, şriftlər və bloklar yalnız **icazə verilmiş whitelist sxemi** ilə qəbul edilir. `<script>`, inline `onclick` və `javascript:` URL-ləri həm backend (`VAL-SAFE-001`), həm də frontend (`safeUrl.ts`) tərəfindən rədd edilir.
- **Content-Security-Policy (CSP) & HTTP Başlıqları:** Bütün cavablarda sərt `CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` başlıqları məcburi olur.
- **Təhlükəsiz Media Pipeline (S3 / R2):**
  - Şəkillər API serverinin diskində saxlanılmır (**Stateless serverlər** üçün mütləqdir!).
  - Upload zamanı magic-byte yoxlaması + şəkil yenidən emalı (**Re-encoding to WebP + EXIF metadata silinməsi** via `ImageSharp`) tətbiq olunur ki, şəklin içinə gizlədilmiş zərərli payload tam məhv edilsin.

### 7.4. Autentifikasiya və Əməliyyat Təhlükəsizliyi
- Qısa ömürlü JWT (`15 dəq`) + SHA-256 hash-lənmiş rotating Refresh Token.
- Mağaza sahibləri və adminlər üçün **2FA / TOTP** (Google Authenticator).
- **Secrets Management:** Production-da `.env` faylları əvəzinə `Azure Key Vault` / `AWS Secrets Manager` istifadə olunur; sirrlər heç vaxt log-a və ya Git-ə düşmür.

---

## 8. Sütun 7 — Platform SuperAdmin Paneli (HPS Komandası və Control Plane)

Mağaza sahiblərinin idarəetmə panelindən tam izolyasiya olunmuş, yalnız HPS komandasının platformanı idarə etməsi üçün nəzərdə tutulan **Platform Control Plane** qatıdır.

### 8.1. Rol, İzolyasiya və Təhlükəsizlik Sərhədi
- **Ayrı Rollar (`Identity`):** `SuperAdmin` (tam platforma idarəetməsi) və `PlatformSupport` (yalnız oxuma + dəstək əməliyyatları). Standart `Merchant` / `StoreStaff` hesabları bu endpoint-lərə qətiyyən buraxılmır.
- **Sərt API və Route İzolyasiyası:** Backend-də ayrıca `/api/v1/superadmin/*` prefiksi (`[Authorize(Roles = "SuperAdmin,PlatformSupport")]`), frontend-də isə ayrı `/superadmin/*` shell və naviqasiyası.
- **Dəyişdirilməz Platform Audit Log:** Hər kritik SuperAdmin əməliyyatı (mağaza bloklama, plan dəyişmə, limit artırma, impersonation, feature flag açma) `ActorUserId`, `TargetTenantId`, `Action`, `Reason`, `IpAddress` və `CreatedAtUtc` sahələri ilə silinməz audit cədvəlinə yazılır.

### 8.2. SuperAdmin Əsas İmkanları
| Bölmə | Funksionallıq | Biznes / Əməliyyat Məqsədi |
| :--- | :--- | :--- |
| **Tenant Registry** | Bütün mağazaların siyahısı, axtarışı, statusu (`Active`, `Suspended`, `Draft`), aktiv konfiqurasiya versiyası, məhsul/sifariş sayı və 1 kliklə `Suspend` / bərpa | Ödəniş gecikdikdə və ya sui-istifadə zamanı mağazanı dərhal dayandırmaq |
| **Audited Impersonation** | Şifrə soruşmadan müştəri dəstəyi üçün mağaza admin panelinə **vaxt limitli (15 dəq) + audit log-lu** giriş ("Mağaza sahibi kimi bax") | Müştərinin qarşılaşdığı `VAL-*` və ya kataloq problemini saniyələr içində araşdırmaq |
| **Planlar və Kvotlar** | `Starter`, `Pro`, `Enterprise` planları; mağaza sayı, məhsul limiti, aktiv modul icazələri, media/sifariş kvotası, sınaq müddəti (`Trial`) və faktura tarixçəsi | SaaS aylıq abunəlik gəlirini və resurs istifadəsini avtomatik idarə etmək |
| **Qlobal Telemetriya** | Platforma üzrə ümumi dövriyyə (GMV), aktiv mağaza artımı, gündəlik sifariş, API p95 gecikmələri, `4xx`/`5xx` və top `VAL-*` konfiqurasiya xətaları | Sistem sağlamlığını, böyüməni və darboğazları real vaxtda görmək |
| **Blueprint & Feature Flags** | Sektor şablonlarının (`Industry Blueprint`), rəsmi tema presetlərinin və eksperimental funksiyaların (`Feature Flag`) seçilmiş pilot mağazalara açılması | Yeni funksiyaları əvvəlcə 5–10 pilot mağazada təhlükəsiz test etmək |

---

## 9. Mərhələli İcra Yol Xəritəsi (`v1.0 GO` — 5 Faza)

Hər fazaya keçid **dəqiq ölçülə bilən Hazırlıq Qapısı (Readiness Gate)** ilə bağlanmalıdır:

| Faza | Adı və Fokus | Əsas Çıxarışlar (Deliverables) | Keçid Şərti (Gate) |
| :--- | :--- | :--- | :--- |
| **Faza 1** | **Design Tokens & Sektor Blueprint-ləri** | `theme` JSON sxemi + runtime CSS variables + `VAL-THM-001` kontrast yoxlaması + 5 sektor Blueprint-i (*Electronics, Fashion, Barber Shop, Cosmetics, Furniture*) | Hər 5 sektor 1 kliklə tam işlək vitrin qurur, tema dəyişəndə bütün kart/düymələr yenilənir |
| **Faza 2** | **Tam Semantik Drag & Drop Builder (`v2.0`)** | `<header>`, `<nav>`, `<main>` (Home/Kataloq/PDP), `<aside>` (Sidebar/Drawer) və `<footer>` bölgələri üçün `@dnd-kit` Builder + Undo/Redo + Mobile/Desktop ön izləmə + `StoreConfigDocument v2.0` | Biznes sahibi kod yazmadan saytının bütün semantik hissələrini 10 dəqiqəyə tam fərdiləşdirir |
| **Faza 3** | **Enterprise Admin, SuperAdmin v1 & Ödəniş/Kuryer** | Analitika Dashboard + Tenant RBAC + Audit Log + PDF Faktura + İadələr + `IPaymentGateway` (lokal bank/Epoint) + Bildiriş Worker (WhatsApp/Email/Telegram) + **SuperAdmin Control Plane v1** (`/superadmin`, Tenant siyahısı, `Suspend`/bərpa, Platform Audit Log, Audited Impersonation) | Real mağaza ödəniş alıb, faktura çıxarıb, sifarişi sonlandıra bilir; HPS komandası bütün mağazaları mərkəzdən idarə edir |
| **Faza 4** | **Scale İnfrastrukturu (Redis + Search + Storage)** | `.NET HybridCache` (Redis) + Distributed Rate Limiter + S3/R2 Media + Meilisearch inteqrasiyası + Read Replica routing + `Outbox` Worker | API tam stateless olur; 2+ node arxasında səbət/keş/rate-limit sinxron işləyir |
| **Faza 5** | **Custom Domain, Abunəlik, SuperAdmin v2 & Load Test (`GO`)** | Custom Domain + Avtomatik SSL + SaaS Plan Kvotları + **SuperAdmin v2** (Plan/kvot idarəetməsi, qlobal GMV/sağlamlıq telemetriyası, Blueprint & Feature Flags) + **`k6` Stress Testi (100 tenant × paralel trafik)** + Təhlükəsizlik Pen-Testi | p95 Read `< 80 ms`, p95 Checkout `< 250 ms`, 0 overselling, **0 Critical/High boşluq → GO!** |

---

## 10. Ehtiyatlı Olmalı Yerler və Risk Matrisi

| # | Risk / Tələ | Səbəbi və Təsiri | Arxitektura Həlli |
| :--- | :--- | :--- | :--- |
| 1 | **Builder Xaosu (Sınmış Responsiv Dizayn)** | Sərbəst piksel yerləşdirməsi və ya məhdudiyyətsiz HTML icazəsi verilərsə mağaza mobildə dağılar | Yalnız Grid/Section/Block modeli; sıfır raw HTML/CSS; avtomatik `VAL-THM-001` kontrast yoxlaması |
| 2 | **Cache Stale & Stampede** | Yayımlanan konfiqurasiya köhnə qalar və ya TTL bitəndə 10,000 sorğu SQL-i çökdürər | `HybridCache` single-flight locking + versiyalanmış keş açarları + Publish/Update event-lərində dərhal invalidasiya |
| 3 | **Noisy Neighbor (Flash Sale Effekti)** | 1 mağazada böyük endirim zamanı 10,000 nəfər girərək digər 99 mağazanı yavaşladar | Per-tenant Redis rate limit + bulkhead + Read Replica + Meilisearch (SQL `LIKE` qadağandır!) |
| 4 | **Paralel Checkout-da Overselling / İkiqat Sifariş** | Son 1 məhsula 50 nəfər eyni anda basar və ya zəif internetdə checkout 2 dəfə gedər | Atomik `WHERE Stock >= Qty` SQL yeniləməsi + `RowVersion` + Redis `Idempotency-Key` |
| 5 | **Stateless Qaydasının Pozulması** | Şəkillər yerli diskə (`wwwroot`) və ya rate-limit RAM-a yazılsa 2-ci server qoşulanda sistem pozular | Faza 4-də bütün media S3/R2-yə, bütün sessiya/keş/limit Redis-ə köçürülür |
| 6 | **Erkən Mikroservis Tələsi** | 100 biznes üçün əvvəlcədən 10 mikroservisə bölmək development sürətini 3x öldürər | **Modular Monolith** sərhədləri qorunur; yalnız ağır hissələr (Outbox Worker, Search) ayrı proses kimi scale edilir |

---

> **Növbəti Təklif:** Bu sənəd `v1.0 GO` üçün tam yol xəritəsidir. İstədiyiniz zaman **Faza 1** (Guardrailed Theme & Sektor Blueprint-ləri) və ya **Faza 2** (Tam Semantik Drag & Drop Builder) üzrə konkret tətbiq planına keçə bilərik.
