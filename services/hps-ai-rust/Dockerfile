FROM rust:1.85-alpine AS builder
RUN apk add --no-cache musl-dev
WORKDIR /app
COPY Cargo.toml ./
COPY src ./src
RUN cargo build --release

FROM alpine:3.21
RUN apk add --no-cache ca-certificates curl && adduser -D -u 10001 hpsai
COPY --from=builder /app/target/release/hps-ai-rust /usr/local/bin/hps-ai-rust
USER hpsai
EXPOSE 4567
CMD ["hps-ai-rust"]
