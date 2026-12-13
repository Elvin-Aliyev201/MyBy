# HPS — Layihənin Tam Texniki Analizi və Hazırlıq Qiymətləndirməsi

- **Analiz Tarixi:** `2026-12-12`
- **Baxılan Branch:** `development` (`cdb88e3`)
- **Mənbə Spesifikasiya:** [HPS_PoC_Product_Spec.md](file:///c:/Users/user/Desktop/MYBY/HPS_PoC_Product_Spec.md), [AGENTS.md](file:///c:/Users/user/Desktop/MYBY/AGENTS.md)
- **Mühəndis Statusu:** `24` `.NET 10` layihəsi, `323` `.cs` faylı (`0` şərh, `0` build xəbərdarlığı, `0` build xətası), `4` MSSQL sxeması (`identity`, `config`, `catalog`, `orders`), `33` OpenAPI endpoint-i, canlı E2E testlə təsdiqlənmiş Electronics + Fashion pilot axınları.

---

## 1. Ümumi Arxitektura Qiymətləndirməsi

HPS backend-i **Modular Monolith** üslubunda, hər biznes modulunun (`Identity`, `Configuration`, `Catalog`, `Discovery`, `Orders`) daxilində 4 qatlı **Clean Architecture** (`Domain`, `Application`, `Infrastructure`, `Presentation`) ilə qurulub.

### Güclü Mühəndislik Tərəfləri (Nə Düzgün Qoyulub)
1. **Modullararası Sərt İzolyasiya (Zero Cross-Module Coupling):** Biznes modulları bir-birinin `Domain` və ya `Infrastructure` layihələrinə istinad etmir. Bütün modullararası əlaqə `HPS.BuildingBlocks.Application.Abstractions` içindəki dar interfeyslərlə (`ITenantLookupService`, `IStoreConfigReader`, `IDiscoveryCatalogReader`, `ICatalogCheckoutService`) aparılır.
2. **Sıfır Vertical Hardcoding:** Kod bazasında `"electronics"`, `"fashion"` və ya hər hansı sahə adına əsaslanan `if/else` budağı yoxdur. Hər iki pilot vertical eyni kod bazası və eyni verilənlər bazası sxeması üzərindən işləyir.
3. **Özünüidarəedən CQRS + FluentValidation Pipeline:** MediatR kimi üçüncü tərəf asılılığı olmadan `Sender` (`ConcurrentDictionary` ilə keşlənmiş generic wrapper-lər) və `ValidationPipelineBehavior` istifadə olunur.
4. **Dinamik və Tip-Təhlükəsiz Atribut Saxlanması:** `ProductAttributeValue` cədvəli `ValueText`, `ValueNumber`, `ValueBoolean` və `ValueArrayJson` sütunları ilə indekslənib; bu da PoC mərhələsində Elasticsearch olmadan MSSQL üzərindən sürətli filtrasiya və facet hesablamasına imkan verir.
5. **Canlı Doğrulama:** `WINDOWS-DNNJ2DR\SQLEXPRESS` (`HpsPlatformDb`) üzərində bütün 4 miqrasiya tətbiq edilib və Scalar OpenAPI (`/scalar/v1`) ilə 33 endpoint canlı E2E sınağından uğurla keçib.

---

## 2. Modul-Modul Xüsusiyyət və Hazırlıq Matrisi

| Modul | Nə İş Görür (Real İmplementasiya) | PoC Hazırlığı | Production Hazırlığı | Əsas Güclü Cəhət | Əsas Çatışmazlıq |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **BuildingBlocks & `HPS.Api`** | In-house `ISender`, `ValidationPipelineBehavior`, `EfRepository`, `EfUnitOfWork`, `AuditableEntityInterceptor`, `GlobalExceptionMiddleware`, `CorrelationIdMiddleware`, `RequestLoggingMiddleware`, Scalar UI | **90%** | **60%** | Təmiz CQRS pipeline, RFC 7807 `ProblemDetails`, sıfır şərh & sıfır xəbərdarlıq | CORS, Rate Limiting, Health Checks yoxdur; `TenantResolutionMiddleware` ölüdür |
| **Identity** | `register`, `login`, `refresh` (SHA-256 rotasiya), `logout`, `me`; PBKDF2-SHA512 şifrə hash-i; `ExternalLogin` & `IExternalAuthProvider` OAuth sərhədi | **85%** | **55%** | Təhlükəsiz token rotasiyası, sabit vaxtlı hash müqayisəsi, OAuth sərhədi hazırdır | Revoke edilmiş token təkrar istifadəsində (token theft) ailə ləğvi yoxdur; brute-force/lockout yoxdur |
| **Configuration** | `Tenant` yaratma/siyahı, `StoreConfigVersion` (`Draft → Validated → Published → Archived`), 6 sistem `LayoutSlot` seed-i, deterministik `VAL-*` Validation Engine, ictimai `GET /storefront/{slug}/config` | **85%** | **55%** | Güclü deterministik `VAL-*` qaydaları (`dataType ↔ filterType`, slot tutumu, `color_swatch` hex) | Config `attributes` ilə Catalog atributları avtomatik sinxronizasiya olunmur (`Dual Source of Truth`) |
| **Catalog** | İyerarxik `Category` (cycle yoxlaması), `ProductAttributeDefinition` (`VAL-SAFE-001` qoruması), `Product` CRUD + status, `AttributeValueValidator`, `CatalogCheckoutService` | **80%** | **50%** | Atribut tiplərinin sərt yoxlanması, EF Core in-place atribut yeniləməsi | Stok concurrency token-i (`RowVersion`) yoxdur; `Options` silinməsi qorunmur; kateqoriya/məhsul silmə yoxdur |
| **Discovery** | Slot-driven `GET layout`, `POST search`, `GET products?flt_*` (range `16..32`, multi-select, boolean), canlı facet sayları və min/max aralıqları | **90%** | **65%** | Həqiqi vertical-aqnostik, fərdi adlandırılmış və istənilən slota yerləşən filtr/axtarış | Config JSON hər sorğuda yenidən parse olunur; böyük kataloqda multi-select `LIKE` skanı ağırlaşa bilər |
| **Orders** | `X-Cart-Session` əsaslı `Cart`/`CartItem`, `modules.cart`/`orders` qoruması, `Checkout` (`Order` + `OrderItem` snapshot), ictimai sifariş izləmə, admin status keçidləri | **70%** | **40%** | `OrderItem` tam `AttributesSnapshotJson` saxlayır, status keçidləri state-machine ilə qorunur | Cross-DbContext atomik checkout yoxdur; ləğvdə (`Cancelled`) stok qayıtmır; `ExpiresAtUtc` yoxlanmır; PII riski |

---

## 3. Hazır Olan Xüsusiyyətlərin İcmalı (Nə İşləyir?)

### A. Tam İşlək Axınlar
1. **İstifadəçi Qeydiyyatı və JWT Autentifikasiya (`/api/v1/auth/*`):**
   - Lokal qeydiyyat (`register`), giriş (`login`), access + refresh token rotasiyası (`refresh`), çıxış/ləğv (`logout`) və profil oxuma (`me`).
2. **Multi-Tenant Mağaza və Deklarativ Konfiqurasiya (`/api/v1/tenants/*`, `/api/v1/storefront/{slug}/config`):**
   - Admin bir və ya bir neçə mağaza (`Tenant`) yarada, JSON konfiqurasiyasını `Draft` kimi saxlaya, `VAL-*` mühərrikindən keçirib `Validated` edə və `Published` statusuna çıxara bilir. Köhnə dərc edilmiş versiya avtomatik `Archived` olur.
3. **Dinamik Kataloq və Atribut İdarəetməsi (`/api/v1/tenants/{tenantId}/categories|attributes|products`):**
   - Kateqoriya ağacı (çoxsəviyyəli dövr qarşısı alınmaqla), 5 tipdə atribut tərifi (`Select`, `MultiSelect`, `Range`, `Boolean`, `Text`), `VAL-SAFE-001` qoruması (istifadədə olan atributun tipini dəyişmək və ya silmək bloklanır) və məhsul dəyərlərinin tipə görə saxlanması.
4. **Custom-Named & Custom-Placed Discovery Engine (`/api/v1/storefront/{slug}/discovery/*`):**
   - Admin konfiqurasiyada verdiyi istənilən `displayName` və seçdiyi `placementSlot` (`header`, `top_bar`, `left_sidebar`, `right_sidebar`, `category_header`, `above_product_grid`) üzrə storefront layout-unu canlı facet sayları ilə birlikdə qaytarır; həm `POST search`, həm də `GET products?flt_*` üzərindən filtrasiya və axtarışı icra edir.
5. **Sessiya Səbəti və Sifariş Qəbulu (`/api/v1/storefront/{slug}/cart/*`, `/api/v1/tenants/{tenantId}/orders/*`):**
   - Anonim sessiya tokeni (`X-Cart-Session`) ilə səbətə məhsul əlavə etmə, miqdar yeniləmə, silmə, checkout zamanı məhsul məlumatlarının və atributların `OrderItem` içinə snapshot edilməsi və admin tərəfindən `Pending → Confirmed → Completed | Cancelled` status idarəetməsi.

### B. Qismən Hazır və ya Yalnız Sərhəd Kimi Qoyulan Hissələr
- **OAuth / External Login:** `AuthProvider` (`Google`, `Microsoft`), `ExternalLogin` cədvəli və `IExternalAuthProvider` interfeysi yaradılıb, lakin konkret provider implementasiyası və `/api/v1/auth/external` endpoint-ləri hələ yazılmayıb (PoC Step 1 planına uyğundur).
- **Tenant Lifecycle (`Suspend` / `Activate`) & User Suspension:** Domain metodları mövcuddur (`Tenant.Suspend()`, `User.Suspend()`), amma admin endpoint-ləri yoxdur.
- **Avtomatlaşdırılmış Testlər və Frontend:** PoC Backend Step 1–5 qaydasına uyğun olaraq unit/integration test layihəsi və Admin/Storefront UI hələ mövcud deyil.

---

## 4. Ümumi Texniki Qərar (Verdict)

Layihə **PoC mərhələsinin backend əsası kimi yüksək arxitektura keyfiyyətinə malikdir** — modul sərhədləri, vertical-aqnostik dizayn və canlı E2E işləkliyi tam sübut olunub. Lakin **real pilot istifadəçilərə (Gate 1–4) açmazdan əvvəl** `HPS_Gaps_And_Fixes.md` sənədində göstərilən **kritik məntiq və data konsistentliyi boşluqları** (xüsusilə Config→Catalog sinxronizasiyası, atomik checkout/stok concurrency və PII qoruması) bağlanmalıdır.
