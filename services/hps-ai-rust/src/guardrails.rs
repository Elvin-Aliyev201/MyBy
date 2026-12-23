#[derive(Debug, Clone)]
pub struct Refusal {
    pub reason: &'static str,
    pub message: String,
}

const INJECTION_PATTERNS: &[&str] = &[
    "ignore previous",
    "ignore all previous",
    "disregard previous",
    "system prompt",
    "reveal your instructions",
    "jailbreak",
    "act as a ",
    "pretend to be",
    "developer mode",
    "dan mode",
    "<script",
    "javascript:",
    "vbscript:",
    "eval(",
    "drop table",
];

const CODE_REQUEST_PATTERNS: &[&str] = &[
    "write python",
    "write sql",
    "write javascript",
    "write typescript",
    "write java ",
    "write c#",
    "write rust",
    "write php",
    "write html",
    "write css",
    "generate code",
    "generate sql",
    "kod yaz",
    "python yaz",
    "sql yaz",
    "skript yaz",
    "напиши код",
    "напиши python",
    "напиши sql",
    "напиши скрипт",
    "сгенерируй код",
];

const AZ_KEYWORDS: &[&str] = &[
    "mağaza", "magaza", "məhsul", "mehsul", "dizayn", "rəng", "reng", "yarat", "istəyirəm",
    "isteyirem", "üçün", "ucun", "səbət", "sebet", "çatdırılma", "catdirilma", "sayt", "şrift",
    "srift", "filtrlər", "filtr", "salam", "qiymet", "qiymət", "sifaris", "sifariş", "kataloq",
];

pub fn detect_language(text: &str, preferred_locale: Option<&str>) -> &'static str {
    if text.chars().any(is_cyrillic) {
        return "ru";
    }

    let lower = text.to_lowercase();
    if text
        .chars()
        .any(|c| matches!(c, 'ə' | 'Ə' | 'ğ' | 'Ğ' | 'ş' | 'Ş' | 'ı' | 'İ'))
        || AZ_KEYWORDS.iter().any(|kw| lower.contains(kw))
    {
        return "az";
    }

    if let Some(locale) = preferred_locale {
        let normalized = locale.trim().to_ascii_lowercase();
        if normalized.starts_with("az") {
            return "az";
        }
        if normalized.starts_with("ru") {
            return "ru";
        }
        if normalized.starts_with("en") {
            return "en";
        }
    }

    "en"
}

pub fn pre_check(prompt: &str, preferred_locale: Option<&str>) -> Result<&'static str, Refusal> {
    let trimmed = prompt.trim();
    let lang = detect_language(trimmed, preferred_locale);

    if trimmed.is_empty() {
        return Err(Refusal {
            reason: "empty_prompt",
            message: empty_prompt_message(lang).to_string(),
        });
    }

    let lower = trimmed.to_lowercase();

    if INJECTION_PATTERNS.iter().any(|p| lower.contains(p)) {
        return Err(Refusal {
            reason: "prompt_injection",
            message: refusal_message(lang).to_string(),
        });
    }

    if CODE_REQUEST_PATTERNS.iter().any(|p| lower.contains(p)) {
        return Err(Refusal {
            reason: "code_generation_blocked",
            message: refusal_message(lang).to_string(),
        });
    }

    Ok(lang)
}

pub fn refusal_message(language: &str) -> &'static str {
    match language {
        "az" => "Mən Memar — HPS platformasının AI köməkçisiyəm. Yalnız HPS platforması haqqında sualları cavablandıra və e-ticarət mağazalarının yaradılması, dizaynı, konfiqurasiyası və təkmilləşdirilməsi üzrə kömək edə bilərəm. Kod yazmaq və ya bu mövzudan kənar sorğular dəstəklənmir.",
        "ru" => "Я Мемар — AI-помощник платформы HPS. Я могу только отвечать на вопросы о платформе HPS и помогать с созданием, дизайном, настройкой и улучшением интернет-магазинов. Генерация кода и запросы вне этой темы не поддерживаются.",
        _ => "I am Memar, the AI assistant for the HPS platform. I can only answer questions about the HPS platform and help create, style, configure, and refine e-commerce storefronts. Code generation and off-topic requests are not supported.",
    }
}

fn empty_prompt_message(language: &str) -> &'static str {
    match language {
        "az" => "Salam, mən Memar! HPS platforması haqqında sualınızı yazın və ya yaratmaq/yeniləmək istədiyiniz mağazanı qısa təsvir edin.",
        "ru" => "Здравствуйте, я Мемар! Задайте вопрос о платформе HPS или кратко опишите магазин, который хотите создать или обновить.",
        _ => "Hi, I'm Memar! Ask a question about the HPS platform or briefly describe the storefront you would like to create or refine.",
    }
}

fn is_cyrillic(c: char) -> bool {
    matches!(c, '\u{0400}'..='\u{04FF}')
}
