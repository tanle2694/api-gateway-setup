#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────
# Configure Kong with a sample service, route, and
# OIDC-style JWT validation via Keycloak.
#
# Prerequisites: docker compose up -d  (wait until healthy)
# ─────────────────────────────────────────────────────────
set -euo pipefail

KONG_ADMIN="http://localhost:8001"
KEYCLOAK="http://localhost:8080"
REALM="demo"

echo "⏳ Waiting for Kong Admin API..."
until curl -s "$KONG_ADMIN/status" > /dev/null 2>&1; do sleep 2; done
echo "✅ Kong is ready"

echo "⏳ Waiting for Keycloak..."
until curl -sf "$KEYCLOAK/realms/master" > /dev/null 2>&1; do sleep 3; done
echo "✅ Keycloak is ready"

# ── 1. Register all microservices + routes ──
# Format: "service-name:path-prefix"
SERVICES=(
  "user-service:/users"
  "product-service:/products"
  "order-service:/orders"
  "inventory-service:/inventory"
  "purchase-service:/purchase-orders"
  "payment-service:/payments"
  "shipping-service:/shipments"
  "notification-service:/notifications"
  "review-service:/reviews"
)

for entry in "${SERVICES[@]}"; do
  SVC="${entry%%:*}"
  PATH_PREFIX="${entry##*:}"
  ROUTE_NAME="${SVC%-service}-route"

  echo "🔧 Creating Kong service → $SVC..."
  curl -s -X PUT "$KONG_ADMIN/services/$SVC" \
    -d "name=$SVC" \
    -d "url=http://$SVC:8000" | jq .

  echo "🔧 Creating route $PATH_PREFIX → $SVC..."
  curl -s -X PUT "$KONG_ADMIN/services/$SVC/routes/$ROUTE_NAME" \
    -d "name=$ROUTE_NAME" \
    -d "paths[]=$PATH_PREFIX" \
    -d "strip_path=false" | jq .
done

# ── 3. Expose Keycloak token endpoint through Kong as /auth ──
echo "🔧 Creating Kong service → keycloak auth..."
curl -s -X PUT "$KONG_ADMIN/services/keycloak-auth" \
  -d name=keycloak-auth \
  -d "url=http://keycloak:8080/realms/$REALM/protocol/openid-connect" | jq .

echo "🔧 Creating route /auth → keycloak-auth..."
curl -s -X PUT "$KONG_ADMIN/services/keycloak-auth/routes/auth-route" \
  -d "name=auth-route" \
  -d "paths[]=/auth" \
  -d "strip_path=true" | jq .

# ── 4. Create Keycloak realm + client (internal, not exposed directly) ──
echo "🔧 Configuring Keycloak realm '$REALM'..."

# Get admin token
ADMIN_TOKEN=$(curl -s -X POST "$KEYCLOAK/realms/master/protocol/openid-connect/token" \
  -d "client_id=admin-cli" \
  -d "username=admin" \
  -d "password=admin" \
  -d "grant_type=password" | jq -r '.access_token')

# Create realm (ignore if exists)
curl -s -o /dev/null -w "" -X POST "$KEYCLOAK/admin/realms" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"realm\": \"$REALM\", \"enabled\": true}" || true

# Create public client for testing
curl -s -o /dev/null -w "" -X POST "$KEYCLOAK/admin/realms/$REALM/clients" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "kong-api",
    "enabled": true,
    "publicClient": true,
    "directAccessGrantsEnabled": true,
    "redirectUris": ["*"]
  }' || true

# Create confidential client for purchase-service (service-to-service calls)
curl -s -o /dev/null -w "" -X POST "$KEYCLOAK/admin/realms/$REALM/clients" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "purchase-service",
    "enabled": true,
    "publicClient": false,
    "secret": "purchase-service-secret",
    "serviceAccountsEnabled": true,
    "directAccessGrantsEnabled": false,
    "redirectUris": []
  }' || true
echo "✅ Created confidential client: purchase-service"

# Create a test user (Keycloak 26+ requires firstName/lastName/email in user profile)
curl -s -o /dev/null -w "" -X POST "$KEYCLOAK/admin/realms/$REALM/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "testuser@demo.local",
    "firstName": "Test",
    "lastName": "User",
    "enabled": true,
    "emailVerified": true,
    "requiredActions": [],
    "credentials": [{"type": "password", "value": "testpass", "temporary": false}]
  }' || true

# Clear any required actions on testuser (in case user already existed)
USER_ID=$(curl -s "$KEYCLOAK/admin/realms/$REALM/users" \
  -G --data-urlencode "username=testuser" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.[0].id')
if [ -n "$USER_ID" ] && [ "$USER_ID" != "null" ]; then
  curl -s -o /dev/null -X PUT "$KEYCLOAK/admin/realms/$REALM/users/$USER_ID" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"firstName":"Test","lastName":"User","email":"testuser@demo.local","emailVerified":true,"requiredActions":[]}' || true
  echo "✅ testuser profile completed and required actions cleared"
fi

