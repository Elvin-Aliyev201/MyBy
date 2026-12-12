# HPS — Bundan Sonrakı Növbəti 5 Addımın Xəritəsi (Step 6 – Step 10)

Bu yol xəritəsi `HPS_Product_Concept_Document.pdf`, [HPS_PoC_Product_Spec.md](file:///c:/Users/user/Desktop/MYBY/HPS_PoC_Product_Spec.md) (Bölmə 3: Validation Gates) və mövcud `development` (`cdb88e3`) kod bazasının auditi əsasında tərtib olunub. Məqsəd PoC backend-ini etibarlı hala gətirmək, UI qurmaq, real kiçik bizneslərlə sınaqdan keçirmək və *Early Product* mərhələsinə keçid etməkdir.

---

## Ümumi İcra Ardıcıllığı

```mermaid
flowchart LR
    S6["Step 6: Core Hardening & Consistency"] --> S7["Step 7: Automated Test Suite & CI"]
    S7 --> S8["Step 8: PoC Frontend (Admin + Storefront)"]
    S8 --> S9["Step 9: Pilot Validation & v0.1.0-poc Release"]
    S9 --> S10["Step 10: Early Product (OAuth, Cache, Media)"]
```

---

## Step 6 — Core Hardening, Atomicity & Consistency (`feature/core-hardening-and-consistency`)

- **Əsas Məqsəd:** [HPS_Gaps_And_Fixes.md](file:///c:/Users/user/Desktop/MYBY/HPS_Gaps_And_Fixes.md) sənədində aşkarlanan bütün `Critical` və `High` boşluqları bağlamaq, ölü/təkrar kodları təmizləmək.
- **Dəqiq Scope:**
  1. **Config → Catalog Tək Həqiqət Mənbəyi:** `PublishConfigVersionCommandHandler` daxilində `ICatalogAttributeSyncService` ilə konfiqurasiyadakı `attributes` siyahısını `Catalog`-dakı `ProductAttributeDefinition`-lara avtomatik sinxronizasiya etmək; `VAL-SAFE-001` qorumasını Config publish zamanı da tətbiq etmək (`DataType` dəyişməsi və ya istifadədə olan atributun silinməsinin qarşısını almaq).
  2. **Atomik Checkout & Stok Concurrency:** `Product`-a `RowVersion` (`IsRowVersion()`) əlavə etmək, `CheckoutCartCommandHandler` üçün rollback/kompensasiya (`ReleaseStockAsync`) qurmaq və `Order` `Cancelled` statusuna keçdikdə stoku geri qaytarmaq.
  3. **Səbət & İctimai Sifariş Təhlükəsizliyi:** `CartRepository`-də `ExpiresAtUtc > utcNow` yoxlamasını aktiv etmək; `OrderNumber` entropiyasını artırmaq + toqquşma retry-ı əlavə etmək; `GET /storefront/{slug}/orders/{orderNumber}` üçün ikinci doğrulama faktoru (`phone` və ya maskalanmış PII) tətbiq etmək.
  4. **Validator & Discovery Tamlığı:** `StoreConfigValidator`-da `document.StoreId == tenantId` yoxlaması; `Catalog` / `Discovery`-də `modules.products`, `modules.categories` və `Category.IsActive` yoxlamaları; `Published` konfiqurasiya üçün unikal filtered index.
  5. **Identity & API Hardening:** Refresh token reuse detection (token ailəsinin ləğvi), CORS siyasəti, `RateLimiter` (`/auth/*`, `/checkout`), `/health` endpoint-i; `HPS.BuildingBlocks.Presentation` (`ApiControllerBase`) ilə 5 dublikat controller base-i birləşdirmək və istifadəsiz `TenantResolutionMiddleware`-i təmizləmək.
- **Asılılıqlar:** Mövcud `development` (`cdb88e3`) bazası.
- **Uğur Meyarı (Done):** Bütün yeni miqrasiyalar `SQLEXPRESS`-ə tətbiq olunur; paralel checkout və invalid config ssenariləri E2E testlərdən 100% keçir; `0` warning / `0` error.

---

## Step 7 — Avtomatlaşdırılmış Test Zəmanəti & CI Pipeline (`feature/automated-test-suite-ci`)

- **Əsas Məqsəd:** PoC Step 1-də məqsədli olaraq buraxılmış test qatını qurmaq ki, bundan sonrakı bütün dəyişikliklər reqressiya riski olmadan edilsin (not: [AGENTS.md](file:///c:/Users/user/Desktop/MYBY/AGENTS.md)-dəki "NO UNIT TESTS (PoC Step 1)" qaydası bu mərhələdə rəsmi olaraq test mərhələsinə yenilənir).
- **Dəqiq Scope:**
  1. **Domain & Validation Engine Unit Testləri (`xUnit`):**
     - `StoreConfigValidator` üzrə bütün `VAL-MOD-*`, `VAL-ATTR-*`, `VAL-FLT-*`, `VAL-SRC-*`, `VAL-LAY-*`, `VAL-SAFE-001` qaydalarının 100% pozitiv/neqativ əhatəsi.
     - `AttributeValueValidator` (`Select`, `MultiSelect`, `Range`, `Boolean`, `Text`), `Order.TransitionStatus` və `Cart` valyuta/miqdar qaydaları.
  2. **End-to-End Integration Testləri (`WebApplicationFactory<Program>` + MSSQL / Testcontainers):**
     - Electronics & Fashion tam axınları, paralel stok rezervasiyası (oversell yoxlaması), sifariş ləğvi zamanı stok bərpası, refresh token rotasiyası və reuse bloklaması.
  3. **GitHub Actions CI:** Hər push və PR-da avtomatik `dotnet build HPS.slnx --no-incremental -warnaserror`, sıfır şərh yoxlaması və `dotnet test`.
- **Asılılıqlar:** Step 6.
- **Uğur Meyarı (Done):** `dotnet test` 100% yaşıl keçir; sintetik səhv konfiqurasiyaların bloklanma dəqiqliyi 100%-dir (`HPS_PoC_Product_Spec.md` Gate 2 tələbi).

---

## Step 8 — PoC Frontend: Sadə Admin Panel və Dinamik Storefront (`feature/poc-frontend-admin-storefront`)

- **Əsas Məqsəd:** `HPS_PoC_Product_Spec.md`-dəki əsas hipotezi real istifadəçilərlə yoxlamaq üçün API-nin üzərində işlək, vertical-aqnostik UI qurmaq (mürəkkəb tema dizayneri olmadan!).
- **Dəqiq Scope:**
  1. **Admin Portal (Biznes Sahibi üçün):**
     - Qeydiyyat / Giriş / Mağaza (`Tenant`) yaratma.
     - Modul açarları (`modules`), dinamik atributlar (`attributes`), fərdi adlı və slot seçilən Filtr/Axtarış (`filters`, `search`, `placementSlot`) konfiqurasiya redaktoru + real-time `Validate` xəta göstəricisi + `Publish`.
     - Kateqoriya, Məhsul (dinamik atribut forması avtomatik render olunur) və Sifariş statusu idarəetmə ekranları.
  2. **6 Slotlu Dinamik Storefront Renderer (`/s/{slug}`):**
     - `GET /api/v1/storefront/{slug}/discovery/layout` cavabına görə yalnız aktiv slotları (`header`, `top_bar`, `left_sidebar`, `right_sidebar`, `category_header`, `above_product_grid`) render edən komponent arxitekturası.
     - Hər widget tipinin dinamik renderi (`range_slider`, `checkbox`, `radio`, `dropdown`, `toggle`, `pill_select`, `color_swatch` hex rənglərlə, `search`), səbət drawer-i (`X-Cart-Session`), checkout forması və sifariş təsdiq səhifəsi.
- **Asılılıqlar:** Step 6 & Step 7.
- **Uğur Meyarı (Done):** Eyni frontend tətbiqi heç bir kod dəyişikliyi olmadan həm **Electronics** (sidebar ağırlıqlı), həm də **Fashion** (top_bar/category_header ağırlıqlı) mağazalarını düzgün render edir və real sifariş tamamlayır.

---

## Step 9 — Pilot Validasiya, Funnel Telemetriyası & `v0.1.0-poc` Release (`release/v0.1.0-poc`)

- **Əsas Məqsəd:** Konsept sənədindəki `Signup → Store Creation → Configuration → Product Setup → Publish → Real Usage` funnel-ini ölçmək və **Mərhələ 1 (PoC)**-dən **Mərhələ 2 (Early Product)**-yə keçid qərarını (`Go / Iterate / No-Go`) vermək.
- **Dəqiq Scope:**
  1. **Funnel & Performans Telemetriyası:** Qeydiyyat, mağaza yaratma, konfiqurasiya validasiya xətaları, publish, filtr/axtarış istifadəsi və sifariş tamamlama event-lərinin strukturlaşdırılmış loqlanması; PostgreSQL/MSSQL discovery p95 cavab müddətinin (`≤ 300 ms`) ölçülməsi.
  2. **Stabil Release:** `development` → `main` merge, `v0.1.0-poc` tag-ı, Docker Compose / tək-node staging deploy + HTTPS & secret konfiqurasiyası.
  3. **Pilot İcrası (4–6 Həftə):** Minimum 6–10 pilot biznes (Electronics & Fashion) ilə real sınaq və [HPS_PoC_Product_Spec.md](file:///c:/Users/user/Desktop/MYBY/HPS_PoC_Product_Spec.md) Bölmə 3-dəki 4 Validation Gate-in qiymətləndirilməsi (≥ 4–6 canlı mağaza, ≥ 12 custom-named filtr/axtarış, ≥ 25 real sifariş, ≥ 60% davam etmə istəyi).
- **Asılılıqlar:** Step 8.
- **Uğur Meyarı (Done):** 4 Validation Gate üzrə faktiki rəqəmlər toplanır və pilot rəyindən doğan **Top 3 təkrarlanan capability tələbi** təsdiqlənir.

---

## Step 10 — Early Product Hazırlığı: OAuth, Performans Keşləmə & Media (`feature/early-product-oauth-cache-media`)

- **Əsas Məqsəd:** Pilot validasiya (`GO` qərarı) təsdiqləndikdən sonra Mərhələ 2 (*Early Product*) üçün zəruri məhsul və performans imkanlarını açmaq (yenə də tələsmədən, real ehtiyaclara əsaslanaraq).
- **Dəqiq Scope:**
  1. **OAuth / External Login Aktivləşdirilməsi:** Step 1-də qurulmuş `ExternalLogin` entity-si və `IExternalAuthProvider` sərhədi üzərindən Google və Microsoft SSO girişinin qoşulması (`/api/v1/auth/external/{provider}`).
  2. **Konfiqurasiya Keşləməsi & Discovery Optimizasiyası:** `IStoreConfigReader` və `LayoutSlot` oxumalarının `IMemoryCache` (publish zamanı avtomatik invalidasiya ilə) üzərinə alınması; lazım gəldikdə multi-select atribut dəyərlərinin normallaşdırılmış indeks cədvəlinə çıxarılması.
  3. **Məhsul Media Yüklənməsi & Pilot Top-3 Capability:** Hazırda yalnız URL string kimi saxlanan `ImageUrls` üçün təhlükəsiz şəkil yükləmə/saxlama axını + Step 9 pilotundan çıxan ən çox tələb olunan 1–2 capability (məsələn, Wishlist/Reviews və ya sadə endirim/kupon).
  4. *(Opsional — Yalnız UX rəyi tələb edərsə)* **AI Natural Language Konfiqurasiya Köməkçisi:** Mövcud `StoreConfigDocument` JSON sxeminə təklif yaradan və eyni deterministik `VAL-*` Validation Engine-dən keçən məhdud assistant interfeysi.
- **Asılılıqlar:** Step 9 (`GO` qərarı).
- **Uğur Meyarı (Done):** OAuth ilə giriş, keşlənmiş discovery p95 ≤ 150 ms, real media yükləmə və pilotların istədiyi əsas capability-lərin production-ready istifadəsi.
