# HPS — Kod Boşluqları, Zəif Hissələr, Lazımsız Kodlar və Təkrarlanmama Qaydaları

Bu sənəd `development` (`cdb88e3`) branch-i üzərində aparılan **senior code review & test auditinin** nəticələrini toplayır. Sənəddə kod nümunəsi verilmir — hər tapıntı dəqiq fayl/sətir sübutu, təsiri və düzəliş istiqaməti ilə təsvir olunur.

---

## Bölmə 1: Kritik və Yüksək Prioritetli Məntiq / Konsistentlik / Təhlükəsizlik Boşluqları

### 1. `[CRITICAL]` Config JSON Atributları vs Catalog `ProductAttributeDefinitions` — İki Müstəqil Həqiqət Mənbəyi (`Dual Source of Truth`)
- **Sübut:**
  - `HPS_PoC_Product_Spec.md` (Bölmə 1.3) tələb edir ki, konfiqurasiya dərc edildikdə (*Publish*) `ProductAttributeDefinition` cədvəli sinxronizasiya olunsun.
  - Real kodda `PublishConfigVersionCommandHandler.cs:24-88` yalnız `StoreConfigVersion` və `Tenant.ActiveConfigVersionId`-ni yeniləyir — `Catalog` moduluna heç bir atribut sinxronizasiya komandası və ya domain hadisəsi göndərmir.
  - Eyni zamanda, `DiscoveryCatalogReader.cs:224-229` filtrlənən atribut açarını `CatalogDbContext.ProductAttributeDefinitions` cədvəlində axtarır; əgər açar `Config`-də varsa, amma `Catalog`-da yaradılmayıbsa, sorğu səssizcə **boş nəticə** (`query.Where(_ => false)`) qaytarır.
- **Təsir:** Mağaza sahibi eyni atributları iki ayrı yerdə (həm Config JSON-da, həm də Catalog API-də) əl ilə eyni `key` və `dataType` ilə yaratmağa məcbur olur. Kiçik bir ad və ya tip fərqi (məsələn, Config-də `range`, Catalog-da `select`) Discovery filtrlərinin səssizcə `0` məhsul qaytarmasına səbəb olur. Ayrıca `VAL-SAFE-001` (istifadədə olan atributu Config-dən silmə/dəyişmə qoruması) `StoreConfigValidator.cs` içində mövcud deyil.
- **Düzəliş:** `BuildingBlocks.Application` üzərindən `ICatalogAttributeSyncService` kontraktı əlavə edilməli; `PublishConfigVersionCommandHandler` publish əməliyyatından əvvəl `Catalog`-da istifadə olunan atributların `VAL-SAFE-001` yoxlamasını keçirməli və publish zamanı atribut təriflərini atomik şəkildə `Catalog`-a upsert etməlidir.

### 2. `[CRITICAL]` Atomik Olmayan Checkout (Cross-DbContext Stok İtkisi)
- **Sübut:**
  - `CheckoutCartCommandHandler.cs:72-100`: əvvəlcə `catalogCheckoutService.ReserveStockAsync(...)` çağırılır (`CatalogCheckoutService.cs:124` içində `CatalogDbContext.SaveChangesAsync()` dərhal commit edir), yalnız bundan sonra `ordersUnitOfWork.SaveChangesAsync()` (`OrdersDbContext`) icra olunur.
- **Təsir:** Əgər `ReserveStockAsync` uğurlu olduqdan sonra `OrdersDbContext.SaveChangesAsync()` xəta verərsə (məsələn, `OrderNumber` toqquşması, şəbəkə/DB timeout, constraint xətası), **məhsulun stoku azaldılmış qalır, amma sifariş və konvertasiya olunmuş səbət yaranmır**.
- **Düzəliş:** İki seçimdən biri tətbiq olunmalıdır: (a) Tək SQL Server bağlantısı üzərində paylaşılan `DbTransaction` / `TransactionScope` (eyni `HpsPlatformDb` daxilində olduqları üçün MSDTC tələb etməyən eyni `SqlConnection` paylaşımı), və ya (b) `ordersUnitOfWork.SaveChangesAsync()` uğursuz olduqda `ICatalogCheckoutService.ReleaseStockAsync(...)` kompensasiya (compensating action) çağırışı.

