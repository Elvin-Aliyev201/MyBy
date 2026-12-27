use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthResponse {
    pub status: String,
    pub provider: String,
    pub model: Option<String>,
    pub gemini_configured: bool,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanRequest {
    pub tenant_id: String,
    #[allow(dead_code)]
    pub session_id: String,
    pub prompt: String,
    #[serde(default)]
    pub mode: String,
    pub current_config_json: Option<String>,
    pub preferred_locale: Option<String>,
    #[serde(default)]
    pub history: Vec<ConversationMessage>,
    #[serde(default)]
    pub store_context: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanResponse {
    pub status: String,
    pub assistant_message: String,
    pub config_json: Option<String>,
    pub catalog_blueprint_json: Option<String>,
    pub diff_summary_json: Option<String>,
    pub refusal_reason: Option<String>,
    pub tokens_used: Option<i32>,
    pub latency_ms: Option<i32>,
    pub suggested_store_name: Option<String>,
    pub intent: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepairRequest {
    pub tenant_id: String,
    #[allow(dead_code)]
    pub session_id: String,
    #[serde(default)]
    pub original_prompt: String,
    pub invalid_config_json: String,
    #[serde(default)]
    pub validation_errors: Vec<String>,
    #[serde(default)]
    pub attempt_number: i32,
    pub preferred_locale: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RepairResponse {
    pub status: String,
    pub assistant_message: String,
    pub config_json: Option<String>,
    pub diff_summary_json: Option<String>,
    pub tokens_used: Option<i32>,
    pub latency_ms: Option<i32>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnrichAttributeSpec {
    pub key: String,
    pub label: String,
    pub data_type: String,
    #[serde(default)]
    pub options: Vec<String>,
    pub min_value: Option<f64>,
    pub max_value: Option<f64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogEnrichRequest {
    pub title: String,
    pub category_name: Option<String>,
    pub sku: Option<String>,
    pub price: Option<f64>,
    pub locale: Option<String>,
    #[serde(default)]
    pub attributes: Vec<EnrichAttributeSpec>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogEnrichResponse {
    pub description: String,
    pub seo_slug: String,
    pub highlights: Vec<String>,
    pub suggested_attributes: serde_json::Value,
    pub tokens_used: Option<i32>,
    pub latency_ms: Option<i32>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditRequest {
    pub config_json: String,
    #[serde(default)]
    pub store_context: Option<serde_json::Value>,
    pub locale: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditFinding {
    pub id: String,
    pub severity: String,
    pub category: String,
    pub title: String,
    pub why_it_matters: String,
    pub fix_prompt: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditResponse {
    pub score: u8,
    pub summary: String,
    pub findings: Vec<AuditFinding>,
    pub tokens_used: Option<i32>,
    pub latency_ms: Option<i32>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AskStreamRequest {
    pub prompt: String,
    pub preferred_locale: Option<String>,
    #[serde(default)]
    pub store_context: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CopilotProposeRequest {
    pub tenant_id: String,
    pub store_name: Option<String>,
    pub prompt: String,
    pub preferred_locale: Option<String>,
    #[serde(default)]
    pub store_context: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CopilotActionProposal {
    pub id: String,
    pub action_type: String,
    pub title: String,
    pub summary: String,
    pub risk_level: String,
    pub payload: serde_json::Value,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CopilotProposeResponse {
    pub status: String,
    pub language: String,
    pub assistant_reply: String,
    pub actions: Vec<CopilotActionProposal>,
    pub tokens_used: Option<i32>,
    pub latency_ms: Option<i32>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InsightsRequest {
    #[serde(default)]
    pub store_context: Option<serde_json::Value>,
    pub preferred_locale: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StoreInsightItem {
    pub id: String,
    pub severity: String,
    pub category: String,
    pub title: String,
    pub detail: String,
    pub suggested_copilot_prompt: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InsightsResponse {
    pub health_score: u8,
    pub headline: String,
    pub insights: Vec<StoreInsightItem>,
    pub tokens_used: Option<i32>,
    pub latency_ms: Option<i32>,
}
