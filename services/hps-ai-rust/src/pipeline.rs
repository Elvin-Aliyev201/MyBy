use std::time::Instant;

use serde_json::{json, Value};

use crate::gemini::{GeminiClient, GeminiError};
use crate::grounding::{registry_summary, sanitize_and_ground, MOOD_KEYS};
use crate::guardrails::{pre_check, refusal_message};
use crate::models::{PlanRequest, PlanResponse, RepairRequest, RepairResponse};

const BRIEF_SYSTEM_INSTRUCTION: &str = r#"You are the intent classifier and brief extractor for the HPS Configurable Commerce Platform.
Your ONLY job is to inspect the user's message and return a strict JSON object with:
{
  "intent": "store_build" | "store_refine" | "out_of_scope",
  "language": "az" | "en" | "ru",
  "brandName": "string or null",
  "tone": "short aesthetic tone description",
  "paletteMood": "dark_luxury" | "bright_minimal" | "editorial_warm" | "modern_clean" | "botanical_fresh" | "urban_bold",
  "fontStyle": "serif_editorial" | "sans_clean" | "geometric_bold" | "humanist_warm",
  "shippingZones": ["string"],
  "requestedChanges": ["string"]
}

Rules:
- Use "out_of_scope" for anything NOT related to creating, styling, configuring, or refining an e-commerce storefront.
- Use "store_refine" when currentConfigProvided is true and the user asks to tweak/update/add/remove parts of an existing storefront.
- Use "store_build" when the user wants to create or redesign a storefront.
- Never answer off-topic requests. Output JSON only."#;

const SYNTHESIZER_SYSTEM_INSTRUCTION: &str = r#"You are the HPS AI Store Architect. You design declarative e-commerce storefronts for the HPS platform.
You ONLY output valid JSON matching the schema below.
STRICT PROHIBITIONS:
- NEVER output raw HTML, CSS, JavaScript, SQL, or executable code.
- NEVER invent custom top-level keys outside the requested JSON structure.
- Write ALL user-facing storefront text and "assistantReply" in the user's detected language (az, en, or ru).
- Use ONLY fonts from allowedFonts and Iconify IDs matching "^[a-z0-9-]+:[a-z0-9-]+$".
- Ensure WCAG AA contrast for colors (textPrimary vs background/surface, onPrimary vs primary).
- Every semantic block must have a unique non-empty "id".
- Include required core blocks: logo, cart_trigger, catalog_explorer, product_summary, buy_actions, cart_items_list, cart_summary_footer.

Output JSON structure:
{
  "assistantReply": "concise friendly summary in user language",
  "diffSummary": ["short bullet summarizing key design/config decisions"],
  "configDocument": {
    "schemaVersion": "1.0",
    "storeId": "<storeId>",
    "modules": {
      "products": true, "categories": true, "brands": true, "attributes": true,
      "filters": true, "search": true, "cart": true, "orders": true,
      "banners": true, "wishlist": true, "compare": false, "reviews": true,
      "coupons": true, "shipping": true, "variants": true, "customers": true, "support": true
    },
    "attributes": [],
    "filters": [],
    "search": [],
    "navigation": [],
    "banners": [],
    "shippingMethods": [],
    "support": { "email": "support@example.com", "phone": null, "hours": "09:00-18:00" },
    "theme": {
      "presetId": "mood_key",
      "colors": {
        "background": "#...", "surface": "#...", "primary": "#...", "onPrimary": "#...",
        "accent": "#...", "textPrimary": "#...", "textSecondary": "#...", "border": "#..."
      },
      "typography": { "headingFont": "...", "bodyFont": "...", "monoFont": "IBM Plex Sans" },
      "components": {
        "cardStyle": "bordered", "cardRadius": "md", "cardImageRatio": "4:5",
        "buttonVariant": "solid", "badgeStyle": "subtle"
      },
      "effects": { "enableGlassmorphism": true }
    },
    "layout": { "activeSlots": ["header", "top_bar", "sidebar", "main", "footer"], "slotTitles": {} },
    "semanticLayout": {
      "header": { "announcementEnabled": true, "height": "standard", "sticky": true, "glass": false, "showCategoryRibbon": true, "leftBlocks": [], "centerBlocks": [], "rightBlocks": [] },
      "main": { "sections": [] },
      "pdp": { "galleryLayout": "thumbnails_bottom", "blocks": [] },
      "aside": { "sidebarPosition": "left", "sidebarBlocks": [], "cartDrawerBlocks": [] },
      "footer": { "columnsDesktop": 4, "tone": "surface", "showPoweredBy": true, "blocks": [] }
    }
  },
  "catalogBlueprint": {
    "categories": [],
    "sampleProducts": []
  }
}"#;

