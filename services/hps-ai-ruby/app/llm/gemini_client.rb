# frozen_string_literal: true

require 'faraday'
require 'oj'

module HpsAi
  module Llm
    class MissingApiKeyError < StandardError; end
    class ApiRequestError < StandardError; end
    class InvalidJsonResponseError < StandardError; end

    class GeminiClient
      BASE_URL = 'https://generativelanguage.googleapis.com'

      attr_reader :model

      def initialize(api_key: nil, model: nil, timeout: 60)
        @api_key = (api_key || ENV['GEMINI_API_KEY'] || ENV['Translation__GeminiApiKey']).to_s.strip
        @model = (model || ENV.fetch('GEMINI_MODEL', 'gemini-2.5-flash')).to_s.strip
        @timeout = timeout
      end

      def configured?
        !@api_key.empty?
      end

      def generate_json(system_instruction:, user_prompt:, temperature: 0.35)
        raise MissingApiKeyError, 'GEMINI_API_KEY is not configured.' unless configured?

        endpoint = "/v1beta/models/#{@model}:generateContent"
        payload = {
          systemInstruction: {
            parts: [{ text: system_instruction.to_s }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: user_prompt.to_s }]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: temperature
          }
        }

        response = connection.post(endpoint) do |req|
          req.params['key'] = @api_key
          req.headers['Content-Type'] = 'application/json'
          req.body = Oj.dump(payload, mode: :compat)
        end

        unless response.success?
          raise ApiRequestError, "Gemini HTTP #{response.status}: #{truncate(response.body)}"
        end

        parsed_envelope = parse_json(response.body)
        text = extract_candidate_text(parsed_envelope)
        json = parse_json(text)
        tokens_used = parsed_envelope.dig('usageMetadata', 'totalTokenCount').to_i

        { json: json, tokens_used: tokens_used }
      end

      private

      def connection
        @connection ||= Faraday.new(url: BASE_URL) do |f|
          f.options.timeout = @timeout
          f.options.open_timeout = 10
          f.adapter Faraday.default_adapter
        end
      end

      def extract_candidate_text(envelope)
        parts = envelope.dig('candidates', 0, 'content', 'parts')
        raise InvalidJsonResponseError, 'Gemini response contained no candidate parts.' unless parts.is_a?(Array) && !parts.empty?

        text = parts.map { |p| p['text'].to_s }.join
        raise InvalidJsonResponseError, 'Gemini response text was empty.' if text.strip.empty?

        clean_json_fence(text)
      end

      def clean_json_fence(text)
        stripped = text.strip
        return stripped unless stripped.start_with?('```')

        stripped.sub(/\A```(?:json)?\s*/i, '').sub(/\s*```\z/, '').strip
      end

      def parse_json(raw)
        Oj.load(raw.to_s, mode: :compat)
      rescue Oj::ParseError => e
        raise InvalidJsonResponseError, "Failed to parse JSON from Gemini: #{e.message}"
      end

      def truncate(text, max_length = 400)
        str = text.to_s
        str.length > max_length ? "#{str[0, max_length]}..." : str
      end
    end
  end
end
