use std::collections::HashSet;

use serde_json::{json, Map, Value};

const DEFAULT_MODULES: &[(&str, bool)] = &[
    ("products", true),
    ("categories", true),
    ("brands", true),
    ("attributes", true),
    ("filters", true),
    ("search", true),
    ("cart", true),
    ("orders", true),
    ("banners", true),
    ("wishlist", true),
    ("compare", false),
    ("reviews", true),
    ("coupons", true),
    ("shipping", true),
    ("variants", true),
    ("customers", true),
    ("support", true),
];

const VALID_SLOTS: &[&str] = &[
    "header",
    "top_bar",
    "left_sidebar",
    "right_sidebar",
    "above_product_grid",
    "category_header",
];
const REQUIRED_SLOTS: &[&str] = &["header", "left_sidebar", "top_bar"];

const ALLOWED_HEADER_BLOCK_TYPES: &[&str] = &[
    "logo",
    "catalog_button",
    "search_bar",
    "nav_links",
    "header_filters",
    "help_trigger",
    "language_switcher",
    "account_trigger",
    "wishlist_trigger",
    "cart_trigger",
    "cta_button",
];

const ALLOWED_MAIN_BLOCK_TYPES: &[&str] = &[
    "hero_banner",
    "hero_slider",
    "video_hero",
    "split_editorial",
    "promo_split",
    "category_bento",
    "brand_marquee",
    "trust_badges",
    "featured_products",
    "tabbed_products",
    "story_strip",
    "flash_deal_carousel",
    "horizontal_product_rail",
    "promo_bento_grid",
    "recently_viewed",
    "testimonials_strip",
    "catalog_explorer",
    "faq_accordion",
    "newsletter_cta",
    "section_divider",
    "section_spacer",
];

const ALLOWED_PDP_BLOCK_TYPES: &[&str] = &[
    "breadcrumb_trail",
    "product_summary",
    "variant_selector",
    "buy_actions",
    "trust_strip",
    "spec_table",
    "usage_guide",
    "reviews_section",
    "related_products",
];

const ALLOWED_SIDEBAR_BLOCK_TYPES: &[&str] = &[
    "sidebar_search",
    "filter_group",
    "sidebar_promo_card",
];

const ALLOWED_CART_DRAWER_BLOCK_TYPES: &[&str] = &[
    "cart_free_shipping_bar",
    "cart_items_list",
    "cart_coupon_hint",
    "cart_upsell_strip",
    "cart_summary_footer",
];

const ALLOWED_FOOTER_BLOCK_TYPES: &[&str] = &[
    "brand_about_column",
    "footer_nav_column",
    "contact_hours_column",
    "payment_badges_column",
];

const ALLOWED_CARD_STYLES: &[&str] = &[
    "flat_minimal",
    "clean_bordered",
    "soft_shadow",
    "frosted_glass",
];
const ALLOWED_CARD_RADII: &[&str] = &["sharp", "soft", "rounded", "pill"];
const ALLOWED_CARD_IMAGE_RATIOS: &[&str] = &["1:1", "4:5", "4:3", "2:3"];
const ALLOWED_BUTTON_VARIANTS: &[&str] = &[
    "solid_sharp",
    "solid_rounded",
    "pill_filled",
    "outline_minimal",
];
const ALLOWED_BADGE_STYLES: &[&str] = &["soft_pill", "solid_tag", "outline_mono"];
const ALLOWED_HEADER_HEIGHTS: &[&str] = &["compact", "standard", "tall"];
const ALLOWED_HEADER_LAYOUT_VARIANTS: &[&str] = &[
    "default",
    "centered_logo",
    "split_nav",
    "minimal",
    "classic",
    "retail_two_row",
    "retail_marketplace",
    "luxury_editorial",
    "floating_pill",
    "double_deck",
];
const ALLOWED_PDP_GALLERY_LAYOUTS: &[&str] = &["thumbnails_bottom", "thumbnails_left", "stack"];
const ALLOWED_SIDEBAR_POSITIONS: &[&str] = &["left", "right", "both", "none"];
const ALLOWED_FOOTER_TONES: &[&str] = &["surface", "dark", "glass"];
const ALLOWED_DATA_TYPES: &[&str] = &["select", "multi-select", "range", "boolean", "text"];
const ALLOWED_SEARCH_FIELDS: &[&str] = &["title", "sku", "description"];

pub const ALLOWED_FONTS: &[&str] = &[
    "Inter",
    "Manrope",
    "Plus Jakarta Sans",
    "Playfair Display",
    "Cormorant Garamond",
    "Montserrat",
    "Rubik",
    "Lora",
    "IBM Plex Sans",
    "Onest",
];

pub const VERIFIED_ICONS: &[&str] = &[
    "lucide:truck",
    "lucide:shield-check",
    "lucide:sparkles",
    "lucide:clock",
    "lucide:refresh-cw",
    "lucide:headphones",
    "lucide:credit-card",
    "lucide:package",
    "lucide:heart",
    "lucide:star",
    "lucide:search",
    "lucide:shopping-bag",
    "lucide:map-pin",
    "lucide:award",
    "lucide:check-circle",
    "lucide:zap",
];

pub const VERIFIED_STOCK_PHOTOS: &[(&str, &str)] = &[
    ("https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1600&q=80", "beauty perfume luxury bottle fragrance"),
    ("https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1600&q=80", "beauty cosmetics makeup flat lay luxury"),
    ("https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=1600&q=80", "beauty skincare serum amber bottle"),
    ("https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1600&q=80", "beauty skincare cream jar cosmetic"),
    ("https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1600&q=80", "electronics headphones audio studio"),
    ("https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80", "electronics watch minimalist accessory"),
    ("https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1600&q=80", "electronics smartwatch modern tech"),
    ("https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1600&q=80", "electronics laptop desk workspace"),
    ("https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1600&q=80", "fashion sneakers shoes athletic"),
    ("https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1600&q=80", "fashion jacket leather outerwear"),
    ("https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=1600&q=80", "fashion handbag bag luxury leather"),
    ("https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80", "fashion clothing rack boutique apparel"),
    ("https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1600&q=80", "home sofa furniture interior living"),
    ("https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1600&q=80", "home lamp lighting minimalist decor"),
    ("https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1600&q=80", "home ceramic vase decor handcrafted"),
    ("https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1600&q=80", "home interior scandinavian warm furniture"),
    ("https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1600&q=80", "minimal chair shadow design"),
    ("https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1600&q=80", "minimal wall art neutral decor"),
    ("https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1600&q=80", "minimal interior bedroom workspace"),
    ("https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=1600&q=80", "minimal camera vintage photography"),
    ("https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80", "lifestyle boutique store retail interior"),
    ("https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80", "lifestyle shopping bags fashion outdoor"),
    ("https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=1600&q=80", "lifestyle sneakers outdoor sport"),
    ("https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=80", "lifestyle coffee cafe morning table"),
    ("https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1600&q=80", "banner sale hero promo commerce"),
    ("https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1600&q=80", "banner fashion showroom store wide"),
    ("https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1600&q=80", "banner workspace tech laptop wide"),
    ("https://images.unsplash.com/photo-1522204523234-8729aa6e3d5f?auto=format&fit=crop&w=1600&q=80", "banner flat lay studio commerce wide"),
];

pub const MOOD_KEYS: &[&str] = &[
    "dark_luxury",
    "bright_minimal",
    "editorial_warm",
    "modern_clean",
    "botanical_fresh",
    "urban_bold",
];

struct MoodPalette {
    background: &'static str,
    surface: &'static str,
    primary: &'static str,
    on_primary: &'static str,
    accent: &'static str,
    text_primary: &'static str,
    text_secondary: &'static str,
    border: &'static str,
    heading_font: &'static str,
    body_font: &'static str,
    mono_font: &'static str,
    images: &'static [&'static str],
    lottie_url: &'static str,
}

fn resolve_mood(preferred_mood: Option<&str>) -> (&'static str, MoodPalette) {
    let key = preferred_mood
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();

    match key.as_str() {
        "dark_luxury" => (
            "dark_luxury",
            MoodPalette {
                background: "#0B0B0D",
                surface: "#16161A",
                primary: "#D4AF37",
                on_primary: "#0B0B0D",
                accent: "#B8962E",
                text_primary: "#F5F3EE",
                text_secondary: "#B5B0A6",
                border: "#2A2A31",
                heading_font: "Cormorant Garamond",
                body_font: "Manrope",
                mono_font: "IBM Plex Sans",
                images: &[
                    "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1600&q=80",
                ],
                lottie_url: "https://assets2.lottiefiles.com/packages/lf20_u4yrau.json",
            },
        ),
        "bright_minimal" => (
            "bright_minimal",
            MoodPalette {
                background: "#FFFFFF",
                surface: "#F7F7F8",
                primary: "#111827",
                on_primary: "#FFFFFF",
                accent: "#4B5563",
                text_primary: "#111827",
                text_secondary: "#4B5563",
                border: "#E5E7EB",
                heading_font: "Plus Jakarta Sans",
                body_font: "Inter",
                mono_font: "IBM Plex Sans",
                images: &[
                    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80",
                ],
                lottie_url: "https://assets10.lottiefiles.com/packages/lf20_jbrw3hcz.json",
            },
        ),
        "editorial_warm" => (
            "editorial_warm",
            MoodPalette {
                background: "#FAF6F0",
                surface: "#F2EBE0",
                primary: "#5C3A21",
                on_primary: "#FAF6F0",
                accent: "#9A6B4C",
                text_primary: "#2C211A",
                text_secondary: "#665347",
                border: "#DFD3C3",
                heading_font: "Playfair Display",
                body_font: "Lora",
                mono_font: "IBM Plex Sans",
                images: &[
                    "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1600&q=80",
                ],
                lottie_url: "https://assets9.lottiefiles.com/packages/lf20_touohxv0.json",
            },
        ),
        "botanical_fresh" => (
            "botanical_fresh",
            MoodPalette {
                background: "#F5F8F4",
                surface: "#FFFFFF",
                primary: "#1F4D3A",
                on_primary: "#FFFFFF",
                accent: "#5C8D6B",
                text_primary: "#1B2A22",
                text_secondary: "#4D6155",
                border: "#D4E0D7",
                heading_font: "Lora",
                body_font: "Manrope",
                mono_font: "IBM Plex Sans",
                images: &[
                    "https://images.unsplash.com/photo-1470058869958-2a77ade41c02?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1463320726281-696a485928c7?auto=format&fit=crop&w=1600&q=80",
                ],
                lottie_url: "https://assets5.lottiefiles.com/packages/lf20_jmgekfqg.json",
            },
        ),
        "urban_bold" => (
            "urban_bold",
            MoodPalette {
                background: "#111111",
                surface: "#1D1D1F",
                primary: "#FF5A1F",
                on_primary: "#111111",
                accent: "#FACC15",
                text_primary: "#F9FAFB",
                text_secondary: "#A1A1AA",
                border: "#2E2E32",
                heading_font: "Montserrat",
                body_font: "Rubik",
                mono_font: "IBM Plex Sans",
                images: &[
                    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80",
                ],
                lottie_url: "https://assets8.lottiefiles.com/packages/lf20_V9t630.json",
            },
        ),
        _ => (
            "modern_clean",
            MoodPalette {
                background: "#F8FAFC",
                surface: "#FFFFFF",
                primary: "#0F172A",
                on_primary: "#FFFFFF",
                accent: "#2563EB",
                text_primary: "#0F172A",
                text_secondary: "#475569",
                border: "#E2E8F0",
                heading_font: "Onest",
                body_font: "Inter",
                mono_font: "IBM Plex Sans",
                images: &[
                    "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1468495244123-6c6c332eeece?auto=format&fit=crop&w=1600&q=80",
                    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1600&q=80",
                ],
                lottie_url: "https://assets3.lottiefiles.com/packages/lf20_w51pcehl.json",
            },
        ),
    }
}

