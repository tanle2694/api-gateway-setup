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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "shipping-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Shipping Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
shipments: dict[str, dict] = {}

SHIPMENT_STATUSES = {"created", "picked_up", "in_transit", "delivered", "failed"}
CARRIERS = {"fedex", "ups", "dhl", "usps"}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class Address(BaseModel):
    street: str
    city: str
    state: str
    postal_code: str
    country: str = "US"


class CreateShipmentRequest(BaseModel):
    order_id: str
    customer_id: str
    carrier: str
    destination: Address
    items_description: Optional[str] = None


class UpdateShipmentStatus(BaseModel):
    status: str
    location: Optional[str] = None
    note: Optional[str] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/shipments")
def list_shipments(order_id: Optional[str] = None):
    result = list(shipments.values())
    if order_id:
        result = [s for s in result if s["order_id"] == order_id]
    return {"shipments": result, "total": len(result)}


@app.get("/shipments/{shipment_id}")
def get_shipment(shipment_id: str):
    if shipment_id not in shipments:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return shipments[shipment_id]


# Step 4 of saga: create shipment after payment succeeds
@app.post("/shipments", status_code=201)
def create_shipment(req: CreateShipmentRequest):
    if req.carrier not in CARRIERS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid carrier '{req.carrier}'. Valid: {CARRIERS}",
        )

    shipment_id = str(uuid.uuid4())
    tracking_number = f"{req.carrier.upper()}-{uuid.uuid4().hex[:10].upper()}"
    now = utcnow()
    shipment = {
        "id": shipment_id,
        "order_id": req.order_id,
        "customer_id": req.customer_id,
        "carrier": req.carrier,
        "tracking_number": tracking_number,
        "destination": req.destination.model_dump(),
        "items_description": req.items_description,
        "status": "created",
        "events": [
            {"status": "created", "timestamp": now, "location": None}
        ],
        "created_at": now,
        "updated_at": now,
    }
    shipments[shipment_id] = shipment
    return shipment


@app.patch("/shipments/{shipment_id}/status")
def update_shipment_status(shipment_id: str, req: UpdateShipmentStatus):
    if shipment_id not in shipments:
        raise HTTPException(status_code=404, detail="Shipment not found")
    if req.status not in SHIPMENT_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid status '{req.status}'."
                f" Valid statuses: {SHIPMENT_STATUSES}"
            ),
        )

    now = utcnow()
    shipments[shipment_id]["status"] = req.status
    shipments[shipment_id]["updated_at"] = now
    shipments[shipment_id]["events"].append(
        {
            "status": req.status,
            "timestamp": now,
            "location": req.location,
            "note": req.note,
        }
    )
    return shipments[shipment_id]


@app.get("/shipments/track/{tracking_number}")
def track_by_number(tracking_number: str):
    for shipment in shipments.values():
        if shipment["tracking_number"] == tracking_number:
            return shipment
    raise HTTPException(status_code=404, detail="Tracking number not found")
