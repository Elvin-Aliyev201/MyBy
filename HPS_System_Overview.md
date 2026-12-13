# HPS — Sistemin İşləmə Prinsipi və Mövcud Özəlliklər

- **Versiya / Branch:** `development` (`6e3f98f`)
- **Texnologiya:** `.NET 10` (Modular Monolith + Clean Architecture + In-House CQRS), **MSSQL** (`WINDOWS-DNNJ2DR\SQLEXPRESS` / `HpsPlatformDb`)
- **Ölçü:** `25` layihə, `5` biznes modulu, `4` verilənlər bazası sxeması (`identity`, `config`, `catalog`, `orders`), `33` OpenAPI endpoint-i

---

## 1. HPS İndi Nədir? (1 Dəqiqəlik İcmal)

**HPS (Configurable Commerce Platform)** hər biznesə hazır və dəyişməz bir şablon məcbur etmək əvəzinə, biznes sahibinin öz ehtiyacına uyğun **modulları, dinamik məhsul atributlarını, fərdi adlı (`displayName`) və storefront-un istənilən yerində yerləşdirilən (`placementSlot`) filtr/axtarış bloklarını** konfiqurasiya ilə qura bildiyi multi-tenant e-commerce backend platformasıdır.

Sistem **100% vertical-aqnostikdir**: eyni kod bazası heç bir kod dəyişikliyi olmadan həm **Elektronika** (RAM, CPU, ekran ölçüsü, sol sidebar texniki filtrləri), həm **Geyim** (bədən ölçüsü, rəng palitrası, material, üst panel pill/swatch filtrləri), həm də **Mebel** kimi digər sahələri idarə edir.

```mermaid
flowchart TB
    Client["Admin / Storefront / Scalar UI (/scalar/v1)"] --> Api["HPS.Api (CORS, RateLimit, JWT, CorrelationId, GlobalException)"]
    Api --> Identity["Identity Modulu (JWT + Refresh Rotasiya + OAuth Sərhədi)"]
    Api --> Config["Configuration Modulu (Tenant + StoreConfigVersion + VAL-* Engine)"]
    Api --> Catalog["Catalog Modulu (Category + Dynamic Attributes + Product + Stok)"]
    Api --> Discovery["Discovery Modulu (Slot-Driven Layout + Search/Filter/Facet Engine)"]
    Api --> Orders["Orders Modulu (Session Cart + Snapshot Checkout + Order Lifecycle)"]

    Config -. "Publish zamanı avtomatik sinxronizasiya" .-> Catalog
    Discovery -. "Read-only Reader Seams" .-> Config
    Discovery -. "Read-only Reader Seams" .-> Catalog
    Orders -. "Atomik Stok Rezerv / Bərpa" .-> Catalog

    Identity --> DbId[("MSSQL: identity.*")]
    Config --> DbCfg[("MSSQL: config.*")]
    Catalog --> DbCat[("MSSQL: catalog.*")]
    Orders --> DbOrd[("MSSQL: orders.*")]
```

---

## 2. Sistem Necə İşləyir? (Addım-Addım Real Axın)

### Axın A — Biznes Sahibi (Admin) Mağazasını Necə Qurur?

1. **Qeydiyyat və Giriş (`Identity`):**
   - İstifadəçi `POST /api/v1/auth/register` və ya `POST /api/v1/auth/login` ilə hesab yaradır/daxil olur.
   - Sistem PBKDF2-SHA512 ilə şifrəni hash-ləyir, 15 dəqiqəlik **JWT Access Token** və 30 günlük **Refresh Token** verir.
   - Refresh token istifadə olunduqda köhnəsi ləğv olunub yenisi verilir (rotasiya). Ləğv edilmiş köhnə token təkrar göndərilərsə (oğurluq şübhəsi), istifadəçinin bütün aktiv token ailəsi avtomatik bağlanır.

2. **Mağaza (`Tenant`) Yaratmaq (`Configuration`):**
   - Admin `POST /api/v1/tenants` ilə öz mağazasını yaradır (məsələn, `slug: "techaz"` və ya `"modabaku"`).

3. **Deklarativ Konfiqurasiya Yazmaq (`Configuration`):**
   - Admin `POST /api/v1/tenants/{tenantId}/configs` ilə mağazanın `Draft` JSON konfiqurasiyasını göndərir. Burada 4 əsas hissə təyin edilir:
     - **`modules`:** Hansı imkanlar açıqdır (`products`, `categories`, `brands`, `attributes`, `filters`, `search`, `cart`, `orders`).
     - **`attributes`:** Mağazaya özəl atributlar (`select`, `multi-select`, `range`, `boolean`, `text`), vahidlər (`GB`, `düym`), seçimlər (rəng hex kodları daxil) və `categoryScope`.
     - **`filters`:** İstənilən `displayName` (məsələn, *"Texniki göstəricilər: RAM"* və ya *"Bədən seçimi"*), `targetAttributes` (atribut açarı və ya `built_in:price` / `built_in:category`), `filterType` (`checkbox`, `radio`, `dropdown`, `range_slider`, `toggle`, `pill_select`, `color_swatch`) və **`placementSlot`** (`header`, `top_bar`, `left_sidebar`, `right_sidebar`, `category_header`, `above_product_grid`).
     - **`search`:** İstənilən ad, placeholder, hansı sahələrdə (`title`, `sku`, `description` + atributlar) və hansı strategiya (`contains`, `prefix`) ilə axtarış ediləcəyi, həmçinin yerləşəcəyi `placementSlot`.

