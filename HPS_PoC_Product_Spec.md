# HPS — Configurable Commerce Platform: Product Specification & PoC Scope

- **Sənəd versiyası:** `1.0 — PoC Specification`
- **Status:** `Execution-Ready`
- **Əsas mənbə:** `HPS_Product_Concept_Document.pdf`
- **Əsas PoC tezisi:** *"Custom e-commerce without custom development"* — AI interfeysi, paylanmış infrastruktur və kənar servis mürəkkəbliyi olmadan, tək ortaq kod bazası üzərində yüksək dərəcədə konfiqurasiya oluna bilən (configurable) commerce engine-in manual Admin UI/JSON vasitəsilə sübut edilməsi.

---

## İcra Xülasəsi (Executive Summary)

Bu sənəd **HPS (Configurable Commerce Platform)** layihəsinin **Mərhələ 1 — Proof of Concept (PoC)** mərhələsi üçün icraya hazır məhsul spesifikasiyasını, ortaq domain modelini, deklarativ konfiqurasiya DSL/JSON sxemini, validasiya qaydalarını, ölçülə bilən uğur meyarlarını (*Validation Gates*) və dəqiq scope sərhədlərini müəyyən edir.

PoC-nin əsas məqsədi **"daha bir sərt template əsaslı mağaza qurucusu"** yaratmaq deyil; fərqli biznes vertikallarının özünəməxsus atribut, filtrasiya, axtarış və storefront yerləşdirmə (placement) tələblərini **kod dəyişikliyi olmadan** tək bir **Configuration Engine → Commerce Engine → Storefront Renderer** axını ilə təmin edə bildiyini real kiçik bizneslər üzərində yoxlamaqdır.

---

## 1. İlkin Vertical Seçimi və Ortaq Core Domain Model

### 1.1 Pilot Vertical Seçimi (2 Kontrastlı Vertical)

PoC mərhələsində sistemin universal və vertical-aqnostik olduğunu sübut etmək üçün struktur baxımından bir-birindən kəskin fərqlənən **2 pilot vertical** seçilir:

| Xüsusiyyət | Vertical 1: **Electronics (Elektronika)** | Vertical 2: **Fashion / Apparel (Geyim və Aksesuar)** |
| :--- | :--- | :--- |
| **Nümunə alt-kateqoriyalar** | Noutbuklar, Smartfonlar, Monitorlar, Aksesuarlar | Üst geyimləri, Ayaqqabılar, Çantalar, Aksesuarlar |
| **Atribut xarakteri** | Ağır texniki spesifikasiyalar (`range`, `select`, `multi-select`, `boolean`) | Vizual və ölçüyönümlü atributlar (`multi-select`, `select`, `text`) |
| **Atribut nümunələri** | `RAM` (GB), `CPU`, `Storage` (GB/TB), `Screen Size` (düym), `Touchscreen` (bool) | `Bədən ölçüsü` (XS–XXL), `Rəng`, `Parça tərkibi`, `Mövsüm`, `Kəsim` |
| **Filtrasiya və adlandırma** | Biznes sahibi öz terminologiyasını verir: *"Texniki göstəricilər"*, *"RAM həcmi"*, *"Ekran ölçüsü aralığı"* | Biznes sahibi öz terminologiyasını verir: *"Bədən və Rəng"*, *"Mövsüm seçimi"*, *"Materiala görə seç"* |
| **Storefront yerləşdirmə (Placement)** | Sidebar yönümlü texniki naviqasiya (`left_sidebar` + `header` axtarış) | Üst panel və kateqoriya daxili kompakt yerləşdirmə (`top_bar` + `category_header` + `header`) |

> **Memarlıq qaydası (Zero Vertical Hardcoding):** Engine kodunda `if vertical == "electronics"` və ya `case "fashion"` kimi şərtlərin yazılması **qəti qadağandır**. Hər iki vertical eyni API-ləri, eyni verilənlər bazası cədvəllərini və eyni Storefront Renderer komponentlərini istifadə etməlidir.

---

### 1.2 Ortaq Core Domain Model (Multi-Tenant ERD)

Bütün tenant-lar (mağazalar) paylaşılan multi-tenant verilənlər bazasında `store_id` izolyasiyası ilə saxlanılır. Konfiqurasiya dəyişiklikləri versiyalanır (`StoreConfigVersion`), bu da həm gələcək rollback-ləri asanlaşdırır, həm də aktiv storefront-un səhv konfiqurasiya ilə sıradan çıxmasının qarşısını alır.

