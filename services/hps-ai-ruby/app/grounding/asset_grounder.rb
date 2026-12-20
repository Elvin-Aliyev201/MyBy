# frozen_string_literal: true

require 'securerandom'
require 'uri'

module HpsAi
  module Grounding
    class AssetGrounder
      DEFAULT_MODULES = {
        'products' => true,
        'categories' => true,
        'brands' => true,
        'attributes' => true,
        'filters' => true,
        'search' => true,
        'cart' => true,
        'orders' => true,
        'banners' => true,
        'wishlist' => true,
        'compare' => false,
        'reviews' => true,
        'coupons' => true,
        'shipping' => true,
        'variants' => true,
        'customers' => true,
        'support' => true
      }.freeze

      VALID_SLOTS = %w[header top_bar sidebar main pdp aside footer].freeze
      REQUIRED_SLOTS = %w[header sidebar top_bar].freeze

      ALLOWED_FONTS = [
        'Inter',
        'Manrope',
        'Plus Jakarta Sans',
        'Playfair Display',
        'Cormorant Garamond',
        'Montserrat',
        'Rubik',
        'Lora',
        'IBM Plex Sans',
        'Onest'
      ].freeze

      ICONIFY_ID_REGEX = /\A[a-z0-9-]+:[a-z0-9-]+\z/
      UNSAFE_TEXT_REGEX = %r{<\s*/?\s*(script|iframe|object|embed|style|link|meta)[^>]*>|javascript\s*:|vbscript\s*:|on[a-z]+\s*=}i
      HEX_COLOR_REGEX = /\A#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\z/

      MOOD_REGISTRIES = {
        'dark_luxury' => {
          colors: {
            'background' => '#0B0B0D',
            'surface' => '#16161A',
            'primary' => '#D4AF37',
            'onPrimary' => '#0B0B0D',
            'accent' => '#B8962E',
            'textPrimary' => '#F5F3EE',
            'textSecondary' => '#B5B0A6',
            'border' => '#2A2A31'
          },
          typography: {
            'headingFont' => 'Cormorant Garamond',
            'bodyFont' => 'Manrope',
            'monoFont' => 'IBM Plex Sans'
          },
          images: [
            'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1600&q=80'
          ],
          lottie_url: 'https://assets2.lottiefiles.com/packages/lf20_u4yrau.json'
        },
        'bright_minimal' => {
          colors: {
            'background' => '#FFFFFF',
            'surface' => '#F7F7F8',
            'primary' => '#111827',
            'onPrimary' => '#FFFFFF',
            'accent' => '#4B5563',
            'textPrimary' => '#111827',
            'textSecondary' => '#4B5563',
            'border' => '#E5E7EB'
          },
          typography: {
            'headingFont' => 'Plus Jakarta Sans',
            'bodyFont' => 'Inter',
            'monoFont' => 'IBM Plex Sans'
          },
          images: [
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80'
          ],
          lottie_url: 'https://assets10.lottiefiles.com/packages/lf20_jbrw3hcz.json'
        },
        'editorial_warm' => {
          colors: {
            'background' => '#FAF6F0',
            'surface' => '#F2EBE0',
            'primary' => '#5C3A21',
            'onPrimary' => '#FAF6F0',
            'accent' => '#9A6B4C',
            'textPrimary' => '#2C211A',
            'textSecondary' => '#665347',
            'border' => '#DFD3C3'
          },
          typography: {
            'headingFont' => 'Playfair Display',
            'bodyFont' => 'Lora',
            'monoFont' => 'IBM Plex Sans'
          },
          images: [
            'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1600&q=80'
          ],
          lottie_url: 'https://assets9.lottiefiles.com/packages/lf20_touohxv0.json'
        },
        'modern_clean' => {
          colors: {
            'background' => '#F8FAFC',
            'surface' => '#FFFFFF',
            'primary' => '#0F172A',
            'onPrimary' => '#FFFFFF',
            'accent' => '#2563EB',
            'textPrimary' => '#0F172A',
            'textSecondary' => '#475569',
            'border' => '#E2E8F0'
          },
          typography: {
            'headingFont' => 'Onest',
            'bodyFont' => 'Inter',
            'monoFont' => 'IBM Plex Sans'
          },
          images: [
            'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1600&q=80'
          ],
          lottie_url: 'https://assets3.lottiefiles.com/packages/lf20_w51pcehl.json'
        },
        'botanical_fresh' => {
          colors: {
            'background' => '#F5F8F4',
            'surface' => '#FFFFFF',
            'primary' => '#1F4D3A',
            'onPrimary' => '#FFFFFF',
            'accent' => '#5C8D6B',
            'textPrimary' => '#1B2A22',
            'textSecondary' => '#4D6155',
            'border' => '#D4E0D7'
          },
          typography: {
            'headingFont' => 'Lora',
            'bodyFont' => 'Manrope',
            'monoFont' => 'IBM Plex Sans'
          },
          images: [
            'https://images.unsplash.com/photo-1470058869958-2a77ade41c02?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1463320726281-696a485928c7?auto=format&fit=crop&w=1600&q=80'
          ],
          lottie_url: 'https://assets5.lottiefiles.com/packages/lf20_jmgekfqg.json'
        },
        'urban_bold' => {
          colors: {
            'background' => '#111111',
            'surface' => '#1D1D1F',
            'primary' => '#FF5A1F',
            'onPrimary' => '#111111',
            'accent' => '#FACC15',
            'textPrimary' => '#F9FAFB',
            'textSecondary' => '#A1A1AA',
            'border' => '#2E2E32'
          },
          typography: {
            'headingFont' => 'Montserrat',
            'bodyFont' => 'Rubik',
            'monoFont' => 'IBM Plex Sans'
          },
          images: [
            'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1600&q=80',
            'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80'
          ],
          lottie_url: 'https://assets8.lottiefiles.com/packages/lf20_V9t630.json'
        }
      }.freeze

      VERIFIED_ICONS = %w[
        lucide:truck
        lucide:shield-check
        lucide:sparkles
        lucide:clock
        lucide:refresh-cw
        lucide:headphones
        lucide:credit-card
        lucide:package
        lucide:heart
        lucide:star
        lucide:search
        lucide:shopping-bag
        lucide:map-pin
        lucide:award
        lucide:check-circle
        lucide:zap
      ].freeze

      REQUIRED_HEADER_BLOCKS = %w[logo cart_trigger].freeze
      REQUIRED_MAIN_BLOCKS = %w[catalog_explorer].freeze
      REQUIRED_PDP_BLOCKS = %w[product_summary buy_actions].freeze
      REQUIRED_CART_DRAWER_BLOCKS = %w[cart_items_list cart_summary_footer].freeze

      def registry_summary
        {
          moods: MOOD_REGISTRIES.keys,
          fonts: ALLOWED_FONTS,
          icons: VERIFIED_ICONS
        }
      end

      def sanitize_and_ground!(config_doc, store_id, preferred_mood: nil)
        doc = config_doc.is_a?(Hash) ? deep_stringify_keys(config_doc) : {}
        mood_key = resolve_mood(preferred_mood)
        mood = MOOD_REGISTRIES.fetch(mood_key)

        doc['schemaVersion'] = '1.0'
        doc['storeId'] = store_id.to_s unless store_id.to_s.empty?

        doc['modules'] = normalize_modules(doc['modules'])
        doc['attributes'] = normalize_array(doc['attributes'])
        doc['filters'] = normalize_array(doc['filters'])
        doc['search'] = normalize_array(doc['search'])
        doc['navigation'] = normalize_array(doc['navigation']) if doc.key?('navigation') && !doc['navigation'].nil?
        doc['banners'] = normalize_array(doc['banners']) if doc.key?('banners') && !doc['banners'].nil?
        doc['shippingMethods'] = normalize_shipping_methods(doc['shippingMethods']) if doc.key?('shippingMethods') && !doc['shippingMethods'].nil?
        doc['layout'] = normalize_layout(doc['layout'])
        doc['theme'] = normalize_theme(doc['theme'], mood, mood_key)
        doc['semanticLayout'] = normalize_semantic_layout(doc['semanticLayout'], mood)

        sanitize_strings_and_urls!(doc, mood)
        ensure_unique_block_ids!(doc['semanticLayout'])

        doc
      end

      private

      def resolve_mood(preferred_mood)
        candidate = preferred_mood.to_s.strip.downcase
        return candidate if MOOD_REGISTRIES.key?(candidate)

        'modern_clean'
      end

      def normalize_modules(raw_modules)
        result = DEFAULT_MODULES.dup
        if raw_modules.is_a?(Hash)
          DEFAULT_MODULES.each_key do |key|
            if raw_modules.key?(key)
              result[key] = raw_modules[key] == true
            end
          end
        end
        result
      end

      def normalize_array(value)
        value.is_a?(Array) ? value.select { |item| item.is_a?(Hash) } : []
      end

      def normalize_layout(raw_layout)
        layout = raw_layout.is_a?(Hash) ? raw_layout.dup : {}
        slots = layout['activeSlots'].is_a?(Array) ? layout['activeSlots'].map(&:to_s) : []
        slots = slots.select { |s| VALID_SLOTS.include?(s) }.uniq
        REQUIRED_SLOTS.each { |req| slots << req unless slots.include?(req) }
        layout['activeSlots'] = slots
        layout['slotTitles'] = layout['slotTitles'] if layout['slotTitles'].is_a?(Hash)
        layout
      end

      def normalize_shipping_methods(raw_methods)
        normalize_array(raw_methods).map.with_index do |method, idx|
          m = method.dup
          m['id'] = "ship-#{idx + 1}" if m['id'].to_s.strip.empty?
          m['name'] = "Standard Shipping" if m['name'].to_s.strip.empty?
          m['price'] = [m['price'].to_f, 0.0].max
          m['enabled'] = true unless m.key?('enabled')
          m['sameDayEligible'] = m['sameDayEligible'] == true
          m['isPickup'] = m['isPickup'] == true

          cutoff = m['cutOffHour']
          if cutoff.nil? || cutoff == ''
            m['cutOffHour'] = nil
          elsif cutoff.is_a?(Numeric) && cutoff.to_i.between?(0, 23)
            m['cutOffHour'] = cutoff.to_i
          else
            m['cutOffHour'] = nil
          end

          m
        end
      end

      def normalize_theme(raw_theme, mood, mood_key)
        theme = raw_theme.is_a?(Hash) ? raw_theme.dup : {}
        theme['presetId'] = mood_key if theme['presetId'].to_s.strip.empty?

        colors = theme['colors'].is_a?(Hash) ? theme['colors'].dup : {}
        mood[:colors].each do |key, default_hex|
          colors[key] = default_hex unless valid_hex?(colors[key])
        end

        enforce_contrast!(colors, 'textPrimary', 'background', '#111827', '#F9FAFB')
        enforce_contrast!(colors, 'textPrimary', 'surface', '#111827', '#F9FAFB')
        enforce_contrast!(colors, 'onPrimary', 'primary', '#111827', '#FFFFFF')
        theme['colors'] = colors

        typo = theme['typography'].is_a?(Hash) ? theme['typography'].dup : {}
        typo['headingFont'] = mood[:typography]['headingFont'] unless ALLOWED_FONTS.include?(typo['headingFont'])
        typo['bodyFont'] = mood[:typography]['bodyFont'] unless ALLOWED_FONTS.include?(typo['bodyFont'])
        typo['monoFont'] = mood[:typography]['monoFont'] unless ALLOWED_FONTS.include?(typo['monoFont'])
        typo['labelFont'] = typo['bodyFont'] if typo['labelFont'] && !ALLOWED_FONTS.include?(typo['labelFont'])
        theme['typography'] = typo

        theme['components'] = theme['components'].is_a?(Hash) ? theme['components'] : {
          'cardStyle' => 'bordered',
          'cardRadius' => 'md',
          'cardImageRatio' => '4:5',
          'buttonVariant' => 'solid',
          'badgeStyle' => 'subtle'
        }
        theme['effects'] = { 'enableGlassmorphism' => true } unless theme['effects'].is_a?(Hash)
        theme
      end

      def normalize_semantic_layout(raw_semantic, mood)
        semantic = raw_semantic.is_a?(Hash) ? raw_semantic.dup : {}

        header = semantic['header'].is_a?(Hash) ? semantic['header'].dup : {}
        header['height'] = 'standard' if header['height'].to_s.strip.empty?
        header['sticky'] = true unless header.key?('sticky')
        header['showCategoryRibbon'] = true unless header.key?('showCategoryRibbon')
        header['leftBlocks'] = normalize_block_list(header['leftBlocks'])
        header['centerBlocks'] = normalize_block_list(header['centerBlocks'])
        header['rightBlocks'] = normalize_block_list(header['rightBlocks'])
        ensure_required_block!(header['leftBlocks'], 'logo', 'header-logo')
        ensure_required_block!(header['rightBlocks'], 'cart_trigger', 'header-cart-trigger')
        semantic['header'] = header

        main = semantic['main'].is_a?(Hash) ? semantic['main'].dup : {}
        main['sections'] = normalize_block_list(main['sections'])
        ensure_required_block!(main['sections'], 'catalog_explorer', 'main-catalog-explorer')
        semantic['main'] = main

        pdp = semantic['pdp'].is_a?(Hash) ? semantic['pdp'].dup : {}
        pdp['galleryLayout'] = 'thumbnails_bottom' if pdp['galleryLayout'].to_s.strip.empty?
        pdp['blocks'] = normalize_block_list(pdp['blocks'])
        REQUIRED_PDP_BLOCKS.each do |type|
          ensure_required_block!(pdp['blocks'], type, "pdp-#{type}")
        end
        semantic['pdp'] = pdp

        aside = semantic['aside'].is_a?(Hash) ? semantic['aside'].dup : {}
        aside['sidebarPosition'] = 'left' if aside['sidebarPosition'].to_s.strip.empty?
        aside['sidebarBlocks'] = normalize_block_list(aside['sidebarBlocks'])
        aside['cartDrawerBlocks'] = normalize_block_list(aside['cartDrawerBlocks'])
        REQUIRED_CART_DRAWER_BLOCKS.each do |type|
          ensure_required_block!(aside['cartDrawerBlocks'], type, "cart-#{type}")
        end
        semantic['aside'] = aside

        footer = semantic['footer'].is_a?(Hash) ? semantic['footer'].dup : {}
        footer['columnsDesktop'] = 4 unless footer['columnsDesktop'].is_a?(Numeric) && footer['columnsDesktop'].to_i.between?(1, 6)
        footer['tone'] = 'surface' if footer['tone'].to_s.strip.empty?
        footer['showPoweredBy'] = true unless footer.key?('showPoweredBy')
        footer['blocks'] = normalize_block_list(footer['blocks'])
        semantic['footer'] = footer

        assign_fallback_media!(semantic['main']['sections'], mood)
        semantic
      end

      def normalize_block_list(raw_list)
        normalize_array(raw_list).map do |block|
          b = block.dup
          b['enabled'] = true unless b.key?('enabled')
          b['visibleDesktop'] = true unless b.key?('visibleDesktop')
          b['visibleMobile'] = true unless b.key?('visibleMobile')
          b['columnsDesktop'] = 1 unless b['columnsDesktop'].is_a?(Numeric) && b['columnsDesktop'].to_i >= 1
          b['columnsTablet'] = 1 unless b['columnsTablet'].is_a?(Numeric) && b['columnsTablet'].to_i >= 1
          b['columnsMobile'] = 1 unless b['columnsMobile'].is_a?(Numeric) && b['columnsMobile'].to_i >= 1
          b
        end
      end

      def ensure_required_block!(blocks, required_type, default_id)
        existing = blocks.find { |b| b['type'].to_s == required_type }
        if existing
          existing['enabled'] = true
          existing['id'] = default_id if existing['id'].to_s.strip.empty?
        else
          blocks << {
            'id' => default_id,
            'type' => required_type,
            'columnsDesktop' => 1,
            'columnsTablet' => 1,
            'columnsMobile' => 1,
            'visibleDesktop' => true,
            'visibleMobile' => true,
            'enabled' => true
          }
        end
      end

      def assign_fallback_media!(sections, mood)
        images = mood[:images]
        sections.each_with_index do |block, idx|
          if block['type'].to_s.include?('hero') && !safe_https_url?(block['imageUrl'])
            block['imageUrl'] = images[idx % images.length]
          end
          if block.key?('lottieUrl') && !block['lottieUrl'].nil? && !safe_https_url?(block['lottieUrl'])
            block['lottieUrl'] = mood[:lottie_url]
          end
        end
      end

      def sanitize_strings_and_urls!(node, mood)
        case node
        when Hash
          node.each do |key, value|
            if key == 'iconId' && !value.nil?
              node[key] = ICONIFY_ID_REGEX.match?(value.to_s.strip) ? value.to_s.strip : VERIFIED_ICONS.first
            elsif %w[imageUrl videoUrl].include?(key) && !value.nil? && !value.to_s.empty?
              node[key] = safe_https_url?(value) ? value.to_s.strip : mood[:images].first
            elsif key == 'lottieUrl' && !value.nil? && !value.to_s.empty?
              node[key] = safe_https_url?(value) ? value.to_s.strip : mood[:lottie_url]
            elsif %w[ctaUrl announcementCtaUrl url].include?(key) && !value.nil?
              node[key] = sanitize_link_url(value)
            elsif value.is_a?(String)
              node[key] = strip_unsafe_markup(value)
            else
              sanitize_strings_and_urls!(value, mood)
            end
          end
        when Array
          node.each { |item| sanitize_strings_and_urls!(item, mood) }
        end
      end

      def ensure_unique_block_ids!(semantic_layout)
        seen = {}
        collect_block_lists(semantic_layout).each do |list|
          list.each do |block|
            raw_id = block['id'].to_s.strip.gsub(/[^a-zA-Z0-9_-]/, '-')
            base_id = raw_id.empty? ? (block['type'].to_s.empty? ? 'block' : block['type'].to_s) : raw_id
            candidate = base_id
            counter = 2
            while seen.key?(candidate)
              candidate = "#{base_id}-#{counter}"
              counter += 1
            end
            seen[candidate] = true
            block['id'] = candidate
          end
        end
      end

      def collect_block_lists(semantic_layout)
        [
          semantic_layout.dig('header', 'leftBlocks'),
          semantic_layout.dig('header', 'centerBlocks'),
          semantic_layout.dig('header', 'rightBlocks'),
          semantic_layout.dig('main', 'sections'),
          semantic_layout.dig('pdp', 'blocks'),
          semantic_layout.dig('aside', 'sidebarBlocks'),
          semantic_layout.dig('aside', 'cartDrawerBlocks'),
          semantic_layout.dig('footer', 'blocks')
        ].compact
      end

      def strip_unsafe_markup(value)
        value.gsub(UNSAFE_TEXT_REGEX, '').strip
      end

      def sanitize_link_url(value)
        str = value.to_s.strip
        return str if str.empty? || str.start_with?('/') || str.start_with?('#')
        return str if safe_https_url?(str)

        '/'
      end

      def safe_https_url?(value)
        str = value.to_s.strip
        return false if str.empty?

        uri = URI.parse(str)
        uri.is_a?(URI::HTTPS) && !uri.host.to_s.empty?
      rescue URI::InvalidURIError
        false
      end

      def valid_hex?(value)
        HEX_COLOR_REGEX.match?(value.to_s.strip)
      end

      def enforce_contrast!(colors, fg_key, bg_key, dark_fallback, light_fallback)
        fg = colors[fg_key]
        bg = colors[bg_key]
        return unless valid_hex?(fg) && valid_hex?(bg)
        return if contrast_ratio(fg, bg) >= 4.5

        dark_ratio = contrast_ratio(dark_fallback, bg)
        light_ratio = contrast_ratio(light_fallback, bg)
        colors[fg_key] = dark_ratio >= light_ratio ? dark_fallback : light_fallback
      end

      def contrast_ratio(hex_a, hex_b)
        l1 = relative_luminance(hex_a)
        l2 = relative_luminance(hex_b)
        lighter = [l1, l2].max
        darker = [l1, l2].min
        (lighter + 0.05) / (darker + 0.05)
      end

      def relative_luminance(hex)
        r, g, b = parse_rgb(hex).map do |channel|
          s = channel / 255.0
          s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055)**2.4
        end
        (0.2126 * r) + (0.7152 * g) + (0.0722 * b)
      end

      def parse_rgb(hex)
        clean = hex.to_s.strip.delete_prefix('#')
        clean = clean.chars.map { |c| c * 2 }.join if clean.length == 3
        [clean[0, 2].to_i(16), clean[2, 2].to_i(16), clean[4, 2].to_i(16)]
      end

      def deep_stringify_keys(obj)
        case obj
        when Hash
          obj.each_with_object({}) { |(k, v), acc| acc[k.to_s] = deep_stringify_keys(v) }
        when Array
          obj.map { |item| deep_stringify_keys(item) }
        else
          obj
        end
      end
    end
  end
end
