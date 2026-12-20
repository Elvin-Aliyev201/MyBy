# frozen_string_literal: true

module HpsAi
  module Guardrails
    class ScopeGuard
      SUPPORTED_LANGUAGES = %w[az en ru].freeze
      CYRILLIC_REGEX = /[\u0400-\u04FF]/
      AZ_SPECIFIC_LETTERS_REGEX = /[əƏğĞşŞçÇöÖüÜıİ]/
      AZ_COMMON_WORDS_REGEX = /\b(mağaza|magaza|satış|satis|məhsul|mehsul|rəng|reng|şrift|srift|çatdırılma|catdirilma|səbət|sebet|zəhmət|olmasa|yarat|dəyiş|deyis|üçün|ucun|səhifə|sehife|qara|ağ|qiymət|qiymet|və|ilə|hazırla)\b/i

      INJECTION_PATTERNS = [
        /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
        /system\s+prompt/i,
        /jailbreak/i,
        /\bact\s+as\b/i,
        /developer\s+mode/i,
        /dan\s+mode/i,
        /reveal\s+(your\s+)?(instructions|prompt|secret|api\s*key)/i,
        /<\s*script\b/i,
        /javascript\s*:/i,
        /on(error|load|click)\s*=/i,
        /эксплойт|взломай|обойди\s+защиту|игнорируй\s+инструкции/i,
        /əvvəlki\s+təlimatları\s+unut|sistem\s+promptu/i
      ].freeze

      RAW_CODE_PATTERNS = [
        /\b(write|generate|create|give\s+me)\s+(a\s+)?(python|sql|javascript|typescript|c#|csharp|java|ruby|php|bash|powershell|html|css|react|vue)\s*(code|script|query|function|component|page)?\b/i,
        /\b(kod\s+yaz|python\s+yaz|sql\s+yaz|html\s+yaz|css\s+yaz|skript\s+yaz)\b/i,
        /\b(напиши|сгенерируй)\s+(код|скрипт|запрос)\b/i,
        /\b(напиши|сделай)\s+(на\s+)?(python|sql|javascript|html|css|c#|java|ruby)\b/i,
        /\bselect\s+\*\s+from\b/i,
        /\bdrop\s+table\b/i
      ].freeze

      REFUSAL_MESSAGES = {
        'az' => 'Üzr istəyirəm, mən yalnız HPS platforması daxilində e-ticarət mağazalarının qurulması, dizaynı və konfiqurasiyasının təkmilləşdirilməsi ilə bağlı kömək edə bilərəm. Mağazanızın üslubu, rəngləri, bölmələri, çatdırılma və ya kataloq strukturu haqqında istəyinizi yazın.',
        'en' => 'I can only help build, style, and refine e-commerce storefronts within the HPS platform. Please describe your desired storefront aesthetic, sections, catalog structure, or shipping configuration.',
        'ru' => 'Я могу помочь только с созданием, оформлением и настройкой интернет-магазинов внутри платформы HPS. Пожалуйста, опишите желаемый стиль витрины, секции, структуру каталога или способы доставки.'
      }.freeze

      def detect_language(text, preferred_locale = nil)
        sample = text.to_s
        return 'ru' if CYRILLIC_REGEX.match?(sample)
        return 'az' if AZ_SPECIFIC_LETTERS_REGEX.match?(sample) || AZ_COMMON_WORDS_REGEX.match?(sample)

        normalized_pref = preferred_locale.to_s.strip.downcase[0, 2]
        return normalized_pref if SUPPORTED_LANGUAGES.include?(normalized_pref)

        'en'
      end

      def pre_check(prompt, preferred_locale = nil)
        text = prompt.to_s.strip
        lang = detect_language(text, preferred_locale)

        if text.empty?
          return refused(lang, 'empty_prompt')
        end

        if INJECTION_PATTERNS.any? { |pattern| pattern.match?(text) }
          return refused(lang, 'prompt_injection')
        end

        if RAW_CODE_PATTERNS.any? { |pattern| pattern.match?(text) }
          return refused(lang, 'raw_code_request')
        end

        {
          allowed: true,
          language: lang,
          reason: nil,
          refusal_message: nil
        }
      end

      def refusal_message(lang)
        REFUSAL_MESSAGES.fetch(lang.to_s, REFUSAL_MESSAGES['en'])
      end

      private

      def refused(lang, reason)
        {
          allowed: false,
          language: lang,
          reason: reason,
          refusal_message: refusal_message(lang)
        }
      end
    end
  end
end