```mermaid
erDiagram
    Tenant ||--o{ StoreConfigVersion : "owns configs"
    Tenant ||--o{ Category : "defines"
    Tenant ||--o{ Product : "sells"
    Tenant ||--o{ ProductAttributeDefinition : "declares"
    Tenant ||--o{ Cart : "hosts"
    Tenant ||--o{ Order : "receives"

    StoreConfigVersion ||--o{ FilterConfig : "materializes"
    StoreConfigVersion ||--o{ SearchConfig : "materializes"

    LayoutSlot ||--o{ FilterConfig : "places"
    LayoutSlot ||--o{ SearchConfig : "places"

    Category ||--o{ Category : "parent_id"
    Category ||--o{ Product : "groups"

    Product ||--o{ ProductAttributeValue : "has values"
    ProductAttributeDefinition ||--o{ ProductAttributeValue : "types"

    Cart ||--o{ CartItem : "contains"
    Product ||--o{ CartItem : "referenced in"

    Order ||--o{ OrderItem : "contains"
    Product ||--o{ OrderItem : "snapshot of"

    Tenant {
        uuid id PK
        string slug UK
        string name
        string status "ACTIVE | SUSPENDED"
        uuid active_config_version_id FK
        timestamp created_at
    }

    StoreConfigVersion {
        uuid id PK
        uuid store_id FK
        int version_number
        string status "DRAFT | VALIDATED | PUBLISHED | ARCHIVED"
        jsonb config_json
        jsonb validation_errors
        timestamp published_at
        timestamp created_at
    }

    Category {
        uuid id PK
        uuid store_id FK
        uuid parent_id FK "nullable"
        string slug
        string display_name
        int sort_order
        boolean is_active
    }

    Product {
        uuid id PK
        uuid store_id FK
        uuid category_id FK
        string sku
        string title
        string slug
        text description
        decimal price
        string currency "AZN | USD"
        int stock_quantity
        string status "DRAFT | ACTIVE | ARCHIVED"
        jsonb image_urls
        timestamp created_at
    }

    ProductAttributeDefinition {
        uuid id PK
        uuid store_id FK
        string key "e.g. ram_gb, body_size"
        string display_name "Merchant label"
        string data_type "select | multi-select | range | boolean | text"
        string unit "nullable, e.g. GB, inch"
        jsonb options_json "for select/multi-select"
        jsonb range_bounds_json "min, max, step"
        jsonb category_scope_json "category_ids or null"
        boolean is_filterable
        boolean is_searchable
        boolean is_required
    }

    ProductAttributeValue {
        uuid id PK
        uuid store_id FK
        uuid product_id FK
        uuid attribute_definition_id FK
        text value_text "for text / select"
        decimal value_number "for range (B-Tree indexed)"
        boolean value_boolean "for boolean"
        jsonb value_array "for multi-select (GIN indexed)"
    }

    LayoutSlot {
        string slot_key PK "header | top_bar | left_sidebar | right_sidebar | category_header | above_product_grid"
        string display_name
        jsonb allowed_widget_types
        int max_widgets
        string layout_orientation "horizontal | vertical"
        string responsive_behavior
    }

    FilterConfig {
        uuid id PK
        uuid store_id FK
        uuid config_version_id FK
        string code
        string display_name "Custom merchant title"
        jsonb target_attributes_json "attribute keys or built-ins"
        string filter_type "checkbox | radio | dropdown | range_slider | toggle | pill_select | color_swatch"
        string placement_slot FK
        jsonb category_scope_json
        int sort_order
        jsonb ui_options_json
        boolean is_enabled
    }

    SearchConfig {
        uuid id PK
        uuid store_id FK
        uuid config_version_id FK
        string code
        string display_name "Custom merchant title"
        string placeholder
        jsonb target_attributes_json
        jsonb built_in_fields_json "title | sku | description"
        string placement_slot FK
        string match_strategy "contains | prefix"
        int min_chars
        int sort_order
        boolean is_enabled
    }

    Cart {
        uuid id PK
        uuid store_id FK
        string session_token
        string status "ACTIVE | CONVERTED | ABANDONED"
        timestamp expires_at
    }

    CartItem {
        uuid id PK
        uuid cart_id FK
        uuid product_id FK
        int quantity
        decimal unit_price_snapshot
    }

    Order {
        uuid id PK
        uuid store_id FK
        string order_number UK
        string customer_name
        string customer_phone
        string customer_email
        text shipping_address
        text notes
        string status "PENDING | CONFIRMED | COMPLETED | CANCELLED"
        string payment_method "CASH_ON_DELIVERY | MANUAL_TRANSFER"
        decimal total_amount
        timestamp created_at
    }

    OrderItem {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        string product_title_snapshot
        string sku_snapshot
        jsonb attributes_snapshot_json
        int quantity
        decimal unit_price
    }
```

### 1.3 Entity Məsuliyyətləri və İndeksləmə Strategiyası

Elasticsearch və Redis olmadan yüksək performans əldə etmək üçün PostgreSQL üzərində tipləşdirilmiş sütunlar və kompozit indekslər istifadə olunur:

1. **`Tenant` (Store):** Multi-tenant izolyasiya kökü. `active_config_version_id` yalnız `PUBLISHED` statuslu konfiqurasiyaya işarə edir.
2. **`StoreConfigVersion`:** Deklarativ JSON konfiqurasiyanın tam snapshot-ını (`config_json`) saxlayır. Konfiqurasiya dərc edildikdə (*Publish*), engine JSON-u validasiya edir və sorğu performansını artırmaq üçün `ProductAttributeDefinition`, `FilterConfig` və `SearchConfig` cədvəllərini atomik tranzaksiya ilə sinxronizasiya edir.
3. **`ProductAttributeValue` (Tipləşdirilmiş EAV):** Hər atribut tipi müvafiq tipli sütunda saxlanılır:
   - `range` → `value_number` (PostgreSQL `BTREE (store_id, attribute_definition_id, value_number)` indeksi ilə sürətli `BETWEEN` sorğuları)
   - `multi-select` → `value_array` (`JSONB` + PostgreSQL `GIN` indeksi ilə `@>` / `?|` sorğuları)
   - `select` / `text` → `value_text` (`BTREE` və `pg_trgm` GIN indeksi ilə `ILIKE` axtarışı)
   - `boolean` → `value_boolean`
