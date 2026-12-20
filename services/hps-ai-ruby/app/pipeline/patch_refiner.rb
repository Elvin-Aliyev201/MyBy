# frozen_string_literal: true

require 'oj'

module HpsAi
  module Pipeline
    class PatchRefiner
      SYSTEM_INSTRUCTION = <<~PROMPT
        You are the HPS AI Store Architect performing a targeted refinement on an existing StoreConfigDocument.
        Rules:
        - Apply ONLY the changes requested by the user.
        - Preserve all untouched sections, attributes, filters, navigation, shippingMethods, theme values, and block IDs.
        - NEVER generate raw HTML, CSS, JavaScript, SQL, or code.
        - Write "assistantReply" and "diffSummary" in the user's detected language (az, en, or ru).
        - Keep all required core semantic blocks enabled: logo, cart_trigger, catalog_explorer, product_summary, buy_actions, cart_items_list, cart_summary_footer.

        Output strict JSON:
        {
          "assistantReply": "concise summary of what was updated in user language",
          "diffSummary": ["short bullet per change applied"],
          "configDocument": { ...full updated StoreConfigDocument... },
          "catalogBlueprint": null
        }
      PROMPT

      def initialize(gemini_client:, asset_grounder:)
        @gemini_client = gemini_client
        @asset_grounder = asset_grounder
      end

      def refine(prompt:, store_id:, current_config:, brief:)
        registry = @asset_grounder.registry_summary
        user_payload = {
          userPrompt: prompt,
          storeId: store_id,
          brief: brief,
          currentConfigDocument: current_config,
          allowedFonts: registry[:fonts],
          verifiedIcons: registry[:icons]
        }

        result = @gemini_client.generate_json(
          system_instruction: SYSTEM_INSTRUCTION,
          user_prompt: Oj.dump(user_payload, mode: :compat),
          temperature: 0.25
        )

        payload = result[:json].is_a?(Hash) ? result[:json] : {}
        grounded_doc = @asset_grounder.sanitize_and_ground!(
          payload['configDocument'] || current_config,
          store_id,
          preferred_mood: brief['paletteMood']
        )

        {
          assistant_reply: payload['assistantReply'].to_s,
          diff_summary: Array(payload['diffSummary']).map(&:to_s),
          config_document: grounded_doc,
          catalog_blueprint: payload['catalogBlueprint'].is_a?(Hash) ? payload['catalogBlueprint'] : nil,
          tokens_used: result[:tokens_used]
        }
      end
    end
  end
end
