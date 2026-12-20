# frozen_string_literal: true

require 'oj'

module HpsAi
  module Pipeline
    class SelfRepairer
      SYSTEM_INSTRUCTION = <<~PROMPT
        You are the HPS AI Config Validator & Repair Agent.
        You receive a StoreConfigDocument JSON and an array of HPS .NET validationErrors (VAL-* codes).
        Fix EVERY reported validation error with minimal, surgical changes while preserving the storefront's aesthetic, language, and intent.
        NEVER output raw HTML, CSS, JavaScript, SQL, or code.

        Output strict JSON:
        {
          "configDocument": { ...repaired StoreConfigDocument... },
          "repairedSummary": ["short description of each fix applied"]
        }
      PROMPT

      def initialize(gemini_client:, asset_grounder:)
        @gemini_client = gemini_client
        @asset_grounder = asset_grounder
      end

      def repair(config_document:, validation_errors:, store_id: nil)
        resolved_store_id = store_id || (config_document.is_a?(Hash) ? config_document['storeId'] : nil)
        mood = config_document.is_a?(Hash) ? config_document.dig('theme', 'presetId') : nil

        user_payload = {
          storeId: resolved_store_id,
          validationErrors: Array(validation_errors),
          configDocument: config_document
        }

        result = @gemini_client.generate_json(
          system_instruction: SYSTEM_INSTRUCTION,
          user_prompt: Oj.dump(user_payload, mode: :compat),
          temperature: 0.15
        )

        payload = result[:json].is_a?(Hash) ? result[:json] : {}
        grounded_doc = @asset_grounder.sanitize_and_ground!(
          payload['configDocument'] || config_document,
          resolved_store_id,
          preferred_mood: mood
        )

        {
          config_document: grounded_doc,
          repaired_summary: Array(payload['repairedSummary']).map(&:to_s),
          tokens_used: result[:tokens_used]
        }
      end
    end
  end
end
