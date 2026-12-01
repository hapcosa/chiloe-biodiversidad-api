# Binario estático sobre alpine. Sirve para dev y producción: el servicio es
# chico y no justifica un Dockerfile con hot reload aparte.
FROM golang:1.23-alpine AS builder

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN go vet ./... && go test ./...
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /out/salidas-service ./cmd

FROM alpine:3.20

# ca-certificates para HTTPS hacia el proveedor. La zona horaria va embebida
# en el binario (time/tzdata), no hace falta tzdata.
RUN apk add --no-cache ca-certificates && adduser -D -H appuser
COPY --from=builder /out/salidas-service /usr/local/bin/salidas-service
USER appuser

ENV API_PORT=8082
EXPOSE 8082

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8082/health || exit 1

CMD ["/usr/local/bin/salidas-service"]
