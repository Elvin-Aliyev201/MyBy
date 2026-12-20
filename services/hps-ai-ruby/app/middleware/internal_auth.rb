# frozen_string_literal: true

require 'digest'
require 'oj'
require 'rack/utils'
require 'securerandom'

module HpsAi
  module Middleware
    class InternalAuth
      CORRELATION_HEADER = 'HTTP_X_CORRELATION_ID'
      SECRET_HEADER = 'HTTP_X_HPS_INTERNAL_SECRET'
      HEALTH_PATH = '/health'

      def initialize(app)
        @app = app
      end

      def call(env)
        correlation_id = extract_or_generate_correlation_id(env)
        env['hps.correlation_id'] = correlation_id

        if env['REQUEST_METHOD'] == 'GET' && env['PATH_INFO'] == HEALTH_PATH
          return attach_correlation_header(@app.call(env), correlation_id)
        end

        expected_secret = ENV['AI_INTERNAL_SECRET'].to_s.strip
        unless expected_secret.empty?
          provided_secret = env[SECRET_HEADER].to_s
          unless valid_secret?(provided_secret, expected_secret)
            return unauthorized_response(correlation_id)
          end
        end

        attach_correlation_header(@app.call(env), correlation_id)
      end

      private

      def extract_or_generate_correlation_id(env)
        incoming = env[CORRELATION_HEADER].to_s.strip
        incoming.empty? ? SecureRandom.uuid : incoming
      end

      def valid_secret?(provided, expected)
        return false if provided.empty?

        provided_digest = Digest::SHA256.digest(provided)
        expected_digest = Digest::SHA256.digest(expected)
        Rack::Utils.secure_compare(provided_digest, expected_digest)
      end

      def unauthorized_response(correlation_id)
        body = Oj.dump(
          { error: 'unauthorized', message: 'Invalid or missing X-Hps-Internal-Secret header.' },
          mode: :compat
        )
        [
          401,
          {
            'content-type' => 'application/json; charset=utf-8',
            'x-correlation-id' => correlation_id
          },
          [body]
        ]
      end

      def attach_correlation_header(response, correlation_id)
        status, headers, body = response
        headers = headers.dup
        headers['x-correlation-id'] = correlation_id
        [status, headers, body]
      end
    end
  end
end
