import hashlib
import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from opentelemetry import trace
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.sampling import ALWAYS_ON, ALWAYS_OFF, ParentBased, TraceIdRatioBased
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


def _build_sampler():
    name = os.getenv("OTEL_TRACES_SAMPLER", "always_on")
    arg = float(os.getenv("OTEL_TRACES_SAMPLER_ARG", "1.0"))
    if name == "always_off":
        return ALWAYS_OFF
    if name == "traceidratio":
        return TraceIdRatioBased(arg)
    if name == "parentbased_always_on":
        return ParentBased(root=ALWAYS_ON)
    if name == "parentbased_traceidratio":
        return ParentBased(root=TraceIdRatioBased(arg))
    return ALWAYS_ON

_otlp_endpoint = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://jaeger:4318")
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "user-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="User Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
users: dict[str, dict] = {}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    # NOTE: use bcrypt/argon2 in production, never plain SHA-256
    return hashlib.sha256(password.encode()).hexdigest()


class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
    full_name: Optional[str] = None


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/users")
def list_users():
    # Strip password hashes from public listing
    return {
        "users": [
            {k: v for k, v in u.items() if k != "password_hash"}
            for u in users.values()
        ],
        "total": len(users),
    }


@app.get("/users/{user_id}")
def get_user(user_id: str):
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    user = {k: v for k, v in users[user_id].items() if k != "password_hash"}
    return user


@app.post("/users/register", status_code=201)
def register(req: RegisterRequest):
    if any(u["username"] == req.username for u in users.values()):
        raise HTTPException(
            status_code=409, detail="Username already taken"
        )
    if any(u["email"] == req.email for u in users.values()):
        raise HTTPException(
            status_code=409, detail="Email already registered"
        )

    user_id = str(uuid.uuid4())
    now = utcnow()
    users[user_id] = {
        "id": user_id,
        "username": req.username,
        "email": req.email,
        "full_name": req.full_name,
        "password_hash": hash_password(req.password),
        "role": "customer",
        "created_at": now,
        "updated_at": now,
    }
    return {k: v for k, v in users[user_id].items() if k != "password_hash"}


@app.post("/users/login")
def login(req: LoginRequest):
    user = next(
        (u for u in users.values() if u["username"] == req.username), None
    )
    if not user or user["password_hash"] != hash_password(req.password):
        raise HTTPException(
            status_code=401, detail="Invalid username or password"
        )
    # In production, return a JWT token instead
    return {
        "user_id": user["id"],
        "username": user["username"],
        "role": user["role"],
        "token": f"mock-jwt-{uuid.uuid4().hex}",
    }


@app.patch("/users/{user_id}")
def update_profile(user_id: str, req: UpdateProfileRequest):
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    if req.full_name is not None:
        users[user_id]["full_name"] = req.full_name
    if req.email is not None:
        users[user_id]["email"] = req.email
    users[user_id]["updated_at"] = utcnow()
    return {k: v for k, v in users[user_id].items() if k != "password_hash"}


@app.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str):
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    del users[user_id]
