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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "notification-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Notification Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB / message broker in production)
notifications: dict[str, dict] = {}

CHANNELS = {"email", "sms", "push"}
NOTIFICATION_TYPES = {
    "order_confirmed",
    "order_shipped",
    "order_delivered",
    "payment_success",
    "payment_failed",
    "password_reset",
    "custom",
}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class SendNotificationRequest(BaseModel):
    user_id: str
    channel: str
    type: str
    recipient: str  # email address, phone number, or device token
    subject: Optional[str] = None
    body: str
    metadata: Optional[dict] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/notifications")
def list_notifications(
    user_id: Optional[str] = None,
    channel: Optional[str] = None,
):
    result = list(notifications.values())
    if user_id:
        result = [n for n in result if n["user_id"] == user_id]
    if channel:
        result = [n for n in result if n["channel"] == channel]
    return {"notifications": result, "total": len(result)}


@app.get("/notifications/{notification_id}")
def get_notification(notification_id: str):
    if notification_id not in notifications:
        raise HTTPException(
            status_code=404, detail="Notification not found"
        )
    return notifications[notification_id]


@app.post("/notifications", status_code=201)
def send_notification(req: SendNotificationRequest):
    if req.channel not in CHANNELS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid channel '{req.channel}'. Valid: {CHANNELS}",
        )
    if req.type not in NOTIFICATION_TYPES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid type '{req.type}'."
                f" Valid types: {NOTIFICATION_TYPES}"
            ),
        )

    notification_id = str(uuid.uuid4())
    now = utcnow()
    notification = {
        "id": notification_id,
        "user_id": req.user_id,
        "channel": req.channel,
        "type": req.type,
        "recipient": req.recipient,
        "subject": req.subject,
        "body": req.body,
        "metadata": req.metadata or {},
        # Simulated: mark as sent immediately; in production, push to a queue
        "status": "sent",
        "sent_at": now,
        "created_at": now,
    }
    notifications[notification_id] = notification
    return notification


@app.post("/notifications/broadcast", status_code=201)
def broadcast(
    channel: str,
    type: str,
    body: str,
    recipients: list[str],
    subject: Optional[str] = None,
):
    if channel not in CHANNELS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid channel '{channel}'. Valid: {CHANNELS}",
        )
    now = utcnow()
    created = []
    for recipient in recipients:
        nid = str(uuid.uuid4())
        notifications[nid] = {
            "id": nid,
            "user_id": None,
            "channel": channel,
            "type": type,
            "recipient": recipient,
            "subject": subject,
            "body": body,
            "metadata": {},
            "status": "sent",
            "sent_at": now,
            "created_at": now,
        }
        created.append(nid)
    return {"sent": len(created), "notification_ids": created}
