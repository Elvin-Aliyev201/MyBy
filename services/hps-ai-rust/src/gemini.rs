use std::fmt;
use std::time::Duration;

use serde_json::{json, Value};

#[derive(Debug)]
pub enum GeminiError {
    MissingApiKey,
    RequestFailed(String),
    HttpError(u16, String),
    InvalidResponse(String),
    InvalidJson(String),
}

impl fmt::Display for GeminiError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::MissingApiKey => write!(f, "GEMINI_API_KEY is not configured."),
            Self::RequestFailed(msg) => write!(f, "Gemini request failed: {msg}"),
            Self::HttpError(status, body) => {
                write!(f, "Gemini API returned HTTP {status}: {body}")
            }
            Self::InvalidResponse(msg) => write!(f, "Invalid Gemini response: {msg}"),
            Self::InvalidJson(msg) => write!(f, "Gemini returned invalid JSON: {msg}"),
        }
    }
}

impl std::error::Error for GeminiError {}

#[derive(Clone)]
pub struct GeminiClient {
    http: reqwest::Client,
    api_key: Option<String>,
    model: String,
}

impl GeminiClient {
    pub fn new(api_key: Option<String>, model: String) -> Self {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(60))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());

        Self {
            http,
            api_key: api_key
                .map(|k| k.trim().to_string())
                .filter(|k| !k.is_empty()),
            model,
        }
    }

    pub fn configured(&self) -> bool {
        self.api_key.is_some()
    }

    pub fn model(&self) -> &str {
        &self.model
    }

    pub async fn generate_json(
        &self,
        system_instruction: &str,
        user_prompt: &str,
        temperature: f64,
    ) -> Result<(Value, Option<i32>), GeminiError> {
        let api_key = self.api_key.as_deref().ok_or(GeminiError::MissingApiKey)?;
        let body = json!({
            "systemInstruction": {
                "parts": [
                    { "text": system_instruction }
                ]
            },
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        { "text": user_prompt }
                    ]
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": temperature
            }
        });

        let mut candidate_models = vec![self.model.clone()];
        for fallback in ["gemini-2.5-flash-lite", "gemini-2.5-flash"] {
            if !candidate_models.iter().any(|m| m == fallback) {
                candidate_models.push(fallback.to_string());
            }
        }

        let mut last_err: Option<GeminiError> = None;

        for (idx, model_name) in candidate_models.iter().enumerate() {
            let max_attempts: u32 = if idx == 0 { 2 } else { 1 };
            for attempt in 0..max_attempts {
                if attempt > 0 {
                    tokio::time::sleep(Duration::from_millis(600 * attempt as u64)).await;
                }

                match self.send_model_request(model_name, api_key, &body).await {
                    Ok(result) => return Ok(result),
                    Err(GeminiError::HttpError(status, err_body))
                        if matches!(status, 404 | 429 | 500 | 502 | 503 | 504) =>
                    {
                        last_err = Some(GeminiError::HttpError(status, err_body));
                        if status == 404 {
                            break;
                        }
                    }
                    Err(GeminiError::RequestFailed(msg)) => {
                        last_err = Some(GeminiError::RequestFailed(msg));
                    }
                    Err(other) => return Err(other),
                }
            }
        }

        Err(last_err.unwrap_or_else(|| {
            GeminiError::RequestFailed("No Gemini model succeeded.".into())
        }))
    }

    async fn send_model_request(
        &self,
        model_name: &str,
        api_key: &str,
        body: &Value,
    ) -> Result<(Value, Option<i32>), GeminiError> {
        let url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
        );

        let response = self
            .http
            .post(&url)
            .json(body)
            .send()
            .await
            .map_err(|e| GeminiError::RequestFailed(e.to_string()))?;

        let status = response.status();
        if !status.is_success() {
            let err_body = response.text().await.unwrap_or_default();
            return Err(GeminiError::HttpError(status.as_u16(), err_body));
        }

        let payload: Value = response
            .json()
            .await
            .map_err(|e| GeminiError::InvalidResponse(e.to_string()))?;

        let tokens_used = payload
            .get("usageMetadata")
            .and_then(|u| u.get("totalTokenCount"))
            .and_then(Value::as_i64)
            .map(|t| t as i32);

        let text = payload
            .get("candidates")
            .and_then(Value::as_array)
            .and_then(|arr| arr.first())
            .and_then(|c| c.get("content"))
            .and_then(|c| c.get("parts"))
            .and_then(Value::as_array)
            .and_then(|parts| parts.first())
            .and_then(|p| p.get("text"))
            .and_then(Value::as_str)
            .ok_or_else(|| {
                GeminiError::InvalidResponse("Missing candidate text in Gemini payload.".into())
            })?;

        let cleaned = strip_code_fences(text);
        let parsed: Value = serde_json::from_str(cleaned)
            .map_err(|e| GeminiError::InvalidJson(format!("{e}: {cleaned}")))?;

        Ok((parsed, tokens_used))
    }
}

fn strip_code_fences(raw: &str) -> &str {
    let trimmed = raw.trim();
    let without_open = trimmed
        .strip_prefix("```json")
        .or_else(|| trimmed.strip_prefix("```"))
        .map(str::trim_start)
        .unwrap_or(trimmed);
    without_open
        .strip_suffix("```")
        .map(str::trim_end)
        .unwrap_or(without_open)
}
