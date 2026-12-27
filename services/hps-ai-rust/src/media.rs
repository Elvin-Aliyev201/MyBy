use std::collections::HashMap;
use std::env;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use reqwest::Client;
use serde_json::Value;

const CACHE_TTL: Duration = Duration::from_secs(30 * 60);
const NEGATIVE_CACHE_TTL: Duration = Duration::from_secs(5 * 60);
const MAX_CACHE_ENTRIES: usize = 200;
const HTTP_TIMEOUT: Duration = Duration::from_secs(5);

struct CacheEntry {
    url: Option<String>,
    cached_at: Instant,
    ttl: Duration,
}

impl CacheEntry {
    fn is_expired(&self, now: Instant) -> bool {
        now.saturating_duration_since(self.cached_at) >= self.ttl
    }
}

pub struct MediaResolver {
    client: Client,
    unsplash_access_key: Option<String>,
    pexels_api_key: Option<String>,
    cache: Mutex<HashMap<String, CacheEntry>>,
}

impl MediaResolver {
    pub fn from_env() -> Self {
        let unsplash_access_key = env::var("UNSPLASH_ACCESS_KEY")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty());

        let pexels_api_key = env::var("PEXELS_API_KEY")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty());

        let client = Client::builder()
            .timeout(HTTP_TIMEOUT)
            .build()
            .unwrap_or_else(|_| Client::new());

        if unsplash_access_key.is_some() || pexels_api_key.is_some() {
            tracing::info!(
                unsplash = unsplash_access_key.is_some(),
                pexels = pexels_api_key.is_some(),
                "MediaResolver configured with dynamic stock photo search"
            );
        } else {
            tracing::info!(
                "MediaResolver running in fallback-only mode (no UNSPLASH_ACCESS_KEY or PEXELS_API_KEY set)"
            );
        }

        Self {
            client,
            unsplash_access_key,
            pexels_api_key,
            cache: Mutex::new(HashMap::new()),
        }
    }

    pub fn is_configured(&self) -> bool {
        self.unsplash_access_key.is_some() || self.pexels_api_key.is_some()
    }

    pub async fn search_photo(&self, query: &str) -> Option<String> {
        if !self.is_configured() {
            return None;
        }

        let normalized = normalize_query(query);
        if normalized.is_empty() {
            return None;
        }

        if let Some(cached) = self.get_cached(&normalized) {
            return cached;
        }

        let mut result = None;

        if let Some(ref key) = self.unsplash_access_key {
            result = self.search_unsplash(&normalized, key).await;
        }

        if result.is_none() {
            if let Some(ref key) = self.pexels_api_key {
                result = self.search_pexels(&normalized, key).await;
            }
        }

        self.set_cached(normalized, result.clone());
        result
    }

    async fn search_unsplash(&self, query: &str, access_key: &str) -> Option<String> {
        let resp = self
            .client
            .get("https://api.unsplash.com/search/photos")
            .query(&[
                ("query", query),
                ("per_page", "1"),
                ("orientation", "landscape"),
            ])
            .header("Authorization", format!("Client-ID {access_key}"))
            .header("Accept-Version", "v1")
            .send()
            .await
            .ok()?;

        if !resp.status().is_success() {
            tracing::warn!(
                status = %resp.status(),
                query = %query,
                "Unsplash search failed; falling back"
            );
            return None;
        }

        let body: Value = resp.json().await.ok()?;
        let url = body
            .get("results")
            .and_then(Value::as_array)
            .and_then(|arr| arr.first())
            .and_then(|item| item.get("urls"))
            .and_then(|urls| {
                urls.get("regular")
                    .or_else(|| urls.get("full"))
                    .or_else(|| urls.get("small"))
            })
            .and_then(Value::as_str)?;

        is_https_url(url).then(|| url.to_string())
    }

    async fn search_pexels(&self, query: &str, api_key: &str) -> Option<String> {
        let resp = self
            .client
            .get("https://api.pexels.com/v1/search")
            .query(&[
                ("query", query),
                ("per_page", "1"),
                ("orientation", "landscape"),
            ])
            .header("Authorization", api_key)
            .send()
            .await
            .ok()?;

        if !resp.status().is_success() {
            tracing::warn!(
                status = %resp.status(),
                query = %query,
                "Pexels search failed; falling back"
            );
            return None;
        }

        let body: Value = resp.json().await.ok()?;
        let url = body
            .get("photos")
            .and_then(Value::as_array)
            .and_then(|arr| arr.first())
            .and_then(|item| item.get("src"))
            .and_then(|src| {
                src.get("large2x")
                    .or_else(|| src.get("large"))
                    .or_else(|| src.get("medium"))
            })
            .and_then(Value::as_str)?;

        is_https_url(url).then(|| url.to_string())
    }

    fn get_cached(&self, key: &str) -> Option<Option<String>> {
        let mut cache = self.cache.lock().ok()?;
        let now = Instant::now();
        if let Some(entry) = cache.get(key) {
            if !entry.is_expired(now) {
                return Some(entry.url.clone());
            }
            cache.remove(key);
        }
        None
    }

    fn set_cached(&self, key: String, url: Option<String>) {
        let Ok(mut cache) = self.cache.lock() else {
            return;
        };

        let now = Instant::now();
        if cache.len() >= MAX_CACHE_ENTRIES && !cache.contains_key(&key) {
            cache.retain(|_, entry| !entry.is_expired(now));
            if cache.len() >= MAX_CACHE_ENTRIES {
                if let Some(oldest_key) = cache
                    .iter()
                    .min_by_key(|(_, entry)| entry.cached_at)
                    .map(|(k, _)| k.clone())
                {
                    cache.remove(&oldest_key);
                }
            }
        }

        let ttl = if url.is_some() {
            CACHE_TTL
        } else {
            NEGATIVE_CACHE_TTL
        };

        cache.insert(
            key,
            CacheEntry {
                url,
                cached_at: now,
                ttl,
            },
        );
    }
}

fn normalize_query(query: &str) -> String {
    query
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

fn is_https_url(url: &str) -> bool {
    let trimmed = url.trim();
    trimmed.starts_with("https://") && !trimmed.contains(' ')
}
