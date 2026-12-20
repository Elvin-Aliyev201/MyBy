FROM ruby:3.3-alpine

WORKDIR /app

RUN apk add --no-cache build-base curl

COPY Gemfile ./
RUN bundle config set --local without 'development test' \
    && bundle install --jobs 4 --retry 3 \
    && apk del build-base

COPY . .

RUN addgroup -S hpsai && adduser -S -G hpsai hpsai \
    && chown -R hpsai:hpsai /app

USER hpsai

ENV RACK_ENV=production
ENV PORT=4567

EXPOSE 4567

CMD ["bundle", "exec", "puma", "-C", "config/puma.rb"]
