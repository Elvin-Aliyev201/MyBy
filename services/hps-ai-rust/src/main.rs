mod auth;
mod gemini;
mod grounding;
mod guardrails;
mod media;
mod models;
mod pipeline;

use std::env;
use std::net::SocketAddr;
use std::sync::Arc;

use axum::{
    extract::State,
    http::StatusCode,
    middleware,
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use serde_json::json;
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

use gemini::{GeminiClient, GeminiError};
use media::MediaResolver;
use models::{AuditRequest, CatalogEnrichRequest, HealthResponse, PlanRequest, RepairRequest};

#[derive(Clone)]
pub struct AppState {
    pub gemini: GeminiClient,
    pub media: Arc<MediaResolver>,
    pub internal_secret: Option<String>,
}

#[tokio::main]
async fn main() {
    tracing_subscriber::registry()
        .with(EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let port: u16 = env::var("PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(4567);

    let api_key = env::var("GEMINI_API_KEY")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .or_else(|| {
            env::var("Translation__GeminiApiKey")
                .ok()
                .filter(|v| !v.trim().is_empty())
        });

    let model = env::var("GEMINI_MODEL")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| "gemini-3.5-flash-lite".to_string());

    let internal_secret = env::var("AI_INTERNAL_SECRET")
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty());

    if internal_secret.is_none() {
        tracing::warn!("AI_INTERNAL_SECRET is not set; internal auth middleware is bypassed.");
    }

    let state = AppState {
        gemini: GeminiClient::new(api_key, model),
        media: Arc::new(MediaResolver::from_env()),
        internal_secret,
    };

    let app = Router::new()
        .route("/health", get(health_handler))
        .route("/v1/plan", post(plan_handler))
        .route("/internal/v1/plan", post(plan_handler))
        .route("/v1/repair", post(repair_handler))
        .route("/internal/v1/repair", post(repair_handler))
        .route("/v1/catalog/enrich", post(catalog_enrich_handler))
        .route("/internal/v1/catalog/enrich", post(catalog_enrich_handler))
        .route("/v1/audit", post(audit_handler))
        .route("/internal/v1/audit", post(audit_handler))
        .layer(middleware::from_fn_with_state(
            state.clone(),
            auth::internal_auth_middleware,
        ))
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!("hps-ai-rust listening on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind TCP listener");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server exited with error");
}

async fn health_handler(State(state): State<AppState>) -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".to_string(),
        provider: "hps-ai-rust".to_string(),
        model: Some(state.gemini.model().to_string()),
        gemini_configured: state.gemini.configured(),
    })
}

async fn plan_handler(
    State(state): State<AppState>,
    Json(req): Json<PlanRequest>,
) -> Response {
    match pipeline::handle_plan(&state.gemini, &state.media, &req).await {
        Ok(res) => (StatusCode::OK, Json(res)).into_response(),
        Err(err) => map_gemini_error(err),
    }
}

async fn repair_handler(
    State(state): State<AppState>,
    Json(req): Json<RepairRequest>,
) -> Response {
    match pipeline::handle_repair(&state.gemini, &req).await {
        Ok(res) => (StatusCode::OK, Json(res)).into_response(),
        Err(err) => map_gemini_error(err),
    }
}

async fn catalog_enrich_handler(
    State(state): State<AppState>,
    Json(req): Json<CatalogEnrichRequest>,
) -> Response {
    match pipeline::handle_catalog_enrich(&state.gemini, &req).await {
        Ok(res) => (StatusCode::OK, Json(res)).into_response(),
        Err(err) => map_gemini_error(err),
    }
}

async fn audit_handler(
    State(state): State<AppState>,
    Json(req): Json<AuditRequest>,
) -> Response {
    match pipeline::handle_audit(&state.gemini, &req).await {
        Ok(res) => (StatusCode::OK, Json(res)).into_response(),
        Err(err) => map_gemini_error(err),
    }
}

fn map_gemini_error(err: GeminiError) -> Response {
    tracing::error!("AI upstream error: {err}");
    let (status, code) = match err {
        GeminiError::MissingApiKey => (StatusCode::SERVICE_UNAVAILABLE, "gemini_not_configured"),
        GeminiError::HttpError(429, _) => (StatusCode::TOO_MANY_REQUESTS, "llm_rate_limited"),
        GeminiError::HttpError(503 | 504, _) => (StatusCode::SERVICE_UNAVAILABLE, "llm_overloaded"),
        GeminiError::InvalidJson(_) => (StatusCode::BAD_GATEWAY, "llm_invalid_json"),
        GeminiError::RequestFailed(_)
        | GeminiError::HttpError(_, _)
        | GeminiError::InvalidResponse(_) => (StatusCode::BAD_GATEWAY, "llm_request_failed"),
    };

    (
        status,
        Json(json!({
            "error": code,
            "message": err.to_string(),
        })),
    )
        .into_response()
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    ctrl_c.await;
    tracing::info!("shutdown signal received, draining connections");
}