# ── 5. Enable JWT plugin on Kong (validate Keycloak tokens) ──
JWKS_URL="http://keycloak:8080/realms/$REALM/protocol/openid-connect/certs"
ISS="http://localhost:8080/realms/$REALM"

echo "🔧 Enabling OpenID Connect JWT validation on Kong..."

# Use the built-in JWT plugin approach: fetch Keycloak's public key
# and register it as a Kong consumer + JWT credential.
# For production, consider the Kong OIDC plugin (Enterprise) or a custom plugin.

# Enable the JWT plugin on all microservices
for entry in "${SERVICES[@]}"; do
  SVC="${entry%%:*}"
  echo "🔒 Enabling JWT plugin on $SVC..."
  curl -s -X POST "$KONG_ADMIN/services/$SVC/plugins" \
    -d "name=jwt" \
    -d "config.claims_to_verify=exp" | jq .
done

# Create a Kong consumer for Keycloak-issued tokens
curl -s -X PUT "$KONG_ADMIN/consumers/keycloak" \
  -d "username=keycloak" | jq .

# Fetch the RSA public key from Keycloak JWKS endpoint (via docker network)
echo "🔑 Fetching Keycloak public key..."
KEYCLOAK_JWKS=$(curl -s "$KEYCLOAK/realms/$REALM/protocol/openid-connect/certs")
RSA_KEY=$(echo "$KEYCLOAK_JWKS" | jq -r '.keys[] | select(.kty=="RSA" and .use=="sig") | .x5c[0]' | head -1)
KID=$(echo "$KEYCLOAK_JWKS" | jq -r '.keys[] | select(.kty=="RSA" and .use=="sig") | .kid' | head -1)

if [ -n "$RSA_KEY" ] && [ "$RSA_KEY" != "null" ]; then
  PEM="-----BEGIN CERTIFICATE-----\n${RSA_KEY}\n-----END CERTIFICATE-----"
  RSA_PUBLIC_KEY=$(echo -e "$PEM" | openssl x509 -pubkey -noout 2>/dev/null || echo "")

  if [ -n "$RSA_PUBLIC_KEY" ]; then
    curl -s -X POST "$KONG_ADMIN/consumers/keycloak/jwt" \
      -d "key=$ISS" \
      -d "algorithm=RS256" \
      -d "rsa_public_key=$RSA_PUBLIC_KEY" \
      -d "secret=unused" | jq .
    echo "✅ JWT credential registered"
  else
    echo "⚠️  Could not extract RSA public key. You may need to configure JWT manually."
  fi
else
  echo "⚠️  No RSA signing key found in JWKS. Realm may still be initializing."
fi

# ── 6. Global plugins: correlation-id + opentelemetry ──
echo "🔧 Enabling correlation-id plugin (global)..."
curl -s -X POST "$KONG_ADMIN/plugins" \
  -d "name=correlation-id" \
  -d "config.header_name=X-Request-ID" \
  -d "config.generator=uuid" \
  -d "config.echo_downstream=true" | jq .

echo "🔧 Enabling opentelemetry plugin (global)..."
curl -s -X POST "$KONG_ADMIN/plugins" \
  -d "name=opentelemetry" \
  -d "config.traces_endpoint=http://jaeger:4318/v1/traces" \
  -d "config.http_response_header_for_traceid=X-Trace-ID" | jq .

echo ""
echo "════════════════════════════════════════════════════"
echo "  Setup complete!"
echo "════════════════════════════════════════════════════"
echo ""
echo "  Kong Proxy:    http://localhost:8000"
echo "  Kong Admin:    http://localhost:8001"
echo "  Kong Manager:  http://localhost:8002"
echo "  Keycloak:      http://localhost:8080"
echo ""
echo "  Keycloak admin:  admin / admin"
echo "  Test user:       testuser / testpass (realm: $REALM)"
echo ""
echo "  Routes registered (all JWT-protected):"
echo "    /users          → user-service"
echo "    /products       → product-service"
echo "    /orders         → order-service"
echo "    /inventory      → inventory-service"
echo "    /purchase-orders → purchase-service"
echo "    /payments        → payment-service"
echo "    /shipments       → shipping-service"
echo "    /notifications  → notification-service"
echo "    /reviews        → review-service"
echo "    /auth           → keycloak (token endpoint)"
echo ""
echo "  Test with:"
echo "    # Get a token from Keycloak"
echo "    TOKEN=\$(curl -s -X POST http://localhost:8080/realms/$REALM/protocol/openid-connect/token \\"
echo "      -d 'client_id=kong-api' \\"
echo "      -d 'username=testuser' \\"
echo "      -d 'password=testpass' \\"
echo "      -d 'grant_type=password' | jq -r '.access_token')"
echo ""
echo "    # Call a service (authenticated)"
echo "    curl -H \"Authorization: Bearer \$TOKEN\" http://localhost:8000/products"
echo ""
echo "    # Without token (should get 401)"
echo "    curl http://localhost:8000/products"
echo "════════════════════════════════════════════════════"