### 3. `[CRITICAL]` Stok Azaldılmasında Concurrency Qorumasının Olmaması (`Oversell Race Condition`)
- **Sübut:**
  - `ProductConfiguration.cs:10-93` cədvəlində `IsRowVersion()` / concurrency token yoxdur.
  - `CatalogCheckoutService.cs:98-125`: məhsul adi `SELECT` ilə oxunur, yaddaşda `StockQuantity -= quantity` edilir və adi `UPDATE` göndərilir.
- **Təsir:** Eyni anda 2 müştəri son 1 ədəd məhsulu checkout edərsə, hər iki sorğu `StockQuantity == 1` oxuyub ikisi də sifarişi tamamlaya bilər (oversell).
- **Düzəliş:** `Product` entity-sinə MSSQL `rowversion` (`IsRowVersion()`) əlavə edilməli və ya `ReserveStockAsync` içində atomik şərtli SQL yeniləməsi (`WHERE Id = @id AND StockQuantity >= @qty AND Status = 'Active'`) icra olunmalıdır.

### 4. `[HIGH]` Sifariş Ləğv Edildikdə (`Cancelled`) Stokun Geri Qaytarılmaması
- **Sübut:**
  - `UpdateOrderStatusCommandHandler.cs:43-50`: `order.TransitionStatus(OrderStatus.Cancelled)` icra olunur və `ordersUnitOfWork.SaveChangesAsync()` çağırılır, lakin `ICatalogCheckoutService` ilə stokun geri qaytarılması yoxdur.
- **Təsir:** Müştəri və ya admin `Pending`/`Confirmed` sifarişi ləğv etdikdə rezerv olunmuş məhsul stoku sistemdə sonsuza qədər itmiş qalır.
- **Düzəliş:** `ICatalogCheckoutService`-ə `ReleaseStockAsync` metodu əlavə edilməli və `Order` `Cancelled` statusuna keçdikdə sifariş kalemlərinin miqdarları stoka geri əlavə olunmalıdır.

### 5. `[HIGH]` İctimai Sifariş Axtarışında PII Sızması və Aşağı `OrderNumber` Entropiyası
- **Sübut:**
  - `StorefrontOrdersController.cs:18-30`: `[AllowAnonymous]` olan `GET /api/v1/storefront/{slug}/orders/{orderNumber}` heç bir əlavə doğrulama olmadan tam `OrderResponse` qaytarır (`CustomerName`, `CustomerPhone`, `CustomerEmail`, `ShippingAddress`, `Notes`).
  - `CheckoutCartCommandHandler.cs:154-158`: `OrderNumber` cəmi 6 hex simvoldan (`16^6 = 16.7 milyon` kombinasiya) ibarətdir; `Order` yaradılarkən unikallıq toqquşmasına qarşı retry yoxdur (`IX_Orders_TenantId_OrderNumber` pozularsa unhandled `500` xətası verir).
- **Təsir:** Sifariş nömrəsini təxmin edən və ya ardıcıl skan edən kənar şəxs müştərilərin şəxsi telefon nömrəsi, e-poçtu və ev ünvanını əldə edə bilər.
- **Düzəliş:** `OrderNumber` entropiyası artırılmalı (məsələn, 10–12 kriptoqrafik simvol) və toqquşmada retry edilməli; ictimai endpoint-də isə ya ikinci doğrulama faktoru (`?phone=...` və ya `?email=...`) tələb olunmalı, ya da PII sahələri maskalanmalıdır.

### 6. `[HIGH]` `Cart.ExpiresAtUtc`-nin Heç Vaxt Yoxlanmaması
- **Sübut:**
  - `CartRepository.cs:12-43`: yalnız `Status == CartStatus.Active` yoxlanılır; `ExpiresAtUtc > utcNow` şərti nə sorğuda, nə də `GetCart`/`AddCartItem`/`CheckoutCart` handler-lərində yoxlanılır.
- **Təsir:** 7 günü keçmiş köhnə səbətlər sonsuza qədər aktiv qalır və `Abandoned` kimi təmizlənmir.
- **Düzəliş:** Aktiv səbət oxunarkən `ExpiresAtUtc > utcNow` yoxlanmalı, vaxtı keçmiş səbət `Abandoned` sayılmalıdır.