4. **`LayoutSlot` (Sistem Reyestri):** Storefront-un konfiqurasiya edilə bilən konteynerlərini (slotlarını) müəyyən edir. Admin istənilən `FilterConfig` və `SearchConfig` blokunu bu slotlardan birinə bağlaya bilər.
5. **`Order` və `OrderItem`:** Sifariş yaradılarkən məhsulun adı, SKU, qiyməti və seçilmiş atribut dəyərləri `OrderItem` daxilində snapshot edilir ki, sonradan kataloqda edilən dəyişikliklər tarixi sifarişləri pozmasın.

### 1.4 Cross-Vertical Mapping (Eyni Model üzərində 2 Vertical)

| Core Entity | Electronics Nümunəsi | Fashion / Apparel Nümunəsi |
| :--- | :--- | :--- |
| `Category` | `Noutbuklar`, `Smartfonlar` | `Üst geyimləri`, `Ayaqqabılar` |
| `Product` | `ThinkPad X1 Carbon Gen 11 (2899 AZN)` | `Kətan Yay Köynəyi (89 AZN)` |
| `ProductAttributeDefinition` | `ram_gb` (`range`), `cpu_model` (`select`), `ports` (`multi-select`) | `body_size` (`multi-select`), `color` (`multi-select`), `fabric` (`select`) |
| `ProductAttributeValue` | `value_number = 16`, `value_text = "Intel i7"`, `value_array = ["USB-C", "HDMI"]` | `value_array = ["M", "L"]`, `value_array = ["Bej", "Ağ"]`, `value_text = "100% Kətan"` |
| `FilterConfig` | `displayName: "Texniki göstəricilər — RAM"`, `filterType: "range_slider"`, `placementSlot: "left_sidebar"` | `displayName: "Bədən ölçüsü"`, `filterType: "pill_select"`, `placementSlot: "top_bar"` |
| `SearchConfig` | `displayName: "Model və Parametr Axtarışı"`, `placementSlot: "header"` | `displayName: "Stil və Məhsul Axtar"`, `placementSlot: "category_header"` |

---

## 2. Konfiqurasiya Modeli (JSON Schema / DSL) və Validation Qaydaları

### 2.1 Konfiqurasiyanın Həyat Dövrü (Lifecycle)

Konfiqurasiya modeli **Single Source of Truth** prinsipinə əsaslanır. PoC mərhələsində Admin UI formaları (və ya JSON redaktoru) bu sxemi generasiya edir; gələcək mərhələdə AI interfeysi də eyni JSON sxeminə uyğun output verəcəkdir:

`Admin UI / JSON Editor (PoC)` *(və ya gələcəkdə AI Proposal)* → **JSON Schema Syntax Check** → **Semantic & Placement Validation Engine** → `StoreConfigVersion (PUBLISHED)` → **Storefront Renderer**

---

