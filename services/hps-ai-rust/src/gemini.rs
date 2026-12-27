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
    fallback_model: Option<String>,
}

impl GeminiClient {
    pub fn new(api_key: Option<String>, model: String) -> Self {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(25))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());

        let fallback_model = std::env::var("GEMINI_FALLBACK_MODEL")
            .ok()
            .map(|m| m.trim().to_string())
            .filter(|m| !m.is_empty());

        Self {
            http,
            api_key: api_key
                .map(|k| k.trim().to_string())
                .filter(|k| !k.is_empty()),
            model,
            fallback_model,
        }
    }

    pub fn configured(&self) -> bool {
        self.api_key.is_some()
    }

    pub fn model(&self) -> &str {
        &self.model
    }

    pub async fn generate_with_google_search(
        &self,
        system_instruction: &str,
        user_prompt: &str,
        temperature: f64,
    ) -> Result<(Value, Option<i32>), GeminiError> {
        let api_key = match self.api_key.as_deref() {
            Some(k) => k,
            None => return Err(GeminiError::MissingApiKey),
        };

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
            "tools": [
                { "google_search": {} }
            ],
            "generationConfig": {
                "temperature": temperature
            }
        });

        let url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={api_key}",
            self.model
        );

        let search_attempt = tokio::time::timeout(
            Duration::from_secs(12),
            self.http.post(&url).json(&body).send(),
        )
        .await;

        if let Ok(Ok(response)) = search_attempt {
            if response.status().is_success() {
                if let Ok(payload) = response.json::<Value>().await {
                    let tokens = payload
                        .pointer("/usageMetadata/totalTokenCount")
                        .and_then(Value::as_i64)
                        .map(|t| t as i32);

                    let text = payload
                        .pointer("/candidates/0/content/parts")
                        .and_then(Value::as_array)
                        .map(|parts| {
                            parts
                                .iter()
                                .filter_map(|p| p.get("text").and_then(Value::as_str))
                                .collect::<Vec<_>>()
                                .join("\n")
                        })
                        .unwrap_or_default();

                    if !text.trim().is_empty() {
                        let cleaned = extract_and_repair_json(&text);
                        if let Ok(mut parsed) = serde_json::from_str::<Value>(&cleaned) {
                            if let Some(chunks) = payload
                                .pointer("/candidates/0/groundingMetadata/groundingChunks")
                                .and_then(Value::as_array)
                            {
                                let sources: Vec<Value> = chunks
                                    .iter()
                                    .filter_map(|c| {
                                        let web = c.get("web")?;
                                        let title = web.get("title").and_then(Value::as_str)?;
                                        let uri = web.get("uri").and_then(Value::as_str)?;
                                        Some(json!({ "title": title, "uri": uri }))
                                    })
                                    .take(4)
                                    .collect();
                                if !sources.is_empty() {
                                    if let Some(obj) = parsed.as_object_mut() {
                                        obj.insert("_groundedSources".to_string(), Value::Array(sources));
                                    }
                                }
                            }
                            return Ok((parsed, tokens));
                        }
                    }
                }
            }
        }

        self.generate_json(system_instruction, user_prompt, temperature)
            .await
    }

    pub async fn generate_text_stream(
        &self,
        system_instruction: &str,
        user_prompt: &str,
        temperature: f64,
        tx: tokio::sync::mpsc::Sender<Result<String, String>>,
    ) -> Result<(), GeminiError> {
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
                "temperature": temperature
            }
        });

        let mut candidate_models = vec![self.model.clone()];
        if let Some(ref fallback) = self.fallback_model {
            if fallback != &self.model {
                candidate_models.push(fallback.clone());
            }
        }

        let mut last_err: Option<GeminiError> = None;

        for model_name in &candidate_models {
            let url = format!(
                "https://generativelanguage.googleapis.com/v1beta/models/{model_name}:streamGenerateContent?alt=sse&key={api_key}"
            );

            let mut response = match self.http.post(&url).json(&body).send().await {
                Ok(resp) => resp,
                Err(err) => {
                    last_err = Some(GeminiError::RequestFailed(err.to_string()));
                    continue;
                }
            };

            if !response.status().is_success() {
                let status = response.status().as_u16();
                let err_body = response.text().await.unwrap_or_default();
                last_err = Some(GeminiError::HttpError(status, err_body));
                if matches!(status, 404 | 429 | 500 | 502 | 503 | 504) {
                    continue;
                }
                return Err(last_err.unwrap());
            }

            let mut buffer = String::new();
            let mut emitted_any = false;

            while let Ok(Some(chunk)) = response.chunk().await {
                let text = String::from_utf8_lossy(&chunk);
                buffer.push_str(&text);

                while let Some(newline_idx) = buffer.find('\n') {
                    let line = buffer[..newline_idx].trim().to_string();
                    buffer.drain(..=newline_idx);

                    if let Some(data) = line.strip_prefix("data:") {
                        let payload = data.trim();
                        if payload.is_empty() || payload == "[DONE]" {
                            continue;
                        }
                        if let Ok(parsed) = serde_json::from_str::<Value>(payload) {
                            if let Some(parts) = parsed
                                .pointer("/candidates/0/content/parts")
                                .and_then(Value::as_array)
                            {
                                for part in parts {
                                    if let Some(delta) = part.get("text").and_then(Value::as_str) {
                                        if !delta.is_empty() {
                                            emitted_any = true;
                                            if tx.send(Ok(delta.to_string())).await.is_err() {
                                                return Ok(());
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if emitted_any {
                return Ok(());
            }
            last_err = Some(GeminiError::InvalidResponse("Stream ended with no content.".into()));
        }

        Err(last_err.unwrap_or_else(|| {
            GeminiError::RequestFailed("No Gemini model succeeded for streaming.".into())
        }))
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
        if let Some(ref fallback) = self.fallback_model {
            if fallback != &self.model {
                candidate_models.push(fallback.clone());
            }
        }

        let mut last_err: Option<GeminiError> = None;
        let mut request_failed_attempts: u32 = 0;

        for (idx, model_name) in candidate_models.iter().enumerate() {
            let max_attempts: u32 = if idx == 0 { 2 } else { 1 };
            let mut json_retried = false;
            let mut attempt: u32 = 0;
            while attempt < max_attempts {
                if attempt > 0 {
                    tokio::time::sleep(Duration::from_millis(450 * attempt as u64)).await;
                }

                let attempt_body = if json_retried {
                    let mut low_temp = body.clone();
                    if let Some(cfg) = low_temp
                        .get_mut("generationConfig")
                        .and_then(Value::as_object_mut)
                    {
                        cfg.insert("temperature".to_string(), json!(temperature.min(0.1)));
                    }
                    low_temp
                } else {
                    body.clone()
                };

                match self
                    .send_model_request(model_name, api_key, &attempt_body)
                    .await
                {
                    Ok(result) => return Ok(result),
                    Err(GeminiError::InvalidJson(msg)) => {
                        last_err = Some(GeminiError::InvalidJson(msg));
                        if !json_retried {
                            json_retried = true;
                            continue;
                        }
                        break;
                    }
                    Err(GeminiError::HttpError(status, err_body))
                        if matches!(status, 404 | 429 | 500 | 502 | 503 | 504) =>
                    {
                        last_err = Some(GeminiError::HttpError(status, err_body));
                        if status == 404 {
                            break;
                        }
                    }
                    Err(GeminiError::RequestFailed(msg)) => {
                        request_failed_attempts += 1;
                        last_err = Some(GeminiError::RequestFailed(msg));
                        if request_failed_attempts >= 2 {
                            return Err(last_err.unwrap());
                        }
                    }
                    Err(other) => return Err(other),
                }
                attempt += 1;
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

        let repaired = extract_and_repair_json(text);
        let parsed: Value = serde_json::from_str(&repaired)
            .map_err(|e| GeminiError::InvalidJson(format!("{e}: {repaired}")))?;

        Ok((parsed, tokens_used))
    }
}

fn extract_and_repair_json(raw: &str) -> String {
    let fenced = strip_code_fences(raw);
    let sliced = match (fenced.find('{'), fenced.rfind('}')) {
        (Some(start), Some(end)) if end >= start => &fenced[start..=end],
        _ => fenced,
    };

    let chars: Vec<char> = sliced.chars().collect();
    let mut out = String::with_capacity(sliced.len());
    let mut in_string = false;
    let mut escape = false;
    let mut i = 0;

    while i < chars.len() {
        let ch = chars[i];
        if in_string {
            out.push(ch);
            if escape {
                escape = false;
            } else if ch == '\\' {
                escape = true;
            } else if ch == '"' {
                in_string = false;
            }
            i += 1;
            continue;
        }

        if ch == '"' {
            in_string = true;
            out.push(ch);
            i += 1;
            continue;
        }

        if ch == ',' {
            let mut j = i + 1;
            while j < chars.len() && chars[j].is_whitespace() {
                j += 1;
            }
            if j < chars.len() && matches!(chars[j], '}' | ']') {
                i += 1;
                continue;
            }
        }

        out.push(ch);
        i += 1;
    }

    out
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