### 7. `[HIGH]` Refresh Token Reuse Detection (Token Oğurluğuna Qarşı Müdafiə) Əskikliyi
- **Sübut:**
  - `RefreshTokenCommandHandler.cs:30-33`: `existingToken.IsRevoked` olduqda sadəcə `IdentityErrors.RefreshTokenRevoked` qaytarılır.
- **Təsir:** Əgər istifadəçinin köhnə refresh token-i oğurlanıb təkrar istifadə edilərsə, sistem əlaqəli bütün aktiv refresh token ailəsini ləğv etmir (`RevokeAllForUser`).
- **Düzəliş:** Artıq `IsRevoked` və `ReplacedByTokenHash != null` olan token yenidən göndərildikdə, təhlükəsizlik tədbiri olaraq həmin istifadəçinin bütün aktiv refresh token-ləri dərhal ləğv edilməlidir.

### 8. `[HIGH]` `StoreConfigValidator`, Modul Bayraqları və Kataloq Görünürlüyü Boşluqları
- **Sübut:**
  - `StoreConfigValidator.cs:11-55`: JSON içindəki `document.StoreId` sahəsinin route-dakı `tenantId`-yə bərabər olub-olmadığı yoxlanılmır (`StoreId` başqa tenant UUID-si və ya `Guid.Empty` ola bilər).
  - `StoreConfigValidator.cs:209-229`: Spec Bölmə 2.4-dəki qaydaların demək olar hamısı (`VAL-MOD-001/002`, `VAL-ATTR-001..004`, `VAL-FLT-001..004`, `VAL-SRC-001`, `VAL-LAY-001..003`) işləyir, lakin spec-dəki `header` slotunda `dropdown (maks 1)` xüsusi limiti (`LayoutSlotConfiguration.cs:51-52` `MaxWidgets = 2` qoyub) widget tipi səviyyəsində məhdudlaşdırılmayıb (2 `dropdown` qəbul edilə bilər).
  - `GetStorefrontProductsQueryHandler.cs:23-65` və `DiscoveryCatalogReader.cs:54-70`: `modules.products` və `modules.categories` bayraqları yoxlanılmır (`modules.products: false` olsa belə məhsullar açılır); həmçinin `DiscoveryCatalogReader.cs:54-70` içində `CategorySlug` verilmədikdə `Product.Status == Active` yoxlanır, amma **məhsulun aid olduğu `Category.IsActive` olub-olmadığı** yoxlanmır (`categoriesById` yalnız aktiv kateqoriyaları saxlayır, amma qeyri-aktiv kateqoriyalı məhsul boş `CategorySlug` ilə nəticədə çıxır!).
- **Təsir:** Mağaza sahibi kateqoriyanı deaktiv etdikdə onun məhsulları ümumi kataloq/discovery siyahısında görünməyə davam edir.

---

## Bölmə 2: Orta və Aşağı Prioritetli Zəif Kod / Əməliyyat Boşluqları

9. **`[MEDIUM]` CORS, Rate Limiting və Health Checks Olmaması (`Program.cs:23-62`):**
   - Frontend (SPA/SSR) qoşularkən CORS olmadan brauzer bloklayacaq; `/api/v1/auth/login`, `/register` və `/storefront/.../checkout` endpoint-lərində brute-force/spam əleyhinə `RateLimiter` yoxdur; `/health` endpoint-i (MSSQL bağlantısını yoxlayan) əlavə edilməyib.
10. **`[MEDIUM]` Dev Secret və Maşına Bağlı Connection String-in Git-də Saxlanması (`appsettings.json:11`, `appsettings.Development.json:11,16`):**
    - `WINDOWS-DNNJ2DR\SQLEXPRESS` kompüter adı və JWT `SigningKey` git-də izlənilir (`git ls-files` ilə təsdiqləndi). Başqa developer klonladıqda konfiqurasiya dəyişmədən işləməyəcək; production üçün Secret Manager / Env Vars keçidi qeyd olunmalıdır.
11. **`[MEDIUM]` Atribut `Options` Silinməsi və Kateqoriya `Slug` Dəyişməsində Yetim Dəyərlər (`UpdateAttributeDefinitionCommandHandler.cs:53-70`, `Category.cs:66-79`):**
    - Atributun `DataType`-ı `VAL-SAFE-001` ilə qorunur, amma mövcud `Options` siyahısından bir seçim silindikdə həmin dəyərə sahib məhsullarda yetim (orphaned) dəyərlər qalır. Eynilə, kateqoriyanın `Slug`-ı yeniləndikdə `ProductAttributeDefinition.CategoryScopeJson` və `StoreConfigVersion.ConfigJson` içindəki `categoryScope` string-ləri köhnə slug-da qalır.