const REFINER_SYSTEM_INSTRUCTION: &str = r#"You are the HPS AI Store Architect performing a targeted refinement on an existing StoreConfigDocument.
Rules:
- Apply ONLY the changes requested by the user.
- Preserve all untouched sections, attributes, filters, navigation, shippingMethods, theme values, and block IDs.
- NEVER generate raw HTML, CSS, JavaScript, SQL, or code.
- Write "assistantReply" and "diffSummary" in the user's detected language (az, en, or ru).
- Keep all required core semantic blocks enabled: logo, cart_trigger, catalog_explorer, product_summary, buy_actions, cart_items_list, cart_summary_footer.

Output strict JSON:
{
  "assistantReply": "concise summary of what was updated in user language",
  "diffSummary": ["short bullet per change applied"],
  "configDocument": { ...full updated StoreConfigDocument... },
  "catalogBlueprint": null
}"#;

const REPAIR_SYSTEM_INSTRUCTION: &str = r#"You are the HPS AI Config Validator & Repair Agent.
You receive a StoreConfigDocument JSON and an array of HPS .NET validationErrors (VAL-* codes).
Fix EVERY reported validation error with minimal, surgical changes while preserving the storefront's aesthetic, language, and intent.
NEVER output raw HTML, CSS, JavaScript, SQL, or code.

Output strict JSON:
{
  "configDocument": { ...repaired StoreConfigDocument... },
  "repairedSummary": ["short description of each fix applied"]
}"#;

struct Brief {
    intent: String,
    language: String,
    palette_mood: String,
    raw: Value,
}

pub async fn handle_plan(
    gemini: &GeminiClient,
    req: &PlanRequest,
) -> Result<PlanResponse, GeminiError> {
    let started = Instant::now();

    let detected_lang = match pre_check(&req.prompt, req.preferred_locale.as_deref()) {
        Ok(lang) => lang,
        Err(refusal) => {
            return Ok(PlanResponse {
                status: "refused".to_string(),
                assistant_message: refusal.message,
                config_json: None,
                catalog_blueprint_json: None,
                diff_summary_json: Some("[]".to_string()),
                refusal_reason: Some(refusal.reason.to_string()),
                tokens_used: Some(0),
                latency_ms: Some(started.elapsed().as_millis() as i32),
            });
        }
    };

    if !gemini.configured() {
        return Err(GeminiError::MissingApiKey);
    }

    let current_config: Option<Value> = req
        .current_config_json
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .and_then(|s| serde_json::from_str::<Value>(s).ok())
        .filter(Value::is_object);

    let has_current_config = current_config.is_some();
    let recent_history: Vec<_> = req.history.iter().rev().take(4).rev().collect();

    let brief_payload = json!({
        "prompt": req.prompt,
        "detectedLanguage": detected_lang,
        "modeHint": req.mode,
        "currentConfigProvided": has_current_config,
        "recentHistory": recent_history,
    });

    let (brief_json, brief_tokens) = gemini
        .generate_json(BRIEF_SYSTEM_INSTRUCTION, &brief_payload.to_string(), 0.1)
        .await?;
    let brief = normalize_brief(&brief_json, detected_lang, has_current_config);
    let mut total_tokens = brief_tokens.unwrap_or(0);

    if brief.intent == "out_of_scope" {
        return Ok(PlanResponse {
            status: "refused".to_string(),
            assistant_message: refusal_message(&brief.language).to_string(),
            config_json: None,
            catalog_blueprint_json: None,
            diff_summary_json: Some("[]".to_string()),
            refusal_reason: Some("out_of_scope".to_string()),
            tokens_used: Some(total_tokens),
            latency_ms: Some(started.elapsed().as_millis() as i32),
        });
    }

    let registry = registry_summary();
    let (result_json, gen_tokens, fallback_config) =
        if brief.intent == "store_refine" && has_current_config {
            let base_config = current_config.clone().unwrap_or_else(|| json!({}));
            let payload = json!({
                "userPrompt": req.prompt,
                "storeId": req.tenant_id,
                "brief": brief.raw,
                "currentConfigDocument": base_config,
                "allowedFonts": registry["fonts"],
                "verifiedIcons": registry["icons"],
            });
            let (val, toks) = gemini
                .generate_json(REFINER_SYSTEM_INSTRUCTION, &payload.to_string(), 0.25)
                .await?;
            (val, toks, current_config)
        } else {
            let payload = json!({
                "userPrompt": req.prompt,
                "storeId": req.tenant_id,
                "brief": brief.raw,
                "allowedFonts": registry["fonts"],
                "verifiedIcons": registry["icons"],
                "availableMoods": registry["moods"],
            });
            let (val, toks) = gemini
                .generate_json(SYNTHESIZER_SYSTEM_INSTRUCTION, &payload.to_string(), 0.35)
                .await?;
            (val, toks, None)
        };

    total_tokens += gen_tokens.unwrap_or(0);

    let mut config_doc = result_json
        .get("configDocument")
        .filter(|v| v.is_object())
        .cloned()
        .or(fallback_config)
        .unwrap_or_else(|| json!({}));

    sanitize_and_ground(&mut config_doc, &req.tenant_id, Some(&brief.palette_mood));

    let assistant_message = result_json
        .get("assistantReply")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();

    let diff_summary = result_json
        .get("diffSummary")
        .filter(|v| v.is_array())
        .cloned()
        .unwrap_or_else(|| json!([]));

    let catalog_blueprint_json = result_json
        .get("catalogBlueprint")
        .filter(|v| v.is_object())
        .and_then(|v| serde_json::to_string(v).ok());

    Ok(PlanResponse {
        status: "ready".to_string(),
        assistant_message,
        config_json: serde_json::to_string(&config_doc).ok(),
        catalog_blueprint_json,
        diff_summary_json: serde_json::to_string(&diff_summary).ok(),
        refusal_reason: None,
        tokens_used: Some(total_tokens),
        latency_ms: Some(started.elapsed().as_millis() as i32),
    })
}