pub fn registry_summary() -> Value {
    let verified_images: Vec<Value> = VERIFIED_STOCK_PHOTOS
        .iter()
        .map(|(url, tags)| json!({ "url": url, "tags": tags }))
        .collect();
    json!({
        "moods": MOOD_KEYS,
        "fonts": ALLOWED_FONTS,
        "icons": VERIFIED_ICONS,
        "verifiedImages": verified_images,
    })
}

pub fn sanitize_and_ground(
    config: &mut Value,
    store_id: &str,
    mood: Option<&str>,
    language: Option<&str>,
    brand_name: Option<&str>,
) {
    if !config.is_object() {
        *config = Value::Object(Map::new());
    }

    let lang = language
        .map(str::trim)
        .filter(|l| matches!(*l, "az" | "en" | "ru"))
        .unwrap_or("en");
    let clean_brand = brand_name
        .map(str::trim)
        .filter(|b| !b.is_empty());
    let (mood_key, palette) = resolve_mood(mood);
    let doc = config.as_object_mut().expect("guaranteed object above");

    doc.insert("schemaVersion".to_string(), json!("1.0"));
    if !store_id.trim().is_empty() {
        doc.insert("storeId".to_string(), json!(store_id));
    }

    let modules = normalize_modules(doc.remove("modules"));
    let search_enabled = modules
        .get("search")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    let filters_enabled = modules
        .get("filters")
        .and_then(Value::as_bool)
        .unwrap_or(true);
    doc.insert("modules".to_string(), Value::Object(modules));

    let attributes = normalize_attributes(doc.remove("attributes"));
    let filterable_types: std::collections::HashMap<String, (String, String)> = attributes
        .iter()
        .filter_map(|a| {
            let key = a.get("key")?.as_str()?.to_string();
            let dt = a.get("dataType")?.as_str()?.to_string();
            let dn = a
                .get("displayName")
                .and_then(Value::as_str)
                .unwrap_or(&key)
                .to_string();
            let filterable = a.get("filterable").and_then(Value::as_bool).unwrap_or(true);
            if filterable { Some((key, (dt, dn))) } else { None }
        })
        .collect();
    let searchable_keys: HashSet<String> = attributes
        .iter()
        .filter_map(|a| {
            let key = a.get("key")?.as_str()?.to_string();
            let searchable = a.get("searchable").and_then(Value::as_bool).unwrap_or(false);
            if searchable { Some(key) } else { None }
        })
        .collect();
    doc.insert("attributes".to_string(), Value::Array(attributes));

    let filters = normalize_filters(doc.remove("filters"), &filterable_types, filters_enabled, lang);
    doc.insert("filters".to_string(), Value::Array(filters));

    let search = normalize_search_widgets(doc.remove("search"), &searchable_keys, search_enabled);
    doc.insert("search".to_string(), Value::Array(search));

    if let Some(nav) = doc.remove("navigation") {
        if !nav.is_null() {
            doc.insert(
                "navigation".to_string(),
                Value::Array(normalize_object_array(Some(nav))),
            );
        }
    }

    if let Some(banners) = doc.remove("banners") {
        if !banners.is_null() {
            doc.insert(
                "banners".to_string(),
                Value::Array(normalize_object_array(Some(banners))),
            );
        }
    }

    if let Some(shipping) = doc.remove("shippingMethods") {
        if !shipping.is_null() {
            doc.insert(
                "shippingMethods".to_string(),
                Value::Array(normalize_shipping_methods(Some(shipping))),
            );
        }
    }

    let layout = normalize_layout(doc.remove("layout"), lang);
    doc.insert("layout".to_string(), Value::Object(layout));

    let theme = normalize_theme(doc.remove("theme"), mood_key, &palette);
    doc.insert("theme".to_string(), Value::Object(theme));

    let mut semantic = normalize_semantic_layout(
        doc.remove("semanticLayout"),
        mood_key,
        &palette,
        lang,
        clean_brand,
    );
    ensure_unique_block_ids(&mut semantic);
    doc.insert("semanticLayout".to_string(), Value::Object(semantic));

    sanitize_strings_and_urls(config, &palette);
}

fn normalize_modules(raw: Option<Value>) -> Map<String, Value> {
    let raw_obj = raw.and_then(|v| match v {
        Value::Object(m) => Some(m),
        _ => None,
    });

    let mut out = Map::new();
    for (key, default_val) in DEFAULT_MODULES {
        let enabled = raw_obj
            .as_ref()
            .and_then(|m| m.get(*key))
            .and_then(Value::as_bool)
            .unwrap_or(*default_val);
        out.insert((*key).to_string(), Value::Bool(enabled));
    }
    out
}

fn normalize_object_array(raw: Option<Value>) -> Vec<Value> {
    match raw {
        Some(Value::Array(items)) => items.into_iter().filter(Value::is_object).collect(),
        _ => Vec::new(),
    }
}

fn normalize_layout(raw: Option<Value>, lang: &str) -> Map<String, Value> {
    let mut layout = match raw {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };

    let mut seen = HashSet::new();
    let mut slots = Vec::new();
    if let Some(Value::Array(arr)) = layout.remove("activeSlots") {
        for item in arr {
            if let Some(s) = item.as_str() {
                if VALID_SLOTS.contains(&s) && seen.insert(s.to_string()) {
                    slots.push(Value::String(s.to_string()));
                }
            }
        }
    }

    for req in REQUIRED_SLOTS {
        if seen.insert((*req).to_string()) {
            slots.push(Value::String((*req).to_string()));
        }
    }

    layout.insert("activeSlots".to_string(), Value::Array(slots));

    let mut slot_titles = match layout.remove("slotTitles") {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };
    let left_empty = slot_titles
        .get("left_sidebar")
        .and_then(Value::as_str)
        .map(|s| s.trim().is_empty())
        .unwrap_or(true);
    if left_empty {
        let localized_filters = match lang {
            "az" => "Filtrlər",
            "ru" => "Фильтры",
            _ => "Filters",
        };
        slot_titles.insert("left_sidebar".to_string(), json!(localized_filters));
    }
    layout.insert("slotTitles".to_string(), Value::Object(slot_titles));

    layout
}

fn normalize_shipping_methods(raw: Option<Value>) -> Vec<Value> {
    normalize_object_array(raw)
        .into_iter()
        .enumerate()
        .map(|(idx, mut value)| {
            if let Some(m) = value.as_object_mut() {
                let id_empty = m
                    .get("id")
                    .and_then(Value::as_str)
                    .map(|s| s.trim().is_empty())
                    .unwrap_or(true);
                if id_empty {
                    m.insert("id".to_string(), json!(format!("ship-{}", idx + 1)));
                }

                let name_empty = m
                    .get("name")
                    .and_then(Value::as_str)
                    .map(|s| s.trim().is_empty())
                    .unwrap_or(true);
                if name_empty {
                    m.insert("name".to_string(), json!("Standard Shipping"));
                }

                let price = m.get("price").and_then(Value::as_f64).unwrap_or(0.0).max(0.0);
                m.insert("price".to_string(), json!(price));

                let enabled = m.get("enabled").and_then(Value::as_bool).unwrap_or(true);
                m.insert("enabled".to_string(), Value::Bool(enabled));

                let same_day = m
                    .get("sameDayEligible")
                    .and_then(Value::as_bool)
                    .unwrap_or(false);
                m.insert("sameDayEligible".to_string(), Value::Bool(same_day));

                let is_pickup = m.get("isPickup").and_then(Value::as_bool).unwrap_or(false);
                m.insert("isPickup".to_string(), Value::Bool(is_pickup));

                let cutoff = match m.get("cutOffHour") {
                    Some(Value::Number(n)) => n
                        .as_i64()
                        .filter(|h| (0..=23).contains(h))
                        .map(Value::from)
                        .unwrap_or(Value::Null),
                    _ => Value::Null,
                };
                m.insert("cutOffHour".to_string(), cutoff);
            }
            value
        })
        .collect()
}