4. **Validasiya və Canlıya Dərc Etmək (`Validate` → `Publish`):**
   - `POST .../validate` deterministik **`VAL-*` Validation Engine**-i işə salır:
     - `storeId == tenantId` uyğunluğunu (`VAL-SCHEMA-002`),
     - Modul asılılıqlarını (`orders` üçün `cart`+`products` məcburidir — `VAL-MOD-001`),
     - Tip uyğunluğunu (məsələn, `select` atributuna `range_slider` qoymaq bloklanır — `VAL-FLT-003`),
     - Olmayan və ya `filterable: false` olan atributa filtr bağlamağı (`VAL-FLT-001/002`),
     - Slot limitlərini (məsələn, `header` slotunda maks 1 `dropdown`, slot tutumu aşılmasın — `VAL-LAY-001..003`) yoxlayır.
   - `POST .../publish` konfiqurasiyanı canlıya çıxarır (köhnə versiya `Archived` olur, DB-də tək `Published` filtered unique index qorunur) və **avtomatik olaraq konfiqurasiyadakı atributları `Catalog` moduluna sinxronizasiya edir** (`VAL-SAFE-001`: məhsullarda istifadə edilən atributun tipi dəyişdirilə və ya silinə bilməz).

5. **Kateqoriya və Məhsulları Yükləmək (`Catalog`):**
   - Admin `POST .../categories` ilə kateqoriya ağacını qurur (dövr/cycle yoxlaması var).
   - `POST .../products` ilə məhsulları dinamik atribut dəyərləri ilə əlavə edir. `AttributeValueValidator` hər dəyəri atributun tipinə, variant siyahısına, min/max aralığına və `isRequired` qaydasına görə yoxlayıb MSSQL-də tipləşdirilmiş sütunlara (`ValueText`, `ValueNumber`, `ValueBoolean`, `ValueArrayJson`) yazır.

---

### Axın B — Son Müştəri (Alıcı) Storefront-da Necə İstifadə Edir?

1. **Mağaza Layout-unun Dinamik Açılması (`Discovery`):**
   - Frontend `GET /api/v1/storefront/{slug}/discovery/layout?categorySlug=...` çağırır.
   - Discovery mühərriki mağazanın aktiv `Published` konfiqurasiyasını oxuyur, kateqoriyaya aid aktiv Search və Filter widget-lərini `placementSlot` üzrə qruplayır, `slotTitles` adlarını tətbiq edir və MSSQL-dən **canlı facet saylarını** (məsələn: *"Qara (4)"*, *"RAM 16–32 GB"*) hesablayıb qaytarır.

2. **Dinamik Filtrasiya və Axtarış (`Discovery`):**
   - Alıcı filtr seçdikdə və ya axtarış yazdıqda `POST /api/v1/storefront/{slug}/discovery/search` və ya `GET /api/v1/storefront/{slug}/discovery/products?flt_<filterId>=...&q=...` çağırılır.
   - Mühərrik **yalnız həmin mağazanın aktiv konfiqurasiyasında olan** filtr/axtarış ID-lərini qəbul edir, deactivation edilmiş kateqoriyaların məhsullarını gizlədir, nəticələri çeşidləyir (`newest`, `price_asc`, `price_desc`, `title_asc`), səhifələyir və yenilənmiş facet-ləri qaytarır.

3. **Səbət və Sifariş (`Orders`):**
   - Alıcı `X-Cart-Session` header-i ilə səbətə məhsul əlavə edir (`POST /api/v1/storefront/{slug}/cart/items`). Sistem `modules.cart` aktivliyini, məhsulun `Active` olmasını, stok kifayətliliyini və valyuta eyniliyini yoxlayır. Səbətlərin `7` günlük `ExpiresAtUtc` müddəti var.
   - Checkout zamanı (`POST .../cart/checkout`) sistem `modules.orders` aktivliyini yoxlayır, SQL tranzaksiyası daxilində **atomik şərtli UPDATE** ilə stoku azaldır (oversell-ə qarşı qoruma), məhsulun adı/qiyməti/SKU və bütün dinamik atributlarını **`OrderItem.AttributesSnapshotJson`** içinə snapshot edir, unikal 10 simvolluq `OrderNumber` yaradır və səbəti `Converted` edir. Sifariş yazılmasında xəta olarsa stok dərhal geri qaytarılır.

