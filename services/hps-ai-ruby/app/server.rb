# frozen_string_literal: true

require 'oj'
require 'sinatra/base'

require_relative 'middleware/internal_auth'
require_relative 'guardrails/scope_guard'
require_relative 'grounding/asset_grounder'
require_relative 'llm/gemini_client'
require_relative 'pipeline/brief_extractor'
require_relative 'pipeline/config_synthesizer'
require_relative 'pipeline/patch_refiner'
require_relative 'pipeline/self_repairer'

module HpsAi
  class Server < Sinatra::Base
    configure do
      set :show_exceptions, false
      set :raise_errors, false
      set :dump_errors, true
    end

    use HpsAi::Middleware::InternalAuth

    before do
      content_type 'application/json; charset=utf-8'
    end

    helpers do
      def gemini_client
        @gemini_client ||= HpsAi::Llm::GeminiClient.new
      end

      def scope_guard
        @scope_guard ||= HpsAi::Guardrails::ScopeGuard.new
      end

      def asset_grounder
        @asset_grounder ||= HpsAi::Grounding::AssetGrounder.new
      end

      def parse_request_json
        body = request.body.read.to_s
        return {} if body.strip.empty?

        Oj.load(body, mode: :compat)
      rescue Oj::ParseError => e
        halt 400, json_dump(error: 'invalid_json', message: "Malformed JSON body: #{e.message}")
      end

      def json_dump(data)
        Oj.dump(data, mode: :compat)
      end

      def refused_payload(language, reason, tokens_used = 0)
        {
          status: 'refused',
          language: language,
          assistantReply: scope_guard.refusal_message(language),
          refusalReason: reason,
          configDocument: nil,
          catalogBlueprint: nil,
          diffSummary: [],
          tokensUsed: tokens_used
        }
      end
    end

    get '/health' do
      json_dump(
        status: 'ok',
        service: 'hps-ai-ruby',
        geminiConfigured: gemini_client.configured?,
        model: gemini_client.model
      )
    end

    post '/internal/v1/plan' do
      payload = parse_request_json
      prompt = payload['prompt'].to_s
      store_id = payload['storeId'].to_s
      preferred_locale = payload['preferredLocale'] || payload['locale']
      current_config = payload['currentConfigDocument']
      history = payload['conversationHistory']

      guard_result = scope_guard.pre_check(prompt, preferred_locale)
      unless guard_result[:allowed]
        return json_dump(refused_payload(guard_result[:language], guard_result[:reason]))
      end

      language = guard_result[:language]
      unless gemini_client.configured?
        halt 503, json_dump(error: 'gemini_not_configured', message: 'GEMINI_API_KEY is not configured.')
      end

      total_tokens = 0
      extractor = HpsAi::Pipeline::BriefExtractor.new(gemini_client: gemini_client)
      brief_result = extractor.extract(
        prompt: prompt,
        language: language,
        has_current_config: current_config.is_a?(Hash) && !current_config.empty?,
        conversation_history: history
      )
      brief = brief_result[:brief]
      total_tokens += brief_result[:tokens_used].to_i

      if brief['intent'] == 'out_of_scope'
        return json_dump(refused_payload(brief['language'] || language, 'out_of_scope', total_tokens))
      end

      result = if brief['intent'] == 'store_refine' && current_config.is_a?(Hash) && !current_config.empty?
                 refiner = HpsAi::Pipeline::PatchRefiner.new(
                   gemini_client: gemini_client,
                   asset_grounder: asset_grounder
                 )
                 refiner.refine(
                   prompt: prompt,
                   store_id: store_id,
                   current_config: current_config,
                   brief: brief
                 )
               else
                 synthesizer = HpsAi::Pipeline::ConfigSynthesizer.new(
                   gemini_client: gemini_client,
                   asset_grounder: asset_grounder
                 )
                 synthesizer.synthesize(
                   prompt: prompt,
                   store_id: store_id,
                   brief: brief
                 )
               end

      total_tokens += result[:tokens_used].to_i

      json_dump(
        status: 'ready',
        language: brief['language'] || language,
        assistantReply: result[:assistant_reply],
        configDocument: result[:config_document],
        catalogBlueprint: result[:catalog_blueprint],
        diffSummary: result[:diff_summary],
        tokensUsed: total_tokens
      )
    rescue HpsAi::Llm::MissingApiKeyError => e
      halt 503, json_dump(error: 'gemini_not_configured', message: e.message)
    rescue HpsAi::Llm::ApiRequestError => e
      halt 502, json_dump(error: 'llm_request_failed', message: e.message)
    rescue HpsAi::Llm::InvalidJsonResponseError => e
      halt 502, json_dump(error: 'llm_invalid_json', message: e.message)
    end

    post '/internal/v1/repair' do
      payload = parse_request_json
      config_document = payload['configDocument']
      validation_errors = payload['validationErrors']
      store_id = payload['storeId']

      unless config_document.is_a?(Hash)
        halt 400, json_dump(error: 'invalid_request', message: 'configDocument must be a JSON object.')
      end

      unless gemini_client.configured?
        halt 503, json_dump(error: 'gemini_not_configured', message: 'GEMINI_API_KEY is not configured.')
      end

      repairer = HpsAi::Pipeline::SelfRepairer.new(
        gemini_client: gemini_client,
        asset_grounder: asset_grounder
      )
      result = repairer.repair(
        config_document: config_document,
        validation_errors: validation_errors,
        store_id: store_id
      )

      json_dump(
        configDocument: result[:config_document],
        repairedSummary: result[:repaired_summary],
        tokensUsed: result[:tokens_used]
      )
    rescue HpsAi::Llm::MissingApiKeyError => e
      halt 503, json_dump(error: 'gemini_not_configured', message: e.message)
    rescue HpsAi::Llm::ApiRequestError => e
      halt 502, json_dump(error: 'llm_request_failed', message: e.message)
    rescue HpsAi::Llm::InvalidJsonResponseError => e
      halt 502, json_dump(error: 'llm_invalid_json', message: e.message)
    end

    error do
      err = env['sinatra.error']
      status 500
      json_dump(error: 'internal_error', message: err&.message || 'Unexpected server error.')
    end
  end
end