pub async fn handle_repair(
    gemini: &GeminiClient,
    req: &RepairRequest,
) -> Result<RepairResponse, GeminiError> {
    let started = Instant::now();

    if !gemini.configured() {
        return Err(GeminiError::MissingApiKey);
    }

    let invalid_config: Value = serde_json::from_str(&req.invalid_config_json)
        .map_err(|e| GeminiError::InvalidJson(format!("Invalid invalidConfigJson: {e}")))?;

    let mood = invalid_config
        .get("theme")
        .and_then(|t| t.get("presetId"))
        .and_then(Value::as_str)
        .map(ToOwned::to_owned);

    let payload = json!({
        "storeId": req.tenant_id,
        "attemptNumber": req.attempt_number,
        "originalPrompt": req.original_prompt,
        "preferredLocale": req.preferred_locale,
        "validationErrors": req.validation_errors,
        "configDocument": invalid_config,
    });

    let (result_json, tokens_used) = gemini
        .generate_json(REPAIR_SYSTEM_INSTRUCTION, &payload.to_string(), 0.15)
        .await?;

    let mut repaired_doc = result_json
        .get("configDocument")
        .filter(|v| v.is_object())
        .cloned()
        .unwrap_or(invalid_config);

    sanitize_and_ground(&mut repaired_doc, &req.tenant_id, mood.as_deref());

    let summary_array = result_json
        .get("repairedSummary")
        .filter(|v| v.is_array())
        .cloned()
        .unwrap_or_else(|| json!([]));

    let assistant_message = summary_array
        .as_array()
        .map(|items| {
            items
                .iter()
                .filter_map(Value::as_str)
                .collect::<Vec<_>>()
                .join("; ")
        })
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Configuration repaired.".to_string());

    Ok(RepairResponse {
        status: "repaired".to_string(),
        assistant_message,
        config_json: serde_json::to_string(&repaired_doc).ok(),
        diff_summary_json: serde_json::to_string(&summary_array).ok(),
        tokens_used,
        latency_ms: Some(started.elapsed().as_millis() as i32),
    })
}

fn normalize_brief(raw: &Value, fallback_lang: &str, has_current_config: bool) -> Brief {
    let intent = raw
        .get("intent")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|i| matches!(*i, "store_build" | "store_refine" | "out_of_scope"))
        .unwrap_or(if has_current_config {
            "store_refine"
        } else {
            "store_build"
        })
        .to_string();

    let language = raw
        .get("language")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|l| matches!(*l, "az" | "en" | "ru"))
        .unwrap_or(fallback_lang)
        .to_string();

    let palette_mood = raw
        .get("paletteMood")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|m| MOOD_KEYS.contains(m))
        .unwrap_or("modern_clean")
        .to_string();

    let normalized_raw = json!({
        "intent": intent,
        "language": language,
        "brandName": raw.get("brandName").cloned().unwrap_or(Value::Null),
        "tone": raw.get("tone").and_then(Value::as_str).unwrap_or(""),
        "paletteMood": palette_mood,
        "fontStyle": raw.get("fontStyle").and_then(Value::as_str).unwrap_or(""),
        "shippingZones": raw.get("shippingZones").cloned().unwrap_or_else(|| json!([])),
        "requestedChanges": raw.get("requestedChanges").cloned().unwrap_or_else(|| json!([])),
    });

    Brief {
        intent,
        language,
        palette_mood,
        raw: normalized_raw,
    }
}