4. **Sifariş İzləmə və Status İdarəetməsi (`Orders`):**
   - Müştəri sifarişini `GET /api/v1/storefront/{slug}/orders/{orderNumber}?phone=...` ilə izləyir (PII sızmasının qarşısını almaq üçün rəqəm-normallaşdırılmış telefon nömrəsi doğrulaması tələb olunur).
   - Admin `PATCH /api/v1/tenants/{tenantId}/orders/{orderId}/status` ilə sifarişi idarə edir (`Pending → Confirmed → Completed` və ya `Cancelled`). Sifariş **`Cancelled`** statusuna keçirildikdə rezerv edilmiş stok **avtomatik olaraq `Catalog`-a geri qaytarılır**.

---

## 3. Hazırda Sistemdə Olan Bütün Özəlliklər (Xülasə Cədvəli)

| Modul / Sahə | Mövcud Endpoint-lər və İmkanlar |
| :--- | :--- |
| **Platforma (`HPS.Api`)** | • **Scalar OpenAPI UI:** `/scalar/v1` və `/openapi/v1.json` (33 endpoint)<br>• **Health Check:** `GET /health`<br>• **Middlewares:** `GlobalExceptionMiddleware` (RFC 7807 `ProblemDetails`), `CorrelationIdMiddleware` (`X-Correlation-Id`), `RequestLoggingMiddleware`, CORS (`DefaultCors`), Rate Limiting (`api`: 300/dəq, `sensitive`: 60/dəq) |
| **Identity (`/api/v1/auth`)** | • `POST register`, `POST login`, `POST refresh` (rotasiya + replay token ailə ləğvi), `POST logout`, `GET me`<br>• OAuth üçün hazır sərhəd (`AuthProvider`, `ExternalLogin`, `IExternalAuthProvider`) |
| **Configuration (`/api/v1/tenants`, `/storefront/{slug}/config`)** | • `POST /tenants`, `GET /tenants/mine`<br>• `POST .../configs` (Draft yarat/yenilə), `POST .../validate`, `POST .../publish` (avtomatik Catalog sinxronizasiyası), `GET .../active`<br>• `GET /api/v1/storefront/{slug}/config`<br>• 6 sistem `LayoutSlot` seed-i (`header`, `top_bar`, `left_sidebar`, `right_sidebar`, `category_header`, `above_product_grid`) |
| **Catalog (`/api/v1/tenants/{id}/categories\|attributes\|products`, `/storefront/{slug}`)** | • Kateqoriya yaratma/yeniləmə/siyahı (iyerarxik cycle qoruması)<br>• Atribut tərifi CRUD (`VAL-SAFE-001` qoruması + publish-dən avtomatik sinxronizasiya)<br>• Məhsul yaratma/yeniləmə/status/siyahı/detal (`RowVersion` concurrency + tipləşdirilmiş atribut dəyərləri)<br>• İctimai `GET categories`, `GET products`, `GET products/{productSlug}` |
| **Discovery (`/api/v1/storefront/{slug}/discovery`)** | • `GET layout` (slot-driven widget-lər + canlı facet sayları)<br>• `POST search` və `GET products` (`?q=`, `?sortBy=`, `?flt_<id>=val1,val2` və ya `min..max`) |
| **Orders (`/api/v1/storefront/{slug}/cart\|orders`, `/tenants/{id}/orders`)** | • `GET cart`, `POST cart/items`, `PUT cart/items/{productId}`, `DELETE cart/items/{productId}`, `POST cart/checkout`<br>• `GET orders/{orderNumber}?phone=...` (PII qorumalı)<br>• Admin `GET orders`, `GET orders/{orderId}`, `PATCH orders/{orderId}/status` (ləğvdə stok bərpası) |

---

## 4. Sistemi Necə İşə Salıb Baxmaq Olar?

1. **Verilənlər bazası:** `WINDOWS-DNNJ2DR\SQLEXPRESS` üzərində `HpsPlatformDb` artıq yaradılıb və bütün 6 EF Core miqrasiyası (`identity`, `config`, `catalog`, `orders`) tətbiq olunub.
2. **API-ni işə salmaq:**
   ```powershell
   dotnet run --project src/Api/HPS.Api/HPS.Api.csproj
   ```
3. **Bütün endpoint-ləri brauzerdən test etmək:**
   - Development rejimində açılan port üzərindən **`/scalar/v1`** ünvanına daxil olub bütün 33 endpoint-i interaktiv şəkildə sınaya bilərsiniz.
   - Sağlamlıq yoxlaması üçün **`/health`** ünvanı `Healthy` qaytarır.
