FROM node:24-alpine

WORKDIR /app

# Install score-compose CLI (used by server.js to generate docker-compose
# manifests from Score specs — see docs/score-integration.md)
ARG SCORE_COMPOSE_VERSION=0.45.0
ARG TARGETARCH
RUN apk add --no-cache curl && \
    case "${TARGETARCH}" in \
      amd64) SCORE_COMPOSE_SHA256=f74ff57538c83fb7778d5b31acf0582c1e74798f13ef23435b26e35a1200783f ;; \
      arm64) SCORE_COMPOSE_SHA256=68148a9da1eee6e552ce95774cd5ff41a435ea8475ebdbe5b1911152c71690b3 ;; \
      *) echo "Unsupported architecture: ${TARGETARCH}" >&2; exit 1 ;; \
    esac && \
    curl -fsSL -o /tmp/score-compose.tar.gz \
      "https://github.com/score-spec/score-compose/releases/download/${SCORE_COMPOSE_VERSION}/score-compose_${SCORE_COMPOSE_VERSION}_linux_${TARGETARCH}.tar.gz" && \
    echo "${SCORE_COMPOSE_SHA256}  /tmp/score-compose.tar.gz" | sha256sum -c - && \
    tar -xzf /tmp/score-compose.tar.gz -C /usr/local/bin score-compose && \
    chmod +x /usr/local/bin/score-compose && \
    rm /tmp/score-compose.tar.gz && \
    apk del curl

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Create directories
RUN mkdir -p /app/specs /app/plugins /data

# Expose ports
EXPOSE 8081 8082

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start the service
CMD ["node", "server.js"]
