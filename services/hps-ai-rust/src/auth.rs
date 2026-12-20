use axum::{
    extract::{Request, State},
    http::{HeaderName, HeaderValue, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use sha2::{Digest, Sha256};
use subtle::ConstantTimeEq;
use uuid::Uuid;

use crate::AppState;

const CORRELATION_HEADER: &str = "x-correlation-id";
const INTERNAL_SECRET_HEADER: &str = "x-hps-internal-secret";

pub async fn internal_auth_middleware(
    State(state): State<AppState>,
    mut req: Request,
    next: Next,
) -> Response {
    let correlation_id = req
        .headers()
        .get(CORRELATION_HEADER)
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned)
        .unwrap_or_else(|| Uuid::new_v4().to_string());

    let corr_header_name = HeaderName::from_static(CORRELATION_HEADER);
    if let Ok(header_val) = HeaderValue::from_str(&correlation_id) {
        req.headers_mut()
            .insert(corr_header_name.clone(), header_val);
    }

    if req.uri().path() != "/health" {
        if let Some(expected_secret) = state.internal_secret.as_deref() {
            let provided_secret = req
                .headers()
                .get(INTERNAL_SECRET_HEADER)
                .and_then(|v| v.to_str().ok())
                .unwrap_or("");

            if !constant_time_secret_eq(provided_secret, expected_secret) {
                let mut res = (
                    StatusCode::UNAUTHORIZED,
                    Json(json!({
                        "error": "unauthorized",
                        "message": "Invalid or missing internal secret."
                    })),
                )
                    .into_response();

                if let Ok(header_val) = HeaderValue::from_str(&correlation_id) {
                    res.headers_mut().insert(corr_header_name, header_val);
                }
                return res;
            }
        }
    }

    let mut res = next.run(req).await;
    if let Ok(header_val) = HeaderValue::from_str(&correlation_id) {
        res.headers_mut().insert(corr_header_name, header_val);
    }
    res
}

fn constant_time_secret_eq(provided: &str, expected: &str) -> bool {
    let provided_hash = Sha256::digest(provided.as_bytes());
    let expected_hash = Sha256::digest(expected.as_bytes());
    bool::from(provided_hash.ct_eq(&expected_hash))
}