12. **`[MEDIUM]` Paralel `Publish` Race Condition (`StoreConfigVersionConfiguration.cs:23-24`, `PublishConfigVersionCommandHandler.cs:70-85`):**
    - Verilənlər bazasında `WHERE Status = 'Published'` üçün unikal filtered index yoxdur; iki paralel publish sorğusu nəzəri olaraq eyni tenant üçün iki `Published` versiya yarada bilər.
13. **`[MEDIUM]` Discovery Performansı və Test Boşluğu (`DiscoveryCatalogReader.cs:31-53`, `StoreConfigReader`):**
    - `StoreConfigDocument` hər `/discovery/*` və `/cart/*` sorğusunda heç bir `IMemoryCache` olmadan MSSQL-dən oxunub `JsonSerializer`/`JsonDocument` ilə yenidən parse edilir.
    - `DiscoveryCatalogReader.cs:302` multi-select filtrlər üçün `LIKE '%"val"%'` istifadə edir (böyük cədvəllərdə `nvarchar(max)` üzərində index seek etməz — PoC üçün məqbuldur, lakin Early Product mərhələsində normallaşdırılmış token cədvəli və ya full-text tələb edəcək).
    - Layihədə avtomatlaşdırılmış unit/integration testlər olmadığı üçün refaktorinq zamanı reqressiya riski yüksəkdir (PoC Step 1 qaydası ilə nəzərdə tutulmuşdu, amma Step 6–7-də bağlanmalıdır).

---

## Bölmə 3: Layihədə Lazımsız / İstifadə Olunmayan (`Dead`) və Təkrarlanan (`Duplicated`) Hissələr

| Növ | Məkan (Fayl) | Nədir və Niyə Problemdir? | Təklif Olunan Təmizlik |
| :--- | :--- | :--- | :--- |
| **Dead Middleware & Context** | `TenantResolutionMiddleware.cs:6-39`, `HttpTenantContext.cs`, `ITenantContext.cs` | Hər HTTP sorğusunda işləyir, header/claim oxuyub `HttpContext.Items`-a yazır, amma **bütün 5 modulda 0 handler `ITenantContext`-i inject edir** (hamısı route `{tenantId}` və ya `{slug}` + `ITenantLookupService` istifadə edir). | Ya `ITenantContext` real istifadəyə verilsin, ya da istifadə olunmayan `TenantResolutionMiddleware` və `HttpTenantContext` silinsin. |
| **5× Təkrarlanan Controller Base** | `ApiControllerBase` (`Identity`), `ConfigurationApiControllerBase`, `CatalogApiControllerBase`, `DiscoveryApiControllerBase`, `OrdersApiControllerBase` | Eyni `ISender` wrapper və `Result`/`ErrorType` → RFC 7807 `ProblemDetails` map-lama kodu 5 fərqli layihədə kopyalanıb. | `HPS.BuildingBlocks.Presentation` layihəsinə çıxarılıb tək ortaq `ApiControllerBase`-də birləşdirilməlidir. |
| **3× Təkrarlanan Tenant Auth Helper** | `TenantAuthorizationHelper` (`Configuration`), `CatalogTenantAuthorizationHelper` (`Catalog`), `OrdersTenantAuthorizationHelper` (`Orders`) | Eyni `tenant` tapılma + `OwnerUserId == currentUserContext.UserId` yoxlaması 3 modulda təkrarlanıb. | `BuildingBlocks.Application` içində ortaq `ITenantLookupService` extension/helper-ə çıxarıla bilər. |
| **Dublikat JSON Konfiqurasiya Modelləri** | `Configuration.Domain/Models/*` (8 fayl) vs `Discovery.Domain/Models/DiscoveryConfigModels.cs` | Eyni JSON sxeminin demək olar 1:1 eyni `record` modelləri iki fərqli modulda dublikat saxlanılır. | `BuildingBlocks.Domain` (və ya `BuildingBlocks.Contracts`) altında ortaq `StoreConfigSchemaModels` kimi paylaşıla bilər. |
| **Üst-üstə Düşən Storefront Product API** | `StorefrontCatalogController.cs` (`GET /storefront/{slug}/products`) vs `StorefrontDiscoveryController.cs` (`GET /storefront/{slug}/discovery/products`) | İki ayrı endpoint eyni storefront məhsul siyahısını qaytarır; biri `modules.products` və dinamik filtrləri bilmir, digəri tam `Discovery` engine-dən keçir. | Frontend-ə yalnız `Discovery` endpoint-i tövsiyə edilməli və ya `Catalog` endpoint-inin rolu dəqiqləşdirilib sadələşdirilməlidir. |
| **İstifadəsiz Domain Metodları** | `Tenant.Suspend()`, `Tenant.Activate()`, `User.Suspend()`, `User.Activate()` | Domain-də yazılıb, amma heç bir command handler və ya endpoint tərəfindən çağırılmır. | Admin Tenant/User idarəetmə endpoint-ləri əlavə edildikdə istifadəyə verilməlidir. |
| **Planlı Gələcək Sərhəd** *(Dead deyil)* | `IExternalAuthProvider`, `ExternalLogin`, `User.LinkExternalLogin`, `GetByExternalLoginAsync` | Hazırda çağırılmır, lakin `AGENTS.md` Bölmə 3-ə uyğun olaraq Step 2+/Early Product OAuth inteqrasiyası üçün saxlanılmış məqsədli sərhəddir. | Toxunulmamalı, Step 10-da Google/Microsoft OAuth ilə qoşulmalıdır. |

