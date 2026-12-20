# frozen_string_literal: true

require 'oj'

module HpsAi
  module Pipeline
    class ConfigSynthesizer
      SYSTEM_INSTRUCTION = <<~PROMPT
        You are the HPS AI Store Architect. You design declarative e-commerce storefronts for the HPS platform.
        You ONLY output valid JSON matching the schema below.
        STRICT PROHIBITIONS:
        - NEVER output raw HTML, CSS, JavaScript, SQL, or executable code.
        - NEVER invent custom top-level keys outside the requested JSON structure.
        - NEVER answer off-topic or non-e-commerce requests.
        - Write ALL user-facing storefront text and "assistantReply" in the user's detected language (az, en, or ru).
        - Use ONLY fonts from the provided allowedFonts list and Iconify IDs matching "^[a-z0-9-]+:[a-z0-9-]+$".
        - Ensure WCAG AA contrast for colors (textPrimary vs background/surface, onPrimary vs primary).
        - Every semantic block must have a unique non-empty "id".
        - Include required core blocks:
          * semanticLayout.header.leftBlocks: "logo"
          * semanticLayout.header.rightBlocks: "cart_trigger"
          * semanticLayout.main.sections: "catalog_explorer"
          * semanticLayout.pdp.blocks: "product_summary", "buy_actions"
          * semanticLayout.aside.cartDrawerBlocks: "cart_items_list", "cart_summary_footer"

        Output JSON structure:
        {
          "assistantReply": "concise friendly summary in user language",
          "diffSummary": ["short bullet summarizing key design/config decisions"],
          "configDocument": {
            "schemaVersion": "1.0",
            "storeId": "<storeId>",
            "modules": {
              "products": true, "categories": true, "brands": true, "attributes": true,
              "filters": true, "search": true, "cart": true, "orders": true,
              "banners": true, "wishlist": true, "compare": false, "reviews": true,
              "coupons": true, "shipping": true, "variants": true, "customers": true, "support": true
            },
            "attributes": [
              { "code": "slug", "label": "Label", "dataType": "string|number|boolean|enum", "options": [] }
            ],
            "filters": [
              { "id": "f-1", "attributeCode": "slug", "label": "Label", "widgetType": "checkbox|range|toggle", "slot": "sidebar|top_bar" }
            ],
            "search": [
              { "id": "s-1", "placeholder": "Search...", "searchableAttributes": ["name"], "slot": "header|top_bar" }
            ],
            "navigation": [
              { "id": "nav-1", "label": "Label", "url": "/catalog" }
            ],
            "banners": [],
            "shippingMethods": [
              {
                "id": "ship-1",
                "name": "Standard",
                "description": "...",
                "price": 5.0,
                "freeOverAmount": 100.0,
                "estimatedDays": "1-3",
                "enabled": true,
                "zone": "National",
                "cutOffHour": 17,
                "sameDayEligible": false,
                "isPickup": false,
                "pickupAddress": null
              }
            ],
            "support": { "email": "support@example.com", "phone": null, "hours": "09:00-18:00" },
            "theme": {
              "presetId": "mood_key",
              "colors": {
                "background": "#...", "surface": "#...", "primary": "#...", "onPrimary": "#...",
                "accent": "#...", "textPrimary": "#...", "textSecondary": "#...", "border": "#..."
              },
              "typography": {
                "headingFont": "...", "bodyFont": "...", "monoFont": "IBM Plex Sans"
              },
              "components": {
                "cardStyle": "bordered|elevated|flat", "cardRadius": "none|sm|md|lg",
                "cardImageRatio": "1:1|4:5|3:4", "buttonVariant": "solid|outline", "badgeStyle": "subtle|solid"
              },
              "effects": { "enableGlassmorphism": true }
            },
            "layout": {
              "activeSlots": ["header", "top_bar", "sidebar", "main", "footer"],
              "slotTitles": { "sidebar": "Filters" }
            },
            "semanticLayout": {
              "header": {
                "announcementEnabled": true, "announcementText": "...", "height": "standard",
                "sticky": true, "glass": false, "showCategoryRibbon": true,
                "leftBlocks": [], "centerBlocks": [], "rightBlocks": []
              },
              "main": { "sections": [] },
              "pdp": { "galleryLayout": "thumbnails_bottom", "blocks": [] },
              "aside": { "sidebarPosition": "left", "sidebarBlocks": [], "cartDrawerBlocks": [] },
              "footer": { "columnsDesktop": 4, "tone": "surface", "copyrightText": "...", "showPoweredBy": true, "blocks": [] }
            }
          },
          "catalogBlueprint": {
            "categories": [
              { "name": "...", "slug": "...", "description": "..." }
            ],
            "sampleProducts": [
              { "name": "...", "categorySlug": "...", "price": 49.99, "description": "...", "attributes": {} }
            ]
          }
        }
      PROMPT

      def initialize(gemini_client:, asset_grounder:)
        @gemini_client = gemini_client
        @asset_grounder = asset_grounder
      end

      def synthesize(prompt:, store_id:, brief:)
        registry = @asset_grounder.registry_summary
        user_payload = {
          userPrompt: prompt,
          storeId: store_id,
          brief: brief,
          allowedFonts: registry[:fonts],
          verifiedIcons: registry[:icons],
          availableMoods: registry[:moods]
        }

        result = @gemini_client.generate_json(
          system_instruction: SYSTEM_INSTRUCTION,
          user_prompt: Oj.dump(user_payload, mode: :compat),
          temperature: 0.35
        )

        payload = result[:json].is_a?(Hash) ? result[:json] : {}
        grounded_doc = @asset_grounder.sanitize_and_ground!(
          payload['configDocument'],
          store_id,
          preferred_mood: brief['paletteMood']
        )

        {
          assistant_reply: payload['assistantReply'].to_s,
          diff_summary: Array(payload['diffSummary']).map(&:to_s),
          config_document: grounded_doc,
          catalog_blueprint: payload['catalogBlueprint'].is_a?(Hash) ? payload['catalogBlueprint'] : { 'categories' => [], 'sampleProducts' => [] },
          tokens_used: result[:tokens_used]
        }
      end
    end
  end
end