fn normalize_theme(
    raw: Option<Value>,
    mood_key: &str,
    palette: &MoodPalette,
) -> Map<String, Value> {
    let mut theme = match raw {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };

    let preset_empty = theme
        .get("presetId")
        .and_then(Value::as_str)
        .map(|s| s.trim().is_empty())
        .unwrap_or(true);
    if preset_empty {
        theme.insert("presetId".to_string(), json!(mood_key));
    }

    let mut colors = match theme.remove("colors") {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };

    let defaults = [
        ("background", palette.background),
        ("surface", palette.surface),
        ("primary", palette.primary),
        ("onPrimary", palette.on_primary),
        ("accent", palette.accent),
        ("textPrimary", palette.text_primary),
        ("textSecondary", palette.text_secondary),
        ("border", palette.border),
    ];

    for (key, fallback) in defaults {
        let valid = colors
            .get(key)
            .and_then(Value::as_str)
            .map(is_valid_hex_color)
            .unwrap_or(false);
        if !valid {
            colors.insert(key.to_string(), json!(fallback));
        }
    }

    enforce_contrast(&mut colors, "textPrimary", "background", "#111827", "#F9FAFB");
    enforce_contrast(&mut colors, "textPrimary", "surface", "#111827", "#F9FAFB");
    enforce_contrast(&mut colors, "onPrimary", "primary", "#111827", "#FFFFFF");
    theme.insert("colors".to_string(), Value::Object(colors));

    let mut typo = match theme.remove("typography") {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };

    ensure_allowed_font(&mut typo, "headingFont", palette.heading_font);
    ensure_allowed_font(&mut typo, "bodyFont", palette.body_font);
    ensure_allowed_font(&mut typo, "monoFont", palette.mono_font);

    if let Some(label_font) = typo.get("labelFont").and_then(Value::as_str) {
        if !ALLOWED_FONTS.contains(&label_font) {
            let body_font = typo
                .get("bodyFont")
                .and_then(Value::as_str)
                .unwrap_or(palette.body_font)
                .to_string();
            typo.insert("labelFont".to_string(), Value::String(body_font));
        }
    }

    theme.insert("typography".to_string(), Value::Object(typo));

    let mut components = match theme.remove("components") {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };
    enforce_allowed_enum(
        &mut components,
        "cardStyle",
        ALLOWED_CARD_STYLES,
        "clean_bordered",
        |v| match v {
            "bordered" | "clean" => Some("clean_bordered"),
            "flat" | "minimal" => Some("flat_minimal"),
            "shadow" | "elevated" => Some("soft_shadow"),
            "glass" | "frosted" => Some("frosted_glass"),
            _ => None,
        },
    );
    enforce_allowed_enum(
        &mut components,
        "cardRadius",
        ALLOWED_CARD_RADII,
        "rounded",
        |v| match v {
            "none" | "square" => Some("sharp"),
            "small" | "sm" => Some("soft"),
            "medium" | "md" | "lg" | "large" => Some("rounded"),
            "full" => Some("pill"),
            _ => None,
        },
    );
    enforce_allowed_enum(
        &mut components,
        "cardImageRatio",
        ALLOWED_CARD_IMAGE_RATIOS,
        "4:5",
        |v| match v {
            "square" => Some("1:1"),
            "portrait" => Some("4:5"),
            "landscape" | "banner" | "16:9" => Some("4:3"),
            _ => None,
        },
    );
    enforce_allowed_enum(
        &mut components,
        "buttonVariant",
        ALLOWED_BUTTON_VARIANTS,
        "solid_rounded",
        |v| match v {
            "solid" | "primary" | "filled" => Some("solid_rounded"),
            "sharp" => Some("solid_sharp"),
            "pill" => Some("pill_filled"),
            "outline" | "ghost" => Some("outline_minimal"),
            _ => None,
        },
    );
    enforce_allowed_enum(
        &mut components,
        "badgeStyle",
        ALLOWED_BADGE_STYLES,
        "soft_pill",
        |v| match v {
            "subtle" | "soft" | "pill" => Some("soft_pill"),
            "solid" | "filled" => Some("solid_tag"),
            "outline" | "bordered" => Some("outline_mono"),
            _ => None,
        },
    );
    let mut product_card = match theme.remove("productCard").or_else(|| components.remove("productCard")) {
        Some(Value::Object(pc)) => pc,
        _ => Map::new(),
    };
    let dc = product_card
        .get("desktopColumns")
        .and_then(Value::as_i64)
        .map(|n| if n < 2 { 3 } else { n.clamp(2, 6) })
        .unwrap_or(3);
    product_card.insert("desktopColumns".to_string(), json!(dc));
    let mc = product_card
        .get("mobileColumns")
        .and_then(Value::as_i64)
        .map(|n| n.clamp(1, 3))
        .unwrap_or(2);
    product_card.insert("mobileColumns".to_string(), json!(mc));
    ensure_default_bool(&mut product_card, "showQuickAdd", true);
    ensure_default_bool(&mut product_card, "showQuickView", true);
    ensure_default_bool(&mut product_card, "showRating", true);
    ensure_default_bool(&mut product_card, "showInstallmentBadge", true);
    if !product_card.contains_key("installmentMonths") {
        product_card.insert("installmentMonths".to_string(), json!(12));
    }
    ensure_default_bool(&mut product_card, "showFreeShippingBadge", true);
    sanitize_product_card(&mut product_card);
    theme.insert("productCard".to_string(), Value::Object(product_card));
    theme.insert("components".to_string(), Value::Object(components));

    if !matches!(theme.get("effects"), Some(Value::Object(_))) {
        theme.insert(
            "effects".to_string(),
            json!({ "enableGlassmorphism": true }),
        );
    }

    theme
}

fn ensure_allowed_font(typo: &mut Map<String, Value>, key: &str, fallback: &str) {
    let valid = typo
        .get(key)
        .and_then(Value::as_str)
        .map(|f| ALLOWED_FONTS.contains(&f))
        .unwrap_or(false);
    if !valid {
        typo.insert(key.to_string(), json!(fallback));
    }
}

