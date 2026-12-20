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
    "header", "top_bar", "sidebar", "main", "pdp", "aside", "footer",
];
const REQUIRED_SLOTS: &[&str] = &["header", "sidebar", "top_bar"];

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
    json!({
        "moods": MOOD_KEYS,
        "fonts": ALLOWED_FONTS,
        "icons": VERIFIED_ICONS,
    })
}

pub fn sanitize_and_ground(config: &mut Value, store_id: &str, mood: Option<&str>) {
    if !config.is_object() {
        *config = Value::Object(Map::new());
    }

    let (mood_key, palette) = resolve_mood(mood);
    let doc = config.as_object_mut().expect("guaranteed object above");

    doc.insert("schemaVersion".to_string(), json!("1.0"));
    if !store_id.trim().is_empty() {
        doc.insert("storeId".to_string(), json!(store_id));
    }

    let modules = normalize_modules(doc.remove("modules"));
    doc.insert("modules".to_string(), Value::Object(modules));

    let attributes = normalize_object_array(doc.remove("attributes"));
    doc.insert("attributes".to_string(), Value::Array(attributes));

    let filters = normalize_object_array(doc.remove("filters"));
    doc.insert("filters".to_string(), Value::Array(filters));

    let search = normalize_object_array(doc.remove("search"));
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

    let layout = normalize_layout(doc.remove("layout"));
    doc.insert("layout".to_string(), Value::Object(layout));

    let theme = normalize_theme(doc.remove("theme"), mood_key, &palette);
    doc.insert("theme".to_string(), Value::Object(theme));

    let mut semantic = normalize_semantic_layout(doc.remove("semanticLayout"), &palette);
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

fn normalize_layout(raw: Option<Value>) -> Map<String, Value> {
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

    if let Some(titles) = layout.remove("slotTitles") {
        if titles.is_object() {
            layout.insert("slotTitles".to_string(), titles);
        }
    }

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

    if !matches!(theme.get("components"), Some(Value::Object(_))) {
        theme.insert(
            "components".to_string(),
            json!({
                "cardStyle": "bordered",
                "cardRadius": "md",
                "cardImageRatio": "4:5",
                "buttonVariant": "solid",
                "badgeStyle": "subtle"
            }),
        );
    }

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

fn normalize_semantic_layout(raw: Option<Value>, palette: &MoodPalette) -> Map<String, Value> {
    let mut semantic = match raw {
        Some(Value::Object(m)) => m,
        _ => Map::new(),
    };

    let mut header = take_object(&mut semantic, "header");
    ensure_non_empty_string(&mut header, "height", "standard");
    ensure_default_bool(&mut header, "sticky", true);
    ensure_default_bool(&mut header, "showCategoryRibbon", true);
    let mut left_blocks = normalize_block_list(header.remove("leftBlocks"));
    let center_blocks = normalize_block_list(header.remove("centerBlocks"));
    let mut right_blocks = normalize_block_list(header.remove("rightBlocks"));
    ensure_required_block(&mut left_blocks, "logo", "header-logo");
    ensure_required_block(&mut right_blocks, "cart_trigger", "header-cart-trigger");
    header.insert("leftBlocks".to_string(), Value::Array(left_blocks));
    header.insert("centerBlocks".to_string(), Value::Array(center_blocks));
    header.insert("rightBlocks".to_string(), Value::Array(right_blocks));
    semantic.insert("header".to_string(), Value::Object(header));

    let mut main = take_object(&mut semantic, "main");
    let mut sections = normalize_block_list(main.remove("sections"));
    ensure_required_block(&mut sections, "catalog_explorer", "main-catalog-explorer");
    assign_fallback_media(&mut sections, palette);
    main.insert("sections".to_string(), Value::Array(sections));
    semantic.insert("main".to_string(), Value::Object(main));

    let mut pdp = take_object(&mut semantic, "pdp");
    ensure_non_empty_string(&mut pdp, "galleryLayout", "thumbnails_bottom");
    let mut pdp_blocks = normalize_block_list(pdp.remove("blocks"));
    ensure_required_block(&mut pdp_blocks, "product_summary", "pdp-product_summary");
    ensure_required_block(&mut pdp_blocks, "buy_actions", "pdp-buy_actions");
    pdp.insert("blocks".to_string(), Value::Array(pdp_blocks));
    semantic.insert("pdp".to_string(), Value::Object(pdp));

    let mut aside = take_object(&mut semantic, "aside");
    ensure_non_empty_string(&mut aside, "sidebarPosition", "left");
    let sidebar_blocks = normalize_block_list(aside.remove("sidebarBlocks"));
    let mut cart_drawer_blocks = normalize_block_list(aside.remove("cartDrawerBlocks"));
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
        .map(|c| (1..=6).contains(&c))
        .unwrap_or(false);
    if !cols_valid {
        footer.insert("columnsDesktop".to_string(), json!(4));
    }
    ensure_non_empty_string(&mut footer, "tone", "surface");
    ensure_default_bool(&mut footer, "showPoweredBy", true);
    let footer_blocks = normalize_block_list(footer.remove("blocks"));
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

fn normalize_block_list(raw: Option<Value>) -> Vec<Value> {
    normalize_object_array(raw)
        .into_iter()
        .map(|mut value| {
            if let Some(b) = value.as_object_mut() {
                ensure_default_bool(b, "enabled", true);
                ensure_default_bool(b, "visibleDesktop", true);
                ensure_default_bool(b, "visibleMobile", true);
                for col_key in ["columnsDesktop", "columnsTablet", "columnsMobile"] {
                    let valid = b
                        .get(col_key)
                        .and_then(Value::as_i64)
                        .map(|n| n >= 1)
                        .unwrap_or(false);
                    if !valid {
                        b.insert(col_key.to_string(), json!(1));
                    }
                }
            }
            value
        })
        .collect()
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

    let blocked_tags = ["script", "iframe", "object", "embed", "style", "link", "meta"];
    loop {
        let lower = s.to_ascii_lowercase();
        let mut removed = false;
        for tag in blocked_tags {
            for prefix in [format!("<{tag}"), format!("</{tag}")] {
                if let Some(start) = lower.find(&prefix) {
                    if let Some(rel_end) = lower[start..].find('>') {
                        s.replace_range(start..=start + rel_end, "");
                        removed = true;
                        break;
                    }
                }
            }
            if removed {
                break;
            }
        }
        if !removed {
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