---

## Bölmə 4: Bir Daha Təkrar Edilməməsi Üçün Nəticə və Mühəndislik Qaydaları

Gələcək addımlarda (Step 6–10) eyni boşluqların təkrar yaranmaması üçün **8 məcburi qayda** tətbiq edilməlidir:

1. **Single Source of Truth (Tək Həqiqət Mənbəyi):** İki modul eyni biznes anlayışını (`Attributes` həm `Config` JSON-da, həm `Catalog`-da) saxlayırsa, biri digərini **Publish anında avtomatik sinxronizasiya etməlidir**; əks halda istifadəçi xətası qaçılmazdır.
2. **Cross-Module Write Atomicity (Modullararası Yazma Atomikliyi):** Bir use-case iki fərqli `DbContext`-ə yazdıqda (`Catalog` stok azaltma + `Orders` sifariş yazma) mütləq ya ortaq tranzaksiya, ya da uğursuzluqda **kompensasiya** (`ReleaseStock`) olmalıdır.
3. **Inventar və Balans Üçün Məcburi Concurrency:** Stok, balans və ya limit azaldan bütün cədvəllərdə `rowversion` (`IsRowVersion()`) və ya atomik şərtli `UPDATE` (`StockQuantity >= @qty`) olmadan PR qəbul edilməməlidir.
4. **Dövlət Keçidi Tamlığı (State Machine Simmetriyası):** Stok/resurs rezerv edən hər axının əks keçidi (`Cancelled` / `Expired`) həmin resursu geri qaytarmalıdır (`Reserve ↔ Release`).
5. **İctimai Endpoint-lərdə Minimum PII (Zero PII Leak):** `[AllowAnonymous]` endpoint-lər heç vaxt tək təsadüfi/qısa ID ilə müştəri telefonu, e-poçtu və ya ev ünvanı qaytarmamalıdır; əlavə doğrulama faktoru və ya maskalama məcburidir.
6. **Ölü İnfrastruktur Saxlamamaq:** İstifadə olunmayan middleware və ya context (`TenantResolutionMiddleware`) yaradıldığı sprintdə ya real handler-ə bağlanmalı, ya da silinməlidir.
7. **Ortaq Cross-Cutting Kodların Mərkəzləşdirilməsi:** Yeni modul əlavə olunarkən `ApiControllerBase` və auth helper-lər kopyalanmamalı, `BuildingBlocks.Presentation` / `BuildingBlocks.Application` içindən paylaşılmalıdır.
8. **Hər Modul Sonrası İnvariant Test Gate-i:** Kritik biznes qaydaları (`VAL-*`, stok concurrency, atomik checkout, `VAL-SAFE-001`) manual HTTP skriptlərindən əlavə avtomatlaşdırılmış testlərlə qorunmalıdır.
