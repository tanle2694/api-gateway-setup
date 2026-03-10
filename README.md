A microservices e-commerce system using Kong API Gateway with Keycloak JWT authentication, built with open-source tools:
- docker-compose
- Kong Gateway 3.9
- Keycloak 26.1
- Jaeger (distributed tracing)

## Architecture

```
Client → Kong Gateway (:8000) → Backend Services (each on internal :8000)
              ↕
         Keycloak (:8080)  ← JWT validation via Kong JWT plugin
```

**Components:**
- **Kong Gateway** — API gateway with JWT validation plugin and distributed tracing
- **Keycloak** — Identity provider (issues & manages JWT tokens)
- **Backend Services** — Python 3.12 + FastAPI microservices (in-memory store)
- **Frontend** — React 18 + TypeScript + Vite SPA (dev server on :3000)
- **Jaeger** — Distributed tracing backend (OTLP)
- **PostgreSQL** — Separate databases for Kong and Keycloak

**Route mapping** (all JWT-protected except `/auth`):

| Kong Route      | Service              |
|-----------------|----------------------|
| `/auth`         | Keycloak (passthrough, no JWT) |
| `/users`        | user-service         |
| `/products`     | product-service      |
| `/orders`       | order-service        |
| `/inventory`    | inventory-service    |
| `/purchases`    | purchase-service     |
| `/payments`     | payment-service      |
| `/shipping`     | shipping-service     |
| `/notifications`| notification-service |
| `/reviews`      | review-service       |
| `/images`       | image-service        |

## Quick Start

```bash
# 1. Start all services
docker compose up -d --build

# 2. Wait for services to be healthy (~30-60s)
docker compose ps

# 3. Run the setup script (configures Kong routes, Keycloak realm, JWT plugin)
./kong/setup.sh

# 4. (Optional) Start the frontend dev server
cd services/frontend-service
npm install
npm run dev   # Vite on :3000, proxies /api → Kong :8000
```

## Testing

```bash
# Get a JWT token from Keycloak
TOKEN=$(curl -s -X POST http://localhost:8080/realms/demo/protocol/openid-connect/token \
  -d 'client_id=kong-api' \
  -d 'username=testuser' \
  -d 'password=testpass' \
  -d 'grant_type=password' | jq -r '.access_token')

# List images (authenticated)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/images

# Upload an image
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -F 'file=@photo.jpg' http://localhost:8000/images

# Get a specific image metadata
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/images/{image_id}

# Delete an image
curl -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:8000/images/{image_id}

# Without token (should return 401)
curl http://localhost:8000/images
```

## Service Endpoints

| Service        | URL                       |
|----------------|---------------------------|
| Kong Proxy     | http://localhost:8000     |
| Kong Admin API | http://localhost:8001     |
| Kong Manager   | http://localhost:8002     |
| Keycloak       | http://localhost:8080     |
| Jaeger UI      | http://localhost:16686    |
| Frontend (dev) | http://localhost:3000     |

## Credentials

| Service   | Username | Password |
|-----------|----------|----------|
| Keycloak  | admin    | admin    |
| Test User | testuser | testpass |