fn normalize_semantic_layout(
    raw: Option<Value>,
    mood_key: &str,
    palette: &MoodPalette,
    lang: &str,
    brand_name: Option<&str>,
) -> Map<String, Value> {
    let mut semantic = match raw {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };

    let mut header = take_object(&mut semantic, "header");
    enforce_allowed_enum(&mut header, "height", ALLOWED_HEADER_HEIGHTS, "standard", |_| None);
    let default_header_variant = match mood_key {
        "dark_luxury" | "editorial_warm" => "luxury_editorial",
        "modern_clean" | "bright_minimal" => "floating_pill",
        "urban_bold" => "double_deck",
        _ => "retail_marketplace",
    };
    enforce_allowed_enum(
        &mut header,
        "layoutVariant",
        ALLOWED_HEADER_LAYOUT_VARIANTS,
        default_header_variant,
        |v| match v {
            "default" | "classic" | "standard" => Some(default_header_variant),
            "centered" => Some("luxury_editorial"),
            "split" => Some("double_deck"),
            _ => None,
        },
    );
    ensure_default_bool(&mut header, "sticky", true);
    ensure_default_bool(&mut header, "showCategoryRibbon", true);
    let mut left_blocks = normalize_zone_blocks(
        header.remove("leftBlocks"),
        ALLOWED_HEADER_BLOCK_TYPES,
        8,
    );
    let mut center_blocks = normalize_zone_blocks(
        header.remove("centerBlocks"),
        ALLOWED_HEADER_BLOCK_TYPES,
        8,
    );
    if center_blocks.is_empty() {
        center_blocks.push(json!({
            "id": "header-search-bar",
            "type": "search_bar",
            "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
        center_blocks.push(json!({
            "id": "header-nav-links",
            "type": "nav_links",
            "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
    }
    let mut right_blocks = normalize_zone_blocks(
        header.remove("rightBlocks"),
        ALLOWED_HEADER_BLOCK_TYPES,
        8,
    );
    ensure_required_block(&mut left_blocks, "logo", "header-logo");
    if !right_blocks.iter().any(|b| b.get("type").and_then(Value::as_str) == Some("wishlist_trigger")) {
        right_blocks.push(json!({
            "id": "header-wishlist",
            "type": "wishlist_trigger",
            "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
    }
    if !right_blocks.iter().any(|b| b.get("type").and_then(Value::as_str) == Some("account_trigger")) {
        right_blocks.push(json!({
            "id": "header-account",
            "type": "account_trigger",
            "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
    }
    ensure_required_block(&mut right_blocks, "cart_trigger", "header-cart-trigger");
    header.insert("leftBlocks".to_string(), Value::Array(left_blocks));
    header.insert("centerBlocks".to_string(), Value::Array(center_blocks));
    header.insert("rightBlocks".to_string(), Value::Array(right_blocks));
    semantic.insert("header".to_string(), Value::Object(header));

    let mut main = take_object(&mut semantic, "main");
    let mut sections = normalize_zone_blocks(
        main.remove("sections"),
        ALLOWED_MAIN_BLOCK_TYPES,
        32,
    );
    let has_hero = sections.iter().any(|b| {
        matches!(
            b.get("type").and_then(Value::as_str),
            Some("hero_banner" | "hero_slider" | "video_hero")
        )
    });
    if !has_hero {
        let (title, subtitle, cta) = match lang {
            "az" => ("Yeni kolleksiya", "Sürətli çatdırılma və zəmanətli keyfiyyət.", "Kataloqa bax"),
            "ru" => ("Новая коллекция", "Быстрая доставка и гарантия качества.", "Смотреть каталог"),
            _ => ("New Collection", "Fast delivery and guaranteed quality.", "Explore Catalog"),
        };
        sections.insert(0, json!({
            "id": "main-hero-banner",
            "type": "hero_banner",
            "title": title,
            "subtitle": subtitle,
            "ctaLabel": cta,
            "ctaUrl": "#catalog",
            "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
    }
    ensure_required_block(&mut sections, "catalog_explorer", "main-catalog-explorer");
    if !sections.iter().any(|b| b.get("type").and_then(Value::as_str) == Some("trust_badges")) {
        let trust_title = match lang {
            "az" => "Niyə bizi seçirlər",
            "ru" => "Почему выбирают нас",
            _ => "Why Choose Us",
        };
        sections.push(json!({
            "id": "main-trust-badges",
            "type": "trust_badges",
            "title": trust_title,
            "columnsDesktop": 4, "columnsTablet": 2, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
    }
    if !sections.iter().any(|b| b.get("type").and_then(Value::as_str) == Some("newsletter_cta")) {
        let (news_title, news_subtitle, news_cta) = match lang {
            "az" => ("Yeniliklərdən xəbərdar olun", "Xüsusi təkliflər və yeni elanlar üçün abunə olun.", "Abunə ol"),
            "ru" => ("Будьте в курсе новинок", "Подпишитесь на специальные предложения и новости.", "Подписаться"),
            _ => ("Stay Updated", "Subscribe for special offers and new arrivals.", "Subscribe"),
        };
        sections.push(json!({
            "id": "main-newsletter-cta",
            "type": "newsletter_cta",
            "title": news_title,
            "subtitle": news_subtitle,
            "ctaLabel": news_cta,
            "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
            "enabled": true, "visibleDesktop": true, "visibleMobile": true
        }));
    }
    ensure_hero_copy(&mut sections, lang, brand_name);
    ensure_hero_variant_and_wave2(&mut sections, mood_key, lang);
    for section in sections.iter_mut() {
        if let Some(obj) = section.as_object_mut() {
            let btype = obj
                .get("type")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            if matches!(btype.as_str(), "promo_split" | "split_editorial" | "newsletter_cta") {
                let style_entry = obj
                    .entry("sectionStyle".to_string())
                    .or_insert_with(|| json!({}));
                if let Some(style_obj) = style_entry.as_object_mut() {
                    if !style_obj.contains_key("dividerTop") && btype == "promo_split" {
                        style_obj.insert("dividerTop".to_string(), json!("curve"));
                    }
                    if !style_obj.contains_key("dividerBottom") && matches!(btype.as_str(), "promo_split" | "split_editorial") {
                        style_obj.insert("dividerBottom".to_string(), json!("wave"));
                    }
                    if !style_obj.contains_key("dividerTop") && btype == "newsletter_cta" {
                        style_obj.insert("dividerTop".to_string(), json!("wave_gentle"));
                    }
                }
            }
        }
    }
    assign_fallback_media(&mut sections, palette);
    main.insert("sections".to_string(), Value::Array(sections));
    semantic.insert("main".to_string(), Value::Object(main));

    let mut pdp = take_object(&mut semantic, "pdp");
    enforce_allowed_enum(
        &mut pdp,
        "galleryLayout",
        ALLOWED_PDP_GALLERY_LAYOUTS,
        "thumbnails_bottom",
        |_| None,
    );
    let mut pdp_blocks = normalize_zone_blocks(pdp.remove("blocks"), ALLOWED_PDP_BLOCK_TYPES, 20);
    ensure_required_block(&mut pdp_blocks, "product_summary", "pdp-product_summary");
    ensure_required_block(&mut pdp_blocks, "buy_actions", "pdp-buy_actions");
    pdp.insert("blocks".to_string(), Value::Array(pdp_blocks));
    semantic.insert("pdp".to_string(), Value::Object(pdp));

    let mut aside = take_object(&mut semantic, "aside");
    enforce_allowed_enum(
        &mut aside,
        "sidebarPosition",
        ALLOWED_SIDEBAR_POSITIONS,
        "left",
        |_| None,
    );
    let sidebar_blocks = normalize_zone_blocks(
        aside.remove("sidebarBlocks"),
        ALLOWED_SIDEBAR_BLOCK_TYPES,
        16,
    );
    let mut cart_drawer_blocks = normalize_zone_blocks(
        aside.remove("cartDrawerBlocks"),
        ALLOWED_CART_DRAWER_BLOCK_TYPES,
        12,
    );
    ensure_required_block(&mut cart_drawer_blocks, "cart_items_list", "cart-cart_items_list");
    ensure_required_block(
        &mut cart_drawer_blocks,
        "cart_summary_footer",
        "cart-cart_summary_footer",
    );
    aside.insert("sidebarBlocks".to_string(), Value::Array(sidebar_blocks));
    aside.insert(
        "cartDrawerBlocks".to_string(),
        Value::Array(cart_drawer_blocks),
    );
    semantic.insert("aside".to_string(), Value::Object(aside));

    let mut footer = take_object(&mut semantic, "footer");
    let cols_valid = footer
        .get("columnsDesktop")
        .and_then(Value::as_i64)
        .map(|c| (1..=4).contains(&c))
        .unwrap_or(false);
    if !cols_valid {
        footer.insert("columnsDesktop".to_string(), json!(4));
    }
    enforce_allowed_enum(&mut footer, "tone", ALLOWED_FOOTER_TONES, "surface", |_| None);
    let default_footer_variant = match mood_key {
        "dark_luxury" | "editorial_warm" => "minimal_editorial",
        "modern_clean" | "bright_minimal" => "newsletter_split",
        _ => "multi_column_retail",
    };
    if footer
        .get("layoutVariant")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .is_none()
    {
        footer.insert("layoutVariant".to_string(), json!(default_footer_variant));
    }
    ensure_default_bool(&mut footer, "showPoweredBy", true);
    let mut footer_blocks = normalize_zone_blocks(
        footer.remove("blocks"),
        ALLOWED_FOOTER_BLOCK_TYPES,
        10,
    );
    if footer_blocks.is_empty() {
        for (id, btype) in [
            ("footer-about", "brand_about_column"),
            ("footer-nav", "footer_nav_column"),
            ("footer-contact", "contact_hours_column"),
            ("footer-payments", "payment_badges_column"),
        ] {
            footer_blocks.push(json!({
                "id": id,
                "type": btype,
                "columnsDesktop": 1, "columnsTablet": 1, "columnsMobile": 1,
                "enabled": true, "visibleDesktop": true, "visibleMobile": true
            }));
        }
    }
    footer.insert("blocks".to_string(), Value::Array(footer_blocks));
    semantic.insert("footer".to_string(), Value::Object(footer));

    semantic
}

fn take_object(map: &mut Map<String, Value>, key: &str) -> Map<String, Value> {
    match map.remove(key) {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    }
}

fn ensure_non_empty_string(map: &mut Map<String, Value>, key: &str, default_val: &str) {
    let empty = map
        .get(key)
        .and_then(Value::as_str)
        .map(|s| s.trim().is_empty())
        .unwrap_or(true);
    if empty {
        map.insert(key.to_string(), json!(default_val));
    }
}

fn ensure_default_bool(map: &mut Map<String, Value>, key: &str, default_val: bool) {
    if !map.contains_key(key) {
        map.insert(key.to_string(), Value::Bool(default_val));
    }
}

fn enforce_allowed_enum<F>(
    map: &mut Map<String, Value>,
    key: &str,
    allowed: &[&str],
    default_val: &str,
    alias: F,
) where
    F: Fn(&str) -> Option<&'static str>,
{
    let current = map
        .get(key)
        .and_then(Value::as_str)
        .map(|s| s.trim().to_ascii_lowercase());
    let resolved = match current.as_deref() {
        Some(v) if allowed.contains(&v) => v.to_string(),
        Some(v) => alias(v).unwrap_or(default_val).to_string(),
        None => default_val.to_string(),
    };
    map.insert(key.to_string(), json!(resolved));
}

fn sanitize_product_card(pc: &mut Map<String, Value>) {
    if pc.contains_key("imageFit") {
        enforce_allowed_enum(pc, "imageFit", &["cover", "contain"], "cover", |_| None);
    }
    if pc.contains_key("hoverEffect") {
        enforce_allowed_enum(
            pc,
            "hoverEffect",
            &["none", "zoom", "swap_image", "lift"],
            "zoom",
            |_| None,
        );
    }
    if pc.contains_key("textAlign") {
        enforce_allowed_enum(pc, "textAlign", &["left", "center", "right"], "left", |_| None);
    }
    if pc.contains_key("badgePosition") {
        enforce_allowed_enum(
            pc,
            "badgePosition",
            &["top_left", "top_right", "bottom_left", "bottom_right", "inline"],
            "top_left",
            |_| None,
        );
    }
    for (k, min, max) in [
        ("desktopColumns", 2_i64, 6_i64),
        ("mobileColumns", 1_i64, 3_i64),
        ("titleMaxLines", 1_i64, 4_i64),
        ("imagePaddingPx", 0_i64, 48_i64),
        ("gridGapPx", 0_i64, 48_i64),
    ] {
        if let Some(n) = pc.get(k).and_then(Value::as_i64) {
            pc.insert(k.to_string(), json!(n.clamp(min, max)));
        }
    }
}

fn map_block_type_alias(raw_type: &str) -> &str {
    match raw_type {
        "navigation" | "nav" | "menu" => "nav_links",
        "search" | "search_trigger" | "search_box" => "search_bar",
        "cart" => "cart_trigger",
        "wishlist" => "wishlist_trigger",
        "account" | "user" => "account_trigger",
        "hero" => "hero_banner",
        "categories" | "category_grid" => "category_bento",
        "brands" => "brand_marquee",
        "products" | "product_grid" => "featured_products",
        "faq" => "faq_accordion",
        "newsletter" => "newsletter_cta",
        "reviews" => "reviews_section",
        "related" => "related_products",
        "footer_links" | "links" => "footer_nav_column",
        "footer_about" | "about" => "brand_about_column",
        "footer_contact" | "contact" => "contact_hours_column",
        "footer_payments" | "payments" => "payment_badges_column",
        other => other,
    }
}

fn normalize_zone_blocks(raw: Option<Value>, allowed: &[&str], max_count: usize) -> Vec<Value> {
    normalize_object_array(raw)
        .into_iter()
        .filter_map(|mut value| {
            let b = value.as_object_mut()?;
            let raw_type = b.get("type").and_then(Value::as_str)?.trim().to_ascii_lowercase();
            let mapped = map_block_type_alias(&raw_type).to_string();
            if !allowed.contains(&mapped.as_str()) {
                return None;
            }
            b.insert("type".to_string(), json!(mapped));
            ensure_default_bool(b, "enabled", true);
            ensure_default_bool(b, "visibleDesktop", true);
            ensure_default_bool(b, "visibleMobile", true);
            let is_grid_block = matches!(
                mapped.as_str(),
                "catalog_explorer" | "featured_products" | "tabbed_products" | "related_products"
            );
            let is_quad_block = matches!(mapped.as_str(), "trust_badges" | "category_bento");
            let (default_d, default_t, default_m) = if is_grid_block {
                (3_i64, 2_i64, 2_i64)
            } else if is_quad_block {
                (4_i64, 2_i64, 1_i64)
            } else {
                (1_i64, 1_i64, 1_i64)
            };
            let raw_d = b.get("columnsDesktop").and_then(Value::as_i64).unwrap_or(default_d);
            let final_d = if (is_grid_block || is_quad_block) && raw_d <= 1 {
                default_d
            } else {
                raw_d.clamp(1, 4)
            };
            b.insert("columnsDesktop".to_string(), json!(final_d));
            let raw_t = b.get("columnsTablet").and_then(Value::as_i64).unwrap_or(default_t);
            b.insert("columnsTablet".to_string(), json!(raw_t.clamp(1, 2)));
            let raw_m = b.get("columnsMobile").and_then(Value::as_i64).unwrap_or(default_m);
            b.insert("columnsMobile".to_string(), json!(raw_m.clamp(1, 2)));
            if let Some(style) = b.get_mut("sectionStyle").and_then(Value::as_object_mut) {
                if let Some(v) = style.get("paddingYCustomPx").and_then(Value::as_i64) {
                    style.insert("paddingYCustomPx".to_string(), json!(v.clamp(0, 160)));
                }
                if let Some(v) = style.get("borderWidthPx").and_then(Value::as_i64) {
                    style.insert("borderWidthPx".to_string(), json!(v.clamp(0, 8)));
                }
                if let Some(v) = style.get("borderRadiusPx").and_then(Value::as_i64) {
                    style.insert("borderRadiusPx".to_string(), json!(v.clamp(0, 48)));
                }
                if let Some(v) = style.get("dividerHeightPx").and_then(Value::as_i64) {
                    style.insert("dividerHeightPx".to_string(), json!(v.clamp(4, 120)));
                }
                if let Some(v) = style.get("dividerStrokeWidth").and_then(Value::as_i64) {
                    style.insert("dividerStrokeWidth".to_string(), json!(v.clamp(1, 8)));
                }
                if let Some(bs) = style.get("borderStyle").and_then(Value::as_str) {
                    let allowed_bs = ["none", "solid", "dashed", "dotted", "double"];
                    if !allowed_bs.contains(&bs) {
                        style.remove("borderStyle");
                    }
                }
                if let Some(sp) = style.get("shadowPreset").and_then(Value::as_str) {
                    let allowed_sp = ["none", "soft", "medium", "hard"];
                    if !allowed_sp.contains(&sp) {
                        style.remove("shadowPreset");
                    }
                }
            }
            Some(value)
        })
        .take(max_count)
        .collect()
}

fn normalize_attr_key(raw: &str) -> String {
    let mut out = String::new();
    let mut prev_underscore = false;
    for ch in raw.trim().chars() {
        let mapped = match ch {
            'ə' | 'Ə' => Some('e'),
            'ö' | 'Ö' => Some('o'),
            'ü' | 'Ü' => Some('u'),
            'ş' | 'Ş' => Some('s'),
            'ç' | 'Ç' => Some('c'),
            'ğ' | 'Ğ' => Some('g'),
            'ı' | 'İ' => Some('i'),
            c if c.is_ascii_alphanumeric() => Some(c.to_ascii_lowercase()),
            _ => None,
        };
        if let Some(c) = mapped {
            out.push(c);
            prev_underscore = false;
        } else if !prev_underscore && !out.is_empty() {
            out.push('_');
            prev_underscore = true;
        }
    }
    while out.ends_with('_') {
        out.pop();
    }
    if out.len() > 49 {
        out.truncate(49);
    }
    if out.len() < 2 || !out.bytes().next().map(|b| b.is_ascii_lowercase()).unwrap_or(false) {
        return String::new();
    }
    out
}

fn normalize_attributes(raw: Option<Value>) -> Vec<Value> {
    let mut seen_keys = HashSet::new();
    let mut out = Vec::new();
    for item in normalize_object_array(raw) {
        let Some(obj) = item.as_object() else {
            continue;
        };
        let display_name = obj
            .get("displayName")
            .or_else(|| obj.get("label"))
            .or_else(|| obj.get("name"))
            .and_then(Value::as_str)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("");
        if display_name.is_empty() {
            continue;
        }
        let truncated_name: String = display_name.chars().take(80).collect();

        let raw_key = obj
            .get("key")
            .or_else(|| obj.get("id"))
            .and_then(Value::as_str)
            .unwrap_or(display_name);
        let key = normalize_attr_key(raw_key);
        let key = if key.is_empty() {
            normalize_attr_key(display_name)
        } else {
            key
        };
        if key.is_empty() || !seen_keys.insert(key.clone()) {
            continue;
        }

        let raw_type = obj
            .get("dataType")
            .or_else(|| obj.get("type"))
            .and_then(Value::as_str)
            .unwrap_or("text")
            .trim()
            .to_ascii_lowercase();
        let data_type = match raw_type.as_str() {
            "multiselect" | "multi_select" | "array" => "multi-select",
            "number" | "decimal" | "int" | "slider" => "range",
            "bool" | "toggle" => "boolean",
            "enum" | "dropdown" => "select",
            t if ALLOWED_DATA_TYPES.contains(&t) => t,
            _ => "text",
        };

        let mut clean = Map::new();
        clean.insert("key".to_string(), json!(key));
        clean.insert("displayName".to_string(), json!(truncated_name));
        clean.insert("dataType".to_string(), json!(data_type));
        let filterable = obj
            .get("filterable")
            .and_then(Value::as_bool)
            .unwrap_or(data_type != "text");
        let searchable = obj
            .get("searchable")
            .and_then(Value::as_bool)
            .unwrap_or(data_type == "text" || data_type == "select");
        clean.insert("filterable".to_string(), Value::Bool(filterable));
        clean.insert("searchable".to_string(), Value::Bool(searchable));
        if let Some(unit) = obj.get("unit").and_then(Value::as_str) {
            let trimmed = unit.trim();
            if !trimmed.is_empty() {
                clean.insert("unit".to_string(), json!(trimmed));
            }
        }

        if data_type == "select" || data_type == "multi-select" {
            let mut seen_vals = HashSet::new();
            let mut opts = Vec::new();
            if let Some(Value::Array(raw_opts)) = obj.get("options") {
                for opt in raw_opts {
                    let (val, lbl) = match opt {
                        Value::String(s) => {
                            let t = s.trim();
                            (t.to_ascii_lowercase().replace(' ', "_"), t.to_string())
                        }
                        Value::Object(m) => {
                            let v = m
                                .get("value")
                                .and_then(Value::as_str)
                                .unwrap_or("")
                                .trim()
                                .to_string();
                            let l = m
                                .get("label")
                                .and_then(Value::as_str)
                                .unwrap_or(&v)
                                .trim()
                                .to_string();
                            (v, l)
                        }
                        _ => continue,
                    };
                    if !val.is_empty() && !lbl.is_empty() && seen_vals.insert(val.to_ascii_lowercase()) {
                        opts.push(json!({ "value": val, "label": lbl }));
                    }
                }
            }
            if opts.len() < 2 {
                continue;
            }
            clean.insert("options".to_string(), Value::Array(opts));
        } else if data_type == "range" {
            let bounds = obj.get("rangeBounds").and_then(Value::as_object);
            let min = bounds
                .and_then(|b| b.get("min"))
                .or_else(|| obj.get("min"))
                .and_then(Value::as_f64)
                .unwrap_or(0.0);
            let raw_max = bounds
                .and_then(|b| b.get("max"))
                .or_else(|| obj.get("max"))
                .and_then(Value::as_f64)
                .unwrap_or(1000.0);
            let max = if raw_max > min { raw_max } else { min + 100.0 };
            let raw_step = bounds
                .and_then(|b| b.get("step"))
                .or_else(|| obj.get("step"))
                .and_then(Value::as_f64)
                .unwrap_or(1.0);
            let step = if raw_step > 0.0 { raw_step } else { 1.0 };
            clean.insert(
                "rangeBounds".to_string(),
                json!({ "min": min, "max": max, "step": step }),
            );
        }

        out.push(Value::Object(clean));
    }
    out
}

fn normalize_filters(
    raw: Option<Value>,
    filterable_types: &std::collections::HashMap<String, (String, String)>,
    filters_enabled: bool,
    lang: &str,
) -> Vec<Value> {
    if !filters_enabled {
        return Vec::new();
    }

    let (category_label, price_label) = match lang {
        "az" => ("Kateqoriya", "Qiymət"),
        "ru" => ("Категория", "Цена"),
        _ => ("Category", "Price"),
    };

    let mut seen_ids = HashSet::new();
    let mut seen_names = HashSet::new();
    let mut seen_targets = HashSet::new();
    let mut out = Vec::new();
    let mut sort_order = 1_i64;

    for item in normalize_object_array(raw) {
        if out.len() >= 12 {
            break;
        }
        let Some(obj) = item.as_object() else {
            continue;
        };
        let target = obj
            .get("targetAttributes")
            .and_then(Value::as_array)
            .and_then(|arr| arr.first())
            .and_then(Value::as_str)
            .or_else(|| obj.get("targetAttribute").and_then(Value::as_str))
            .map(|s| s.trim())
            .unwrap_or("");
        let (data_type, fallback_name) = if target == "built_in:price" {
            ("range", price_label)
        } else if target == "built_in:category" {
            ("category", category_label)
        } else if let Some((dt, dn)) = filterable_types.get(target) {
            (dt.as_str(), dn.as_str())
        } else {
            continue;
        };

        let target_key = target.to_ascii_lowercase();
        if !seen_targets.insert(target_key) {
            continue;
        }

        let display_name = obj
            .get("displayName")
            .and_then(Value::as_str)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or(fallback_name);
        if !seen_names.insert(display_name.to_ascii_lowercase()) {
            continue;
        }

        let raw_id = obj
            .get("id")
            .and_then(Value::as_str)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("");
        let mut id = if raw_id.is_empty() {
            format!("flt-{sort_order}")
        } else {
            raw_id.to_string()
        };
        while !seen_ids.insert(id.to_ascii_lowercase()) {
            id = format!("flt-{sort_order}-{}", seen_ids.len());
        }

        let filter_type = match data_type {
            "range" => "range_slider",
            "boolean" => "toggle",
            "category" => "checkbox",
            "select" | "multi-select" => {
                let requested = obj.get("filterType").and_then(Value::as_str).unwrap_or("checkbox");
                match requested {
                    "checkbox" | "radio" | "dropdown" | "pill_select" | "color_swatch"
                        if data_type == "select" || requested != "radio" =>
                    {
                        requested
                    }
                    _ => "checkbox",
                }
            }
            _ => continue,
        };

        out.push(json!({
            "id": id,
            "displayName": display_name,
            "targetAttributes": [target],
            "filterType": filter_type,
            "placementSlot": "left_sidebar",
            "sortOrder": sort_order,
            "collapsedByDefault": false,
            "enabled": obj.get("enabled").and_then(Value::as_bool).unwrap_or(true),
        }));
        sort_order += 1;
    }

    for (target, default_name, filter_type) in [
        ("built_in:category", category_label, "checkbox"),
        ("built_in:price", price_label, "range_slider"),
    ] {
        if out.len() >= 12 {
            break;
        }
        if seen_targets.insert(target.to_string()) && seen_names.insert(default_name.to_ascii_lowercase()) {
            let mut id = format!("flt-{}", target.replace(':', "-"));
            while !seen_ids.insert(id.to_ascii_lowercase()) {
                id = format!("flt-{sort_order}");
            }
            out.push(json!({
                "id": id,
                "displayName": default_name,
                "targetAttributes": [target],
                "filterType": filter_type,
                "placementSlot": "left_sidebar",
                "sortOrder": sort_order,
                "collapsedByDefault": false,
                "enabled": true,
            }));
            sort_order += 1;
        }
    }

    for (key, (dt, dn)) in filterable_types {
        if out.len() >= 12 {
            break;
        }
        if !seen_targets.insert(key.to_ascii_lowercase()) {
            continue;
        }
        let filter_type = match dt.as_str() {
            "range" => "range_slider",
            "boolean" => "toggle",
            "select" | "multi-select" => "checkbox",
            _ => continue,
        };
        if !seen_names.insert(dn.to_ascii_lowercase()) {
            continue;
        }
        let mut id = format!("flt-{key}");
        while !seen_ids.insert(id.to_ascii_lowercase()) {
            id = format!("flt-{sort_order}-{}", seen_ids.len());
        }
        out.push(json!({
            "id": id,
            "displayName": dn,
            "targetAttributes": [key],
            "filterType": filter_type,
            "placementSlot": "left_sidebar",
            "sortOrder": sort_order,
            "collapsedByDefault": false,
            "enabled": true,
        }));
        sort_order += 1;
    }

    out
}

fn pick_best_image<'a>(query: &str, fallback: &[&'a str], idx: usize) -> &'a str {
    let tokens: Vec<String> = query
        .to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|t| t.len() >= 3)
        .map(ToOwned::to_owned)
        .collect();

    if !tokens.is_empty() {
        let mut best_score: usize = 0;
        let mut candidates: Vec<&'static str> = Vec::new();

        for (url, tags) in VERIFIED_STOCK_PHOTOS {
            let tag_tokens: Vec<&str> = tags.split_whitespace().collect();
            let score = tokens
                .iter()
                .filter(|qt| {
                    tag_tokens.iter().any(|tt| {
                        *tt == qt.as_str()
                            || (qt.len() >= 4 && tt.contains(qt.as_str()))
                            || (tt.len() >= 4 && qt.contains(*tt))
                    })
                })
                .count();

            if score > best_score {
                best_score = score;
                candidates.clear();
                candidates.push(*url);
            } else if score > 0 && score == best_score {
                candidates.push(*url);
            }
        }

        if best_score > 0 && !candidates.is_empty() {
            return candidates[idx % candidates.len()];
        }
    }

    fallback[idx % fallback.len()]
}

pub fn sanitize_catalog_blueprint(blueprint: &mut Value, mood: Option<&str>, config_doc: &Value) {
    let (_, palette) = resolve_mood(mood);
    let attr_defs: Vec<&Value> = config_doc
        .get("attributes")
        .and_then(Value::as_array)
        .map(|arr| arr.iter().collect())
        .unwrap_or_default();
    let Some(obj) = blueprint.as_object_mut() else {
        *blueprint = json!({ "categories": [], "brands": [], "products": [] });
        return;
    };

    let mut categories = Vec::new();
    let mut first_cat_slug: Option<String> = None;
    for (idx, item) in normalize_object_array(obj.remove("categories"))
        .into_iter()
        .enumerate()
    {
        let Some(c) = item.as_object() else { continue };
        let name = c.get("name").and_then(Value::as_str).unwrap_or("").trim().to_string();
        if name.is_empty() { continue; }
        let raw_slug = c.get("slug").and_then(Value::as_str).unwrap_or(&name);
        let slug = normalize_attr_key(raw_slug).replace('_', "-");
        if slug.is_empty() { continue; }
        if first_cat_slug.is_none() {
            first_cat_slug = Some(slug.clone());
        }
        categories.push(json!({
            "name": name,
            "slug": slug,
            "sortOrder": c.get("sortOrder").and_then(Value::as_i64).unwrap_or(idx as i64),
        }));
    }

    let mut brands = Vec::new();
    for (idx, item) in normalize_object_array(obj.remove("brands"))
        .into_iter()
        .enumerate()
    {
        let Some(b) = item.as_object() else { continue };
        let name = b.get("name").and_then(Value::as_str).unwrap_or("").trim().to_string();
        if name.is_empty() { continue; }
        let raw_slug = b.get("slug").and_then(Value::as_str).unwrap_or(&name);
        let slug = normalize_attr_key(raw_slug).replace('_', "-");
        if slug.is_empty() { continue; }
        brands.push(json!({
            "name": name,
            "slug": slug,
            "sortOrder": b.get("sortOrder").and_then(Value::as_i64).unwrap_or(idx as i64),
        }));
    }

    let raw_products = obj.remove("products").or_else(|| obj.remove("sampleProducts"));
    let mut products = Vec::new();
    for (idx, item) in normalize_object_array(raw_products)
        .into_iter()
        .enumerate()
    {
        let Some(p) = item.as_object() else { continue };
        let title = p
            .get("title")
            .or_else(|| p.get("name"))
            .and_then(Value::as_str)
            .unwrap_or("")
            .trim()
            .to_string();
        if title.is_empty() { continue; }
        let raw_slug = p.get("slug").and_then(Value::as_str).unwrap_or(&title);
        let base_slug = normalize_attr_key(raw_slug).replace('_', "-");
        if base_slug.is_empty() { continue; }
        let mut slug = base_slug.clone();
        let mut slug_suffix = 2usize;
        while products.iter().any(|existing: &Value| existing.get("slug").and_then(Value::as_str) == Some(slug.as_str())) {
            slug = format!("{base_slug}-{slug_suffix}");
            slug_suffix += 1;
        }
        let base_sku = p
            .get("sku")
            .and_then(Value::as_str)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| format!("AI-{:03}", idx + 1));
        let mut sku = base_sku.clone();
        let mut sku_suffix = 2usize;
        while products.iter().any(|existing: &Value| existing.get("sku").and_then(Value::as_str) == Some(sku.as_str())) {
            sku = format!("{base_sku}-{sku_suffix}");
            sku_suffix += 1;
        }
        let cat_slug = p
            .get("categorySlug")
            .and_then(Value::as_str)
            .map(|s| normalize_attr_key(s).replace('_', "-"))
            .filter(|s| !s.is_empty())
            .or_else(|| first_cat_slug.clone())
            .unwrap_or_else(|| "general".to_string());
        let price = p
            .get("price")
            .and_then(Value::as_f64)
            .filter(|v| *v > 0.0)
            .unwrap_or(99.0);
        let img = p
            .get("imageUrls")
            .and_then(Value::as_array)
            .and_then(|arr| arr.first())
            .and_then(Value::as_str)
            .filter(|u| is_safe_https_url(u))
            .map(ToOwned::to_owned)
            .unwrap_or_else(|| {
                let query = format!("{title} {cat_slug}");
                pick_best_image(&query, palette.images, idx).to_string()
            });

        let mut item = json!({
            "title": title,
            "slug": slug,
            "sku": sku,
            "description": p.get("description").and_then(Value::as_str).unwrap_or("").trim(),
            "categorySlug": cat_slug,
            "price": price,
            "currency": "AZN",
            "stockQuantity": p.get("stockQuantity").and_then(Value::as_i64).unwrap_or(10).max(0),
            "imageUrls": [img],
        });
        let mut attrs_out = Map::new();
        let raw_attrs = p.get("attributes").and_then(Value::as_object);
        for def in &attr_defs {
            let Some(key) = def.get("key").and_then(Value::as_str).filter(|k| !k.is_empty()) else {
                continue;
            };
            let dtype = def
                .get("dataType")
                .and_then(Value::as_str)
                .unwrap_or("text")
                .to_ascii_lowercase();
            let raw_val = raw_attrs.and_then(|m| m.get(key));

            match dtype.as_str() {
                "select" => {
                    let options: Vec<&str> = def
                        .get("options")
                        .and_then(Value::as_array)
                        .map(|arr| {
                            arr.iter()
                                .filter_map(|o| o.get("value").and_then(Value::as_str))
                                .filter(|v| !v.is_empty())
                                .collect()
                        })
                        .unwrap_or_default();
                    if options.is_empty() {
                        continue;
                    }
                    let matched = raw_val
                        .and_then(Value::as_str)
                        .and_then(|rv| options.iter().copied().find(|o| o.eq_ignore_ascii_case(rv)));
                    let chosen = matched.unwrap_or_else(|| options[idx % options.len()]);
                    attrs_out.insert(key.to_string(), json!(chosen));
                }
                "multi-select" | "multiselect" => {
                    let options: Vec<&str> = def
                        .get("options")
                        .and_then(Value::as_array)
                        .map(|arr| {
                            arr.iter()
                                .filter_map(|o| o.get("value").and_then(Value::as_str))
                                .filter(|v| !v.is_empty())
                                .collect()
                        })
                        .unwrap_or_default();
                    if options.is_empty() {
                        continue;
                    }
                    let mut picked: Vec<&str> = raw_val
                        .and_then(Value::as_array)
                        .map(|arr| {
                            arr.iter()
                                .filter_map(Value::as_str)
                                .filter_map(|rv| options.iter().copied().find(|o| o.eq_ignore_ascii_case(rv)))
                                .collect()
                        })
                        .unwrap_or_default();
                    if picked.is_empty() {
                        picked.push(options[idx % options.len()]);
                    }
                    attrs_out.insert(key.to_string(), json!(picked));
                }
                "range" | "number" | "decimal" | "integer" => {
                    let min = def
                        .get("rangeBounds")
                        .and_then(|r| r.get("min"))
                        .and_then(Value::as_f64)
                        .unwrap_or(1.0);
                    let max = def
                        .get("rangeBounds")
                        .and_then(|r| r.get("max"))
                        .and_then(Value::as_f64)
                        .unwrap_or(100.0)
                        .max(min);
                    let chosen = raw_val
                        .and_then(Value::as_f64)
                        .filter(|v| *v >= min && *v <= max)
                        .unwrap_or_else(|| {
                            let step = (max - min) / 4.0;
                            (min + step * ((idx % 4) as f64)).round()
                        });
                    attrs_out.insert(key.to_string(), json!(chosen));
                }
                "boolean" => {
                    let chosen = raw_val.and_then(Value::as_bool).unwrap_or(idx % 2 == 0);
                    attrs_out.insert(key.to_string(), json!(chosen));
                }
                _ => {
                    if let Some(s) = raw_val.and_then(Value::as_str).map(str::trim).filter(|s| !s.is_empty()) {
                        attrs_out.insert(key.to_string(), json!(s));
                    }
                }
            }
        }
        if !attrs_out.is_empty() {
            if let Some(item_obj) = item.as_object_mut() {
                item_obj.insert("attributes".to_string(), Value::Object(attrs_out));
            }
        }
        products.push(item);
    }

    obj.insert("categories".to_string(), Value::Array(categories));
    obj.insert("brands".to_string(), Value::Array(brands));
    obj.insert("products".to_string(), Value::Array(products));
}

fn normalize_search_widgets(
    raw: Option<Value>,
    searchable_keys: &HashSet<String>,
    search_enabled: bool,
) -> Vec<Value> {
    let mut out = Vec::new();
    let mut seen_ids = HashSet::new();
    let mut sort_order = 1_i64;

    for item in normalize_object_array(raw) {
        if out.len() >= 1 {
            break;
        }
        let Some(obj) = item.as_object() else {
            continue;
        };
        let raw_id = obj
            .get("id")
            .and_then(Value::as_str)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("main-search");
        let id = if seen_ids.insert(raw_id.to_ascii_lowercase()) {
            raw_id.to_string()
        } else {
            format!("main-search-{sort_order}")
        };
        let display_name = obj
            .get("displayName")
            .and_then(Value::as_str)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("Catalog Search");
        let placeholder = obj
            .get("placeholder")
            .and_then(Value::as_str)
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("Search...");
        let match_strategy = match obj.get("matchStrategy").and_then(Value::as_str).unwrap_or("contains") {
            "prefix" => "prefix",
            _ => "contains",
        };
        let min_chars = obj.get("minChars").and_then(Value::as_i64).unwrap_or(2).max(1);
        let built_in: Vec<Value> = match obj.get("builtInFields") {
            Some(Value::Array(arr)) => {
                let filtered: Vec<Value> = arr
                    .iter()
                    .filter_map(Value::as_str)
                    .map(|s| s.trim().to_ascii_lowercase())
                    .filter(|s| ALLOWED_SEARCH_FIELDS.contains(&s.as_str()))
                    .map(Value::String)
                    .collect();
                if filtered.is_empty() {
                    vec![json!("title"), json!("sku"), json!("description")]
                } else {
                    filtered
                }
            }
            _ => vec![json!("title"), json!("sku"), json!("description")],
        };
        let targets: Vec<Value> = match obj.get("targetAttributes") {
            Some(Value::Array(arr)) => arr
                .iter()
                .filter_map(Value::as_str)
                .map(|s| s.trim())
                .filter(|s| searchable_keys.contains(*s))
                .map(|s| json!(s))
                .collect(),
            _ => Vec::new(),
        };
        out.push(json!({
            "id": id,
            "displayName": display_name,
            "placeholder": placeholder,
            "builtInFields": built_in,
            "targetAttributes": targets,
            "placementSlot": "header",
            "matchStrategy": match_strategy,
            "minChars": min_chars,
            "sortOrder": sort_order,
            "enabled": obj.get("enabled").and_then(Value::as_bool).unwrap_or(true),
        }));
        sort_order += 1;
    }

    if search_enabled && out.is_empty() {
        out.push(json!({
            "id": "main-search",
            "displayName": "Catalog Search",
            "placeholder": "Search...",
            "builtInFields": ["title", "sku", "description"],
            "targetAttributes": [],
            "placementSlot": "header",
            "matchStrategy": "contains",
            "minChars": 2,
            "sortOrder": 1,
            "enabled": true,
        }));
    }

    out
}

fn ensure_required_block(blocks: &mut Vec<Value>, required_type: &str, default_id: &str) {
    if let Some(existing) = blocks.iter_mut().find(|b| {
        b.get("type")
            .and_then(Value::as_str)
            .map(|t| t == required_type)
            .unwrap_or(false)
    }) {
        if let Some(obj) = existing.as_object_mut() {
            obj.insert("enabled".to_string(), Value::Bool(true));
            ensure_non_empty_string(obj, "id", default_id);
        }
        return;
    }

    blocks.push(json!({
        "id": default_id,
        "type": required_type,
        "columnsDesktop": 1,
        "columnsTablet": 1,
        "columnsMobile": 1,
        "visibleDesktop": true,
        "visibleMobile": true,
        "enabled": true
    }));
}

fn copy_alias_if_empty(obj: &mut Map<String, Value>, target: &str, aliases: &[&str]) {
    let empty = obj
        .get(target)
        .and_then(Value::as_str)
        .map(|s| s.trim().is_empty())
        .unwrap_or(true);
    if !empty {
        return;
    }
    for alias in aliases {
        if let Some(val) = obj.get(*alias).and_then(Value::as_str) {
            let trimmed = val.trim();
            if !trimmed.is_empty() {
                obj.insert(target.to_string(), json!(trimmed));
                return;
            }
        }
    }
}

fn ensure_hero_copy(sections: &mut [Value], lang: &str, brand_name: Option<&str>) {
    let (default_title, default_subtitle, default_cta) = match lang {
        "az" => (
            "Yeni kolleksiya",
            "Seçilmiş məhsullar, sürətli çatdırılma və zəmanətli keyfiyyət.",
            "Kataloqa bax",
        ),
        "ru" => (
            "Новая коллекция",
            "Избранные товары, быстрая доставка и гарантия качества.",
            "Смотреть каталог",
        ),
        _ => (
            "New Collection",
            "Curated products, fast delivery, and guaranteed quality.",
            "Explore Catalog",
        ),
    };

    for block in sections.iter_mut() {
        let Some(obj) = block.as_object_mut() else {
            continue;
        };
        let btype = obj.get("type").and_then(Value::as_str).unwrap_or("");
        if !matches!(btype, "hero_banner" | "hero_slider" | "video_hero" | "promo_split") {
            continue;
        }
        copy_alias_if_empty(obj, "title", &["heading", "headline"]);
        copy_alias_if_empty(obj, "subtitle", &["description", "subheadline", "text"]);
        copy_alias_if_empty(obj, "ctaLabel", &["buttonText", "ctaText"]);
        copy_alias_if_empty(obj, "ctaUrl", &["buttonUrl", "link"]);

        let title_fallback = brand_name.unwrap_or(default_title);
        ensure_non_empty_string(obj, "title", title_fallback);
        ensure_non_empty_string(obj, "subtitle", default_subtitle);
        ensure_non_empty_string(obj, "ctaLabel", default_cta);
        ensure_non_empty_string(obj, "ctaUrl", "#catalog");
    }
}

fn ensure_hero_variant_and_wave2(sections: &mut Vec<Value>, mood_key: &str, lang: &str) {
    let default_variant = match mood_key {
        "dark_luxury" => "editorial_fullbleed",
        "modern_clean" | "urban_bold" => "marketplace_triad",
        "editorial_warm" | "botanical_fresh" => "promo_mosaic",
        _ => "split_classic",
    };

    for block in sections.iter_mut() {
        let Some(obj) = block.as_object_mut() else {
            continue;
        };
        if obj.get("type").and_then(Value::as_str) != Some("hero_banner") {
            continue;
        }
        let valid = obj
            .get("variantStyle")
            .and_then(Value::as_str)
            .is_some_and(|v| {
                matches!(
                    v,
                    "editorial_fullbleed"
                        | "marketplace_triad"
                        | "promo_mosaic"
                        | "split_classic"
                        | "split_magazine"
                        | "bento_showcase"
                )
            });
        if !valid {
            obj.insert("variantStyle".to_string(), json!(default_variant));
        }
    }

    let has_rail = sections.iter().any(|b| {
        matches!(
            b.get("type").and_then(Value::as_str),
            Some("horizontal_product_rail" | "flash_deal_carousel")
        )
    });
    if !has_rail {
        let (rail_type, rail_title) = if matches!(mood_key, "modern_clean" | "urban_bold") {
            let t = match lang {
                "az" => "Günün Fürsətləri",
                "ru" => "Предложения дня",
                _ => "Deals of the Day",
            };
            ("flash_deal_carousel", t)
        } else {
            let t = match lang {
                "az" => "Seçilmiş Məhsullar",
                "ru" => "Избранные товары",
                _ => "Featured Picks",
            };
            ("horizontal_product_rail", t)
        };
        let insert_idx = sections
            .iter()
            .position(|b| b.get("type").and_then(Value::as_str) == Some("catalog_explorer"))
            .unwrap_or(sections.len());
        sections.insert(
            insert_idx,
            json!({
                "id": "main-showcase-rail",
                "type": rail_type,
                "title": rail_title,
                "columnsDesktop": 4,
                "columnsTablet": 2,
                "columnsMobile": 1,
                "enabled": true,
                "visibleDesktop": true,
                "visibleMobile": true
            }),
        );
    }
}

fn assign_fallback_media(sections: &mut [Value], palette: &MoodPalette) {
    for (idx, block) in sections.iter_mut().enumerate() {
        if let Some(obj) = block.as_object_mut() {
            let is_hero = obj
                .get("type")
                .and_then(Value::as_str)
                .map(|t| t.contains("hero"))
                .unwrap_or(false);
            if is_hero {
                let valid = obj
                    .get("imageUrl")
                    .and_then(Value::as_str)
                    .map(is_safe_https_url)
                    .unwrap_or(false);
                if !valid {
                    let img = palette.images[idx % palette.images.len()];
                    obj.insert("imageUrl".to_string(), json!(img));
                }
            }

            if let Some(lottie) = obj.get("lottieUrl") {
                if !lottie.is_null() {
                    let valid = lottie
                        .as_str()
                        .map(is_safe_https_url)
                        .unwrap_or(false);
                    if !valid {
                        obj.insert("lottieUrl".to_string(), json!(palette.lottie_url));
                    }
                }
            }
        }
    }
}

fn ensure_unique_block_ids(semantic: &mut Map<String, Value>) {
    let mut seen = HashSet::new();
    let paths: &[(&str, &str)] = &[
        ("header", "leftBlocks"),
        ("header", "centerBlocks"),
        ("header", "rightBlocks"),
        ("main", "sections"),
        ("pdp", "blocks"),
        ("aside", "sidebarBlocks"),
        ("aside", "cartDrawerBlocks"),
        ("footer", "blocks"),
    ];

    for (zone_key, list_key) in paths {
        if let Some(Value::Array(blocks)) = semantic
            .get_mut(*zone_key)
            .and_then(Value::as_object_mut)
            .and_then(|z| z.get_mut(*list_key))
        {
            for block in blocks.iter_mut() {
                if let Some(obj) = block.as_object_mut() {
                    let raw_id = obj
                        .get("id")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .trim();
                    let cleaned: String = raw_id
                        .chars()
                        .map(|c| {
                            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                                c
                            } else {
                                '-'
                            }
                        })
                        .collect();
                    let base = if cleaned.is_empty() {
                        let btype = obj
                            .get("type")
                            .and_then(Value::as_str)
                            .unwrap_or("")
                            .trim();
                        if btype.is_empty() {
                            "block".to_string()
                        } else {
                            btype.to_string()
                        }
                    } else {
                        cleaned
                    };

                    let mut candidate = base.clone();
                    let mut counter = 2usize;
                    while seen.contains(&candidate) {
                        candidate = format!("{base}-{counter}");
                        counter += 1;
                    }
                    seen.insert(candidate.clone());
                    obj.insert("id".to_string(), Value::String(candidate));
                }
            }
        }
    }
}

fn sanitize_strings_and_urls(node: &mut Value, palette: &MoodPalette) {
    match node {
        Value::Object(map) => {
            for (key, value) in map.iter_mut() {
                match key.as_str() {
                    "iconId" if !value.is_null() => {
                        let s = value.as_str().unwrap_or("").trim();
                        if is_valid_iconify_id(s) {
                            *value = Value::String(s.to_string());
                        } else {
                            *value = Value::String(VERIFIED_ICONS[0].to_string());
                        }
                    }
                    "imageUrl" | "videoUrl" if !value.is_null() => {
                        let s = value.as_str().unwrap_or("").trim();
                        if !s.is_empty() {
                            if is_safe_https_url(s) {
                                *value = Value::String(s.to_string());
                            } else {
                                *value = Value::String(palette.images[0].to_string());
                            }
                        }
                    }
                    "lottieUrl" if !value.is_null() => {
                        let s = value.as_str().unwrap_or("").trim();
                        if !s.is_empty() {
                            if is_safe_https_url(s) {
                                *value = Value::String(s.to_string());
                            } else {
                                *value = Value::String(palette.lottie_url.to_string());
                            }
                        }
                    }
                    "ctaUrl" | "announcementCtaUrl" | "url" if !value.is_null() => {
                        let s = value.as_str().unwrap_or("");
                        *value = Value::String(sanitize_link_url(s));
                    }
                    _ => match value {
                        Value::String(s) => {
                            *s = strip_unsafe_markup(s);
                        }
                        _ => sanitize_strings_and_urls(value, palette),
                    },
                }
            }
        }
        Value::Array(items) => {
            for item in items.iter_mut() {
                sanitize_strings_and_urls(item, palette);
            }
        }
        _ => {}
    }
}

fn sanitize_link_url(value: &str) -> String {
    let trimmed = value.trim();
    if trimmed.is_empty() || trimmed.starts_with('/') || trimmed.starts_with('#') {
        return trimmed.to_string();
    }
    if is_safe_https_url(trimmed) {
        return trimmed.to_string();
    }
    "/".to_string()
}

fn is_safe_https_url(value: &str) -> bool {
    let trimmed = value.trim();
    let Some(rest) = trimmed.strip_prefix("https://") else {
        return false;
    };
    let host = rest.split('/').next().unwrap_or("").split('?').next().unwrap_or("");
    !host.is_empty() && !host.contains(char::is_whitespace)
}

fn is_valid_iconify_id(value: &str) -> bool {
    let mut parts = value.split(':');
    let Some(prefix) = parts.next() else {
        return false;
    };
    let Some(name) = parts.next() else {
        return false;
    };
    if parts.next().is_some() || prefix.is_empty() || name.is_empty() {
        return false;
    }
    let valid_part = |s: &str| {
        s.bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
    };
    valid_part(prefix) && valid_part(name)
}

fn strip_unsafe_markup(input: &str) -> String {
    let mut s = input.to_string();
    for needle in ["javascript:", "vbscript:"] {
        loop {
            let lower = s.to_ascii_lowercase();
            let Some(pos) = lower.find(needle) else {
                break;
            };
            s.replace_range(pos..pos + needle.len(), "");
        }
    }

    loop {
        let Some(start) = s.find('<') else {
            break;
        };
        let Some(rel_end) = s[start..].find('>') else {
            break;
        };
        let inner = &s[start + 1..start + rel_end];
        if inner
            .chars()
            .next()
            .is_some_and(|c| c.is_ascii_alphabetic() || c == '/' || c == '!')
        {
            s.replace_range(start..=start + rel_end, "");
        } else {
            break;
        }
    }

    s.trim().to_string()
}

fn is_valid_hex_color(value: &str) -> bool {
    let trimmed = value.trim();
    let Some(hex) = trimmed.strip_prefix('#') else {
        return false;
    };
    (hex.len() == 3 || hex.len() == 6) && hex.bytes().all(|b| b.is_ascii_hexdigit())
}

fn enforce_contrast(
    colors: &mut Map<String, Value>,
    fg_key: &str,
    bg_key: &str,
    dark_fallback: &str,
    light_fallback: &str,
) {
    let (Some(fg), Some(bg)) = (
        colors.get(fg_key).and_then(Value::as_str),
        colors.get(bg_key).and_then(Value::as_str),
    ) else {
        return;
    };

    if !is_valid_hex_color(fg) || !is_valid_hex_color(bg) {
        return;
    }

    if contrast_ratio(fg, bg) >= 4.5 {
        return;
    }

    let dark_ratio = contrast_ratio(dark_fallback, bg);
    let light_ratio = contrast_ratio(light_fallback, bg);
    let chosen = if dark_ratio >= light_ratio {
        dark_fallback
    } else {
        light_fallback
    };
    colors.insert(fg_key.to_string(), json!(chosen));
}

fn contrast_ratio(hex_a: &str, hex_b: &str) -> f64 {
    let l1 = relative_luminance(hex_a);
    let l2 = relative_luminance(hex_b);
    let lighter = l1.max(l2);
    let darker = l1.min(l2);
    (lighter + 0.05) / (darker + 0.05)
}

fn relative_luminance(hex: &str) -> f64 {
    let (r, g, b) = parse_rgb(hex);
    let lin = |channel: u8| -> f64 {
        let s = f64::from(channel) / 255.0;
        if s <= 0.03928 {
            s / 12.92
        } else {
            ((s + 0.055) / 1.055).powf(2.4)
        }
    };
    0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

fn parse_rgb(hex: &str) -> (u8, u8, u8) {
    let clean = hex.trim().trim_start_matches('#');
    let expanded = if clean.len() == 3 {
        let chars: Vec<char> = clean.chars().collect();
        format!(
            "{}{}{}{}{}{}",
            chars[0], chars[0], chars[1], chars[1], chars[2], chars[2]
        )
    } else {
        clean.to_string()
    };

    let r = u8::from_str_radix(&expanded[0..2], 16).unwrap_or(0);
    let g = u8::from_str_radix(&expanded[2..4], 16).unwrap_or(0);
    let b = u8::from_str_radix(&expanded[4..6], 16).unwrap_or(0);
    (r, g, b)
}