### 2.2 Formal Declarative JSON Schema (Draft 2020-12)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://hps.platform/schemas/store-config/v1.0.json",
  "title": "HPS Store Configuration Schema v1.0",
  "type": "object",
  "additionalProperties": false,
  "required": ["schemaVersion", "storeId", "modules", "attributes", "filters", "search", "layout"],
  "properties": {
    "schemaVersion": {
      "type": "string",
      "const": "1.0"
    },
    "storeId": {
      "type": "string",
      "format": "uuid"
    },
    "modules": {
      "type": "object",
      "additionalProperties": false,
      "required": ["products", "categories", "attributes", "filters", "search", "cart", "orders"],
      "properties": {
        "products": { "type": "boolean" },
        "categories": { "type": "boolean" },
        "brands": { "type": "boolean", "default": false },
        "attributes": { "type": "boolean" },
        "filters": { "type": "boolean" },
        "search": { "type": "boolean" },
        "cart": { "type": "boolean" },
        "orders": { "type": "boolean" }
      }
    },
    "attributes": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["key", "displayName", "dataType", "filterable", "searchable"],
        "properties": {
          "key": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9_]{1,48}$"
          },
          "displayName": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          },
          "dataType": {
            "type": "string",
            "enum": ["select", "multi-select", "range", "boolean", "text"]
          },
          "unit": {
            "type": ["string", "null"],
            "maxLength": 16
          },
          "options": {
            "type": "array",
            "items": {
              "type": "object",
              "additionalProperties": false,
              "required": ["value", "label"],
              "properties": {
                "value": { "type": "string", "minLength": 1, "maxLength": 64 },
                "label": { "type": "string", "minLength": 1, "maxLength": 80 },
                "meta": { "type": "object" }
              }
            }
          },
          "rangeBounds": {
            "type": "object",
            "additionalProperties": false,
            "required": ["min", "max", "step"],
            "properties": {
              "min": { "type": "number" },
              "max": { "type": "number" },
              "step": { "type": "number", "exclusiveMinimum": 0 }
            }
          },
          "categoryScope": {
            "type": "array",
            "items": { "type": "string" }
          },
          "required": { "type": "boolean", "default": false },
          "filterable": { "type": "boolean" },
          "searchable": { "type": "boolean" }
        }
      }
    },
    "filters": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "displayName", "targetAttributes", "filterType", "placementSlot", "sortOrder", "enabled"],
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9_-]{1,48}$"
          },
          "displayName": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          },
          "targetAttributes": {
            "type": "array",
            "minItems": 1,
            "maxItems": 3,
            "items": { "type": "string", "minLength": 1 }
          },
          "filterType": {
            "type": "string",
            "enum": ["checkbox", "radio", "dropdown", "range_slider", "toggle", "pill_select", "color_swatch"]
          },
          "placementSlot": {
            "type": "string",
            "enum": ["header", "top_bar", "left_sidebar", "right_sidebar", "category_header", "above_product_grid"]
          },
          "categoryScope": {
            "type": "array",
            "items": { "type": "string" }
          },
          "sortOrder": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100
          },
          "collapsedByDefault": {
            "type": "boolean",
            "default": false
          },
          "enabled": { "type": "boolean" }
        }
      }
    },
    "search": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "displayName", "placeholder", "builtInFields", "targetAttributes", "placementSlot", "matchStrategy", "sortOrder", "enabled"],
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[a-z][a-z0-9_-]{1,48}$"
          },
          "displayName": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          },
          "placeholder": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120
          },
          "builtInFields": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": ["title", "sku", "description"]
            }
          },
          "targetAttributes": {
            "type": "array",
            "items": { "type": "string" }
          },
          "placementSlot": {
            "type": "string",
            "enum": ["header", "top_bar", "left_sidebar", "right_sidebar", "category_header", "above_product_grid"]
          },
          "matchStrategy": {
            "type": "string",
            "enum": ["contains", "prefix"]
          },
          "minChars": {
            "type": "integer",
            "minimum": 1,
            "maximum": 5,
            "default": 2
          },
          "sortOrder": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100
          },
          "enabled": { "type": "boolean" }
        }
      }
    },
    "layout": {
      "type": "object",
      "additionalProperties": false,
      "required": ["activeSlots"],
      "properties": {
        "activeSlots": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": ["header", "top_bar", "left_sidebar", "right_sidebar", "category_header", "above_product_grid"]
          },
          "uniqueItems": true
        },
        "slotTitles": {
          "type": "object",
          "additionalProperties": { "type": "string", "maxLength": 60 }
        }
      }
    }
  }
}
```

> **Qeyd (`targetAttributes` daxilində built-in sahələr):** `filters[].targetAttributes` massivində mağaza atributlarının `key` dəyərləri ilə yanaşı, sistemin iki daxili sahəsi də istifadə oluna bilər: `built_in:price` (yalnız `range_slider`) və `built_in:category` (`checkbox`, `radio`, `dropdown`, `pill_select`).

---

### 2.3 Real Konfiqurasiya Nümunələri (2 Vertical)

#### Nümunə A — Electronics Mağazası ("TechAz Store")
*Sol sidebar yönümlü texniki filtrasiya + header axtarışı:*

```json
{
  "schemaVersion": "1.0",
  "storeId": "7a1d4b20-1122-4f9e-8a11-000000000001",
  "modules": {
    "products": true,
    "categories": true,
    "brands": true,
    "attributes": true,
    "filters": true,
    "search": true,
    "cart": true,
    "orders": true
  },
  "attributes": [
    {
      "key": "ram_gb",
      "displayName": "RAM Həcmi",
      "dataType": "range",
      "unit": "GB",
      "rangeBounds": { "min": 4, "max": 128, "step": 4 },
      "categoryScope": ["laptops", "desktops"],
      "required": true,
      "filterable": true,
      "searchable": true
    },
    {
      "key": "cpu_series",
      "displayName": "Prosessor (CPU)",
      "dataType": "select",
      "unit": null,
      "options": [
        { "value": "intel_i5", "label": "Intel Core i5" },
        { "value": "intel_i7", "label": "Intel Core i7" },
        { "value": "apple_m3", "label": "Apple M3" },
        { "value": "amd_ryzen_7", "label": "AMD Ryzen 7" }
      ],
      "categoryScope": ["laptops"],
      "required": true,
      "filterable": true,
      "searchable": true
    },
    {
      "key": "touchscreen",
      "displayName": "Sensorlu Ekran",
      "dataType": "boolean",
      "unit": null,
      "categoryScope": ["laptops"],
      "required": false,
      "filterable": true,
      "searchable": false
    }
  ],
  "filters": [
    {
      "id": "flt_price_azn",
      "displayName": "Büdcə (Qiymət aralığı)",
      "targetAttributes": ["built_in:price"],
      "filterType": "range_slider",
      "placementSlot": "left_sidebar",
      "sortOrder": 1,
      "collapsedByDefault": false,
      "enabled": true
    },
    {
      "id": "flt_tech_specs_cpu",
      "displayName": "Texniki göstəricilər: Prosessor",
      "targetAttributes": ["cpu_series"],
      "filterType": "checkbox",
      "placementSlot": "left_sidebar",
      "categoryScope": ["laptops"],
      "sortOrder": 2,
      "collapsedByDefault": false,
      "enabled": true
    },
    {
      "id": "flt_ram_range",
      "displayName": "Operativ Yaddaş (RAM)",
      "targetAttributes": ["ram_gb"],
      "filterType": "range_slider",
      "placementSlot": "left_sidebar",
      "categoryScope": ["laptops", "desktops"],
      "sortOrder": 3,
      "collapsedByDefault": false,
      "enabled": true
    },
    {
      "id": "flt_touch_toggle",
      "displayName": "Yalnız Sensorlu Modellər",
      "targetAttributes": ["touchscreen"],
      "filterType": "toggle",
      "placementSlot": "above_product_grid",
      "categoryScope": ["laptops"],
      "sortOrder": 1,
      "enabled": true
    }
  ],
  "search": [
    {
      "id": "src_main_tech",
      "displayName": "Məhsul və model axtarışı",
      "placeholder": "Model, CPU və ya SKU yazın (məs: ThinkPad, i7)...",
      "builtInFields": ["title", "sku"],
      "targetAttributes": ["cpu_series", "ram_gb"],
      "placementSlot": "header",
      "matchStrategy": "contains",
      "minChars": 2,
      "sortOrder": 1,
      "enabled": true
    }
  ],
  "layout": {
    "activeSlots": ["header", "left_sidebar", "above_product_grid"],
    "slotTitles": {
      "left_sidebar": "Texniki Parametrlər"
    }
  }
}
```

#### Nümunə B — Fashion Mağazası ("ModaBaku")
*Yığcam üst panel (`top_bar`) və kateqoriya daxili (`category_header`) yerləşdirmə:*

```json
{
  "schemaVersion": "1.0",
  "storeId": "9c3f8a10-3344-4a2b-9b22-000000000002",
  "modules": {
    "products": true,
    "categories": true,
    "brands": false,
    "attributes": true,
    "filters": true,
    "search": true,
    "cart": true,
    "orders": true
  },
  "attributes": [
    {
      "key": "body_size",
      "displayName": "Bədən ölçüsü",
      "dataType": "multi-select",
      "unit": null,
      "options": [
        { "value": "xs", "label": "XS" },
        { "value": "s", "label": "S" },
        { "value": "m", "label": "M" },
        { "value": "l", "label": "L" },
        { "value": "xl", "label": "XL" }
      ],
      "categoryScope": ["tops", "dresses"],
      "required": true,
      "filterable": true,
      "searchable": false
    },
    {
      "key": "color_palette",
      "displayName": "Rəng",
      "dataType": "multi-select",
      "unit": null,
      "options": [
        { "value": "black", "label": "Qara", "meta": { "hex": "#111111" } },
        { "value": "beige", "label": "Bej", "meta": { "hex": "#E5D3B3" } },
        { "value": "navy", "label": "Tünd Göy", "meta": { "hex": "#1B2A4A" } }
      ],
      "required": true,
      "filterable": true,
      "searchable": true
    },
    {
      "key": "fabric_type",
      "displayName": "Parça tərkibi",
      "dataType": "select",
      "unit": null,
      "options": [
        { "value": "linen", "label": "Kətan" },
        { "value": "cotton", "label": "Pambıq" },
        { "value": "wool", "label": "Yun" }
      ],
      "required": false,
      "filterable": true,
      "searchable": true
    }
  ],
  "filters": [
    {
      "id": "flt_size_pills",
      "displayName": "Bədən seçimi",
      "targetAttributes": ["body_size"],
      "filterType": "pill_select",
      "placementSlot": "top_bar",
      "categoryScope": ["tops", "dresses"],
      "sortOrder": 1,
      "enabled": true
    },
    {
      "id": "flt_colors",
      "displayName": "Rəng palitrası",
      "targetAttributes": ["color_palette"],
      "filterType": "color_swatch",
      "placementSlot": "top_bar",
      "sortOrder": 2,
      "enabled": true
    },
    {
      "id": "flt_fabric_dd",
      "displayName": "Material",
      "targetAttributes": ["fabric_type"],
      "filterType": "dropdown",
      "placementSlot": "above_product_grid",
      "sortOrder": 1,
      "enabled": true
    }
  ],
  "search": [
    {
      "id": "src_fashion_cat",
      "displayName": "Stil və məhsul axtar",
      "placeholder": "Məs: Kətan köynək, Bej...",
      "builtInFields": ["title", "description"],
      "targetAttributes": ["color_palette", "fabric_type"],
      "placementSlot": "category_header",
      "matchStrategy": "contains",
      "minChars": 2,
      "sortOrder": 1,
      "enabled": true
    }
  ],
  "layout": {
    "activeSlots": ["top_bar", "category_header", "above_product_grid"],
    "slotTitles": {
      "top_bar": "Tez Seçim (Bədən və Rəng)"
    }
  }
}
```

---

### 2.4 Validation Engine Qaydaları

Validation Engine hər `DRAFT → VALIDATED` və ya `PUBLISHED` keçidində konfiqurasiyanı **deterministik** olaraq yoxlayır. Səhvlər bloklayıcıdır (`HTTP 422 Unprocessable Entity` + strukturlaşdırılmış error massivi).

#### A. Data Type ↔ Filter Type Uyğunluq Matrisi

| Attribute `dataType` | `checkbox` | `radio` | `dropdown` | `range_slider` | `toggle` | `pill_select` | `color_swatch` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `select` | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ *(meta.hex varsa)* |
| `multi-select` | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ *(meta.hex varsa)* |
| `range` *(və `built_in:price`)* | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| `boolean` | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `text` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

#### B. Layout Slot Tutumu və İcazə Verilən Widget Matrisi

| `placementSlot` | Orientasiya | İcazə verilən Widget-lər | `max_widgets` | Mobil görünüş |
| :--- | :--- | :--- | :---: | :--- |
| `header` | Horizontal | `search`, `dropdown` (maks 1) | 2 | Sticky top bar |
| `top_bar` | Horizontal | `search`, `dropdown`, `pill_select`, `color_swatch`, `toggle` | 5 | Horizontal scroll chips |
| `left_sidebar` | Vertical | Bütün `filterType`-lar + `search` | 12 | Collapsible filter drawer |
| `right_sidebar` | Vertical | Bütün `filterType`-lar + `search` | 12 | Collapsible filter drawer |
| `category_header` | Horizontal | `search`, `pill_select`, `dropdown`, `toggle` | 3 | Stacked header block |
| `above_product_grid` | Horizontal | `dropdown`, `pill_select`, `toggle`, `range_slider` | 4 | Compact inline bar |

#### C. Bloklayıcı Validasiya Qaydaları (Error Codes)

| Error Code | Kateqoriya | Bloklama Şərti (Validation Rule) | Nümunə Mesaj |
| :--- | :--- | :--- | :--- |
| `VAL-MOD-001` | Modul Asılılığı | `modules.orders == true` olduqda `modules.cart` və `modules.products` mütləq `true` olmalıdır. | *"Orders modulu Cart və Products aktiv olmadan işləyə bilməz."* |
| `VAL-MOD-002` | Modul Asılılığı | `modules.filters == true` və ya `modules.search == true` ikən atribut hədəflənirsə, `modules.attributes` `true` olmalıdır. | *"Atribut əsaslı filtr/axtarış üçün Attributes modulu aktiv edilməlidir."* |
| `VAL-ATTR-001` | Atribut Tərifi | `dataType` `select` və ya `multi-select` olduqda `options` minimum **2** unikal `value` elementinə malik olmalıdır. | *"`cpu_series` atributu üçün ən azı 2 seçim təyin edilməlidir."* |
| `VAL-ATTR-002` | Atribut Tərifi | `dataType == "range"` olduqda `rangeBounds` mütləqdir və `min < max` şərti ödənməlidir. | *"`ram_gb` üçün min dəyər max dəyərdən kiçik olmalıdır."* |
| `VAL-ATTR-003` | Atribut Tərifi | `attributes[].key` və `displayName` bir mağaza daxilində unikal olmalıdır. | *"`ram_gb` atribut açarı artıq mövcuddur."* |
| `VAL-FLT-001` | Filtr Bağlantısı | `filters[].targetAttributes` içindəki hər açar `attributes[]` siyahısında (və ya `built_in:price` / `built_in:category`) mövcud olmalıdır. | *"`flt_gpu` mövcud olmayan `gpu_model` atributuna bağlanıb."* |
| `VAL-FLT-002` | Filtr İcazəsi | Hədəflənən atributun `filterable` bayrağı `true` olmalıdır. | *"`internal_note` atributu `filterable: false` olduğu üçün filtrə bağlana bilməz."* |
| `VAL-FLT-003` | Tip Uyğunluğu | `targetAttributes` atributunun `dataType`-ı seçilmiş `filterType` ilə uyğunluq matrisinə (Bölmə 2.4.A) cavab verməlidir. | *"Rəqəmsal olmayan `fabric_type` (select) atributuna `range_slider` tətbiq edilə bilməz."* |
| `VAL-FLT-004` | Vizual Uyğunluq | `filterType == "color_swatch"` seçilibsə, atributun bütün `options` elementlərində etibarlı `meta.hex` rəng kodu olmalıdır. | *"`color_swatch` filtri üçün hər seçimdə `meta.hex` göstərilməlidir."* |
| `VAL-SRC-001` | Axtarış Bağlantısı | `search[].targetAttributes` içindəki atributlar mövcud olmalı və `searchable: true` daşımalıdır; `builtInFields` + `targetAttributes` cəmi ≥ 1 olmalıdır. | *"`src_main` ən azı 1 axtarış sahəsi hədəfləməlidir."* |
| `VAL-LAY-001` | Slot İcazəsi | Seçilmiş `placementSlot` sistemdə mövcud olmalı, `layout.activeSlots` siyahısına daxil edilməli və widget tipi həmin slotda icazəli olmalıdır (məs: `header` slotunda `range_slider` qadağandır). | *"`range_slider` widget-i `header` slotunda yerləşdirilə bilməz."* |
| `VAL-LAY-002` | Slot Limiti | Eyni `placementSlot`-dakı aktiv (`enabled: true`) filtr və axtarış widget-lərinin cəmi `LayoutSlot.max_widgets` limitini aşmamalıdır. | *"`top_bar` slotu maksimum 5 widget qəbul edir (hal-hazırda 6)."* |
| `VAL-LAY-003` | Dublikat və Sıralama | Eyni slot daxilində dublikat `id`, eyni `displayName` və ya eyni `sortOrder` dəyərləri olmamalıdır; eyni `targetAttributes` + `placementSlot` cütü iki dəfə təyin edilə bilməz. | *"`left_sidebar` slotunda `sortOrder: 1` dublikatdır."* |
| `VAL-SAFE-001` | Data Bütövlüyü | Məhsullarda aktiv `ProductAttributeValue` məlumatı olan atributun `dataType`-ını dəyişmək və ya atributu silmək bloklanır (əvvəlcə bağlı filtr/dəyər təmizlənməlidir). | *"`ram_gb` atributu 24 məhsulda istifadə edildiyi üçün tipi dəyişdirilə bilməz."* |

---

## 3. PoC üçün Minimal Uğur Meyarları (Validation Gates)

Konsept sənədindəki **`Signup → Store Creation → Configuration → Product Setup → Publish → Real Usage`** funnel-inə əsaslanaraq, **Mərhələ 1 (PoC)**-dən **Mərhələ 2 (Early Product)**-yə keçid üçün **4–6 həftəlik pilot pəncərəsində** aşağıdakı **4 Gate** keçilməlidir.

### 3.1 Gate Cədvəli və Hədəf Metrikalar

| Gate | Fokus Sahəsi | Konkret Ölçülə Bilən Hədəf (Pass Threshold) | Ölçmə Metodu |
| :--- | :--- | :--- | :--- |
| **Gate 1: Funnel & Pilot Adoption** | Bizneslərin özbaşına mağaza qurub dərc etməsi | • **6–10 pilot biznes** qeydiyyatdan keçir (minimum 3 Electronics, 3 Fashion)<br>• `Store Creation → Configuration` tamamlanma: **≥ 70%**<br>• `Configuration → Publish` çevrilməsi: **≥ 60%** (minimum **4–6 canlı mağaza**)<br>• Hər canlı mağazada **≥ 15 məhsul** (dinamik atributlarla doldurulmuş)<br>• İlk konfiqurasiyadan Publish-ə qədər median vaxt: **≤ 45 dəqiqə** (developer müdaxiləsi olmadan) | Funnel event logları + DB sorğuları |
| **Gate 2: Configurability & Engine Proof** | Engine-in çevikliyi və təhlükəsizliyi | • **2 fərqli vertical** 100% eyni kod bazasında işləyir (**0** vertical-a özəl `if/else` budağı)<br>• Pilot mağazalarda cəmi **≥ 12 fərqli fərdi adlı (custom-named)** Filter və Search konfiqurasiyası istifadə olunur<br>• Minimum **2 fərqli yerləşdirmə (placement) modeli** aktiv test edilir (`left_sidebar` ağırlıqlı və `top_bar`/`category_header` ağırlıqlı)<br>• Sintetik səhv konfiqurasiya testlərində Validation Engine bloklama dəqiqliyi: **100%**<br>• Real admin istifadəsində son publish cəhdində validasiya xətası nisbəti: **< 15%**<br>• Dərc olunmuş konfiqurasiyalarla storefront runtime crash sayı: **0** | Automated test suite + `StoreConfigVersion` validation logları |
| **Gate 3: Real Usage & Commerce Execution** | Son müştəri istifadəsi və sifariş axını | • Pilot mağazalarda **≥ 25 real son-müştəri sifarişi** tamamlanır<br>• Storefront məhsul axtarış sessiyalarının **≥ 50%-də** custom Filter və ya Search widget-lərindən istifadə qeydə alınır<br>• PostgreSQL üzərində dinamik filtr + axtarış API cavab müddəti (p95): **≤ 300 ms** | Storefront analytics events + `Order` cədvəli + APM/query logs |
| **Gate 4: Qualitative Product Signal** | *"İnsanlar bunu istifadə etmək istəyirlərmi?"* | • Pilot mağaza sahiblərinin **≥ 60%-i** (ən azı 4/6 mağaza) mövcud template/custom dev əvəzinə HPS-dən istifadəyə davam etmək istədiyini bildirir<br>• Mərhələ 2 roadmap-i üçün real ehtiyacdan doğan **Top 3 təkrarlanan capability tələbi** (məs: Wishlist, Reviews, Ödəniş) sənədləşdirilir | Pilot sonu strukturlaşdırılmış müsahibə + feedback log |

### 3.2 Qərar Matrisi (Go / Iterate / No-Go)

- **GO (Mərhələ 2 — Early Product-a keçid):** Bütün 4 Gate-in minimum hədəfləri ödənilib; real sifarişlər və custom placement istifadəsi təsdiqlənib.
- **ITERATE (PoC Scope daxilində düzəliş):** Gate 2 texniki olaraq keçilib, lakin Gate 1 (məs: Configuration UX çətinliyi səbəbindən Publish < 60%) və ya Gate 3 zəifdirsə — yeni feature əlavə etmədən Admin UX və onboarding sadələşdirilir.
- **NO-GO / PIVOT:** Real bizneslər öz atribut və filtrlərini konfiqurasiya etməyə maraq göstərmirsə və ≥ 60% standart hazır template üstünlük verirsə — konsept yenidən qiymətləndirilir.

---

## 4. PoC Product Scope (In-Scope vs. Out-of-Scope)

PoC-nin əsas qaydası: **yalnız configurable engine-in və custom-named/placed Filter & Search hipotezinin sübutu üçün zəruri olan hissələri qurmaq**, ətraf funksionallığı isə qəti şəkildə kənarda saxlamaqdır.

| Funksional Sahə | **IN-SCOPE (PoC-də Mütləq Olacaqlar)** | **OUT-OF-SCOPE (PoC-də Qətiyyən Olmayacaqlar)** |
| :--- | :--- | :--- |
| **1. Multi-Tenancy & Auth** | • Mağaza (Tenant) qeydiyyatı və slug/subpath routing (`/s/{store_slug}`)<br>• Mağaza admin girişi (sadə email + password / JWT)<br>• Cədvəl səviyyəsində `store_id` izolyasiyası | • Custom domain (DNS/SSL) bağlama<br>• Çoxlu admin rolları (RBAC) və komanda icazələri<br>• OAuth / SSO inteqrasiyaları |
| **2. Configuration & Validation Engine** | • Aktiv edilən modulların (`modules`) idarəedilməsi<br>• Deklarativ JSON Schema və versiyalama (`DRAFT` / `PUBLISHED`)<br>• Tam deterministik Validation Engine (`VAL-*` qaydaları)<br>• Admin UI forması + qabaqcıl istifadəçi üçün JSON Preview/Edit | • **AI Natural Language interfeysi** (konfiqurasiya əvvəl manual UI/JSON ilə yoxlanılır)<br>• A/B test konfiqurasiyaları və ya zamanlanmış publish |
| **3. Catalog & Dynamic Attributes** | • İyerarxik Kateqoriyalar (`Category`)<br>• Sadə `Product` CRUD (title, SKU, price, stock, images, category)<br>• 5 tipdə dinamik atribut (`select`, `multi-select`, `range`, `boolean`, `text`) və mağaza səviyyəsində sərbəst adlandırma | • Mürəkkəb SKU-matris variantları (hər ölçüyə ayrı barkod/qiymət/anbar — PoC-də bunlar atribut kimi idarə olunur)<br>• Toplu Excel/CSV import-export<br>• Çoxlu anbar (Multi-warehouse) və ya rəqəmsal məhsullar |
| **4. Filter & Search (Əsas Fokus)** | • Biznes sahibinin verdiyi **istənilən `displayName`** ilə filtr və axtarış blokları<br>• 6 əsas `placementSlot`-dan istənilən birinə bağlama (`header`, `top_bar`, `left_sidebar`, `right_sidebar`, `category_header`, `above_product_grid`)<br>• PostgreSQL B-Tree/GIN sorğuları ilə real-time filtrasiya və axtarış | • **Elasticsearch / OpenSearch / Algolia**<br>• Sinonim lüğəti, typo-tolerance (fuzzy ML ranking), vektor/semantik axtarış<br>• Fərdi analitik klik-heatmap |
| **5. Storefront Rendering** | • Konfiqurasiya əsaslı dinamik layout renderer (yalnız `activeSlots` və `enabled` widget-ləri göstərir)<br>• Məhsul kataloqu, kateqoriya filtrasiyası, məhsul detal səhifəsi (dinamik atribut cədvəli ilə)<br>• Responsive (Desktop + Mobil drawer/scroll) | • **Mürəkkəb tema / drag-and-drop səhifə dizayneri**<br>• Fərdi CSS/HTML kod redaktoru<br>• Çoxdillilik (i18n) və ya avtomatik valyuta konvertasiyası |
| **6. Cart & Orders** | • Anonim sessiya əsaslı Səbət (`Cart`, `CartItem`)<br>• Sadə Checkout forması (ad, telefon, ünvan, qeyd)<br>• Ödəniş üsulu kimi yalnız *"Qapıda ödəniş"* və ya *"Manual köçürmə"*<br>• Admin paneldə sifariş siyahısı və status yeniləmə (`PENDING → CONFIRMED → COMPLETED`) | • **Onlayn ödəniş şlüzləri** (Stripe, KapitalBank, PashaPay və s.)<br>• **Kuryer / çatdırılma API-ləri** (Wolt, Bolt, poçt izləmə)<br>• Müştəri şəxsi kabineti (Customer accounts), Wishlist, Reviews, Kuponlar/Endirim kampaniyaları<br>• **B2B qiymətqoyma, ƏDV/vergi hesablanması, elektron qaimə** |
| **7. İnfrastruktur & Arxitektura** | • **Modular Monolith** (tək backend tətbiqi + SPA/SSR frontend)<br>• Tək **PostgreSQL** bazası (normallaşdırılmış cədvəllər + `JSONB` konfiqurasiya)<br>• Sadə Docker Compose / single-node deploy | • **Redis** (paylanmış keş)<br>• **RabbitMQ / Kafka** (event bus)<br>• **Microservices** arxitekturası və Kubernetes klasteri |

---

## 5. PoC Texniki Arxitektura Qeydi (Implementation Readiness)

Kodlaşdırma mərhələsinə dərhal başlamaq üçün tövsiyə olunan icra sərhədləri:

1. **Backend (Modular Monolith):** Daxili modul sərhədləri (`config_engine`, `catalog`, `discovery`, `cart_orders`, `tenancy`) aydın ayrılmalıdır ki, gələcəkdə Mərhələ 4–5-də zərurət yaranarsa servisə ayırmaq mümkün olsun, lakin PoC-də bütün çağırışlar prosesdaxili (in-process) və tək PostgreSQL tranzaksiyası içində icra edilir.
2. **Discovery Query Builder:** Storefront-dan gələn filtr sorğuları (`GET /api/storefront/{slug}/products?flt_ram_range=16..32&flt_cpu=intel_i7&q=thinkpad`) `PUBLISHED` `StoreConfigVersion` əsasında dinamik SQL `WHERE` / `EXISTS` şərtlərinə tərcümə olunur. Yalnız həmin mağazanın konfiqurasiyasında `enabled: true` olan filtr/axtarış ID-ləri qəbul edilir — konfiqurasiyadan kənar parametrlər rədd edilir.
3. **Slot-Driven Storefront:** Frontend səhifə şablonu sabit 6 slot konteynerindən (`SlotContainer name="..."`) ibarət olur. Hər konteyner `GET /api/storefront/{slug}/config` cavabındakı `filters` və `search` massivlərini `placementSlot` və `sortOrder` üzrə süzüb uyğun UI komponentini (`RangeSlider`, `CheckboxList`, `PillSelect`, `ColorSwatch`, `SearchInput`) render edir.
