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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "inventory-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Inventory Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
# product_id -> {id, name, stock, reserved}
inventory: dict[str, dict] = {
    "prod-001": {
        "id": "prod-001",
        "name": "Widget A",
        "stock": 100,
        "reserved": 0,
    },
    "prod-002": {
        "id": "prod-002",
        "name": "Widget B",
        "stock": 50,
        "reserved": 0,
    },
}

# reservation_id -> {id, order_id, product_id, quantity, status}
reservations: dict[str, dict] = {}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class AddStockRequest(BaseModel):
    name: str
    stock: int


class ReserveRequest(BaseModel):
    order_id: str
    product_id: str
    quantity: int


class DeductRequest(BaseModel):
    reservation_id: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/inventory")
def list_inventory():
    return {"products": list(inventory.values()), "total": len(inventory)}


@app.get("/inventory/{product_id}")
def get_product(product_id: str):
    if product_id not in inventory:
        raise HTTPException(status_code=404, detail="Product not found")
    return inventory[product_id]


@app.post("/inventory", status_code=201)
def add_product(req: AddStockRequest):
    product_id = str(uuid.uuid4())
    product = {
        "id": product_id,
        "name": req.name,
        "stock": req.stock,
        "reserved": 0,
    }
    inventory[product_id] = product
    return product


# Step 2 of saga: reserve stock for an order (soft hold)
@app.post("/inventory/reserve", status_code=201)
def reserve_stock(req: ReserveRequest):
    if req.product_id not in inventory:
        raise HTTPException(status_code=404, detail="Product not found")

    product = inventory[req.product_id]
    available = product["stock"] - product["reserved"]
    if req.quantity > available:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Insufficient stock. Available: {available},"
                f" requested: {req.quantity}"
            ),
        )

    reservation_id = str(uuid.uuid4())
    inventory[req.product_id]["reserved"] += req.quantity
    reservation = {
        "id": reservation_id,
        "order_id": req.order_id,
        "product_id": req.product_id,
        "quantity": req.quantity,
        "status": "reserved",
        "created_at": utcnow(),
    }
    reservations[reservation_id] = reservation
    return reservation


# Step 5 of saga: deduct reserved stock after shipment
@app.post("/inventory/deduct")
def deduct_stock(req: DeductRequest):
    if req.reservation_id not in reservations:
        raise HTTPException(status_code=404, detail="Reservation not found")

    reservation = reservations[req.reservation_id]
    if reservation["status"] != "reserved":
        raise HTTPException(
            status_code=409,
            detail=(
                f"Reservation already in status '{reservation['status']}'"
            ),
        )

    product_id = reservation["product_id"]
    qty = reservation["quantity"]
    inventory[product_id]["stock"] -= qty
    inventory[product_id]["reserved"] -= qty
    reservations[req.reservation_id]["status"] = "deducted"

    return {
        "reservation_id": req.reservation_id,
        "product_id": product_id,
        "deducted": qty,
        "remaining_stock": inventory[product_id]["stock"],
    }


# Compensating action: release a reservation (used on payment failure)
@app.post("/inventory/release")
def release_reservation(req: DeductRequest):
    if req.reservation_id not in reservations:
        raise HTTPException(status_code=404, detail="Reservation not found")

    reservation = reservations[req.reservation_id]
    if reservation["status"] != "reserved":
        raise HTTPException(
            status_code=409,
            detail=(
                f"Reservation already in status '{reservation['status']}'"
            ),
        )

    product_id = reservation["product_id"]
    inventory[product_id]["reserved"] -= reservation["quantity"]
    reservations[req.reservation_id]["status"] = "released"

    return {"reservation_id": req.reservation_id, "status": "released"}


@app.get("/inventory/reservations/{order_id}")
def get_reservations_for_order(order_id: str):
    result = [r for r in reservations.values() if r["order_id"] == order_id]
    return {"reservations": result, "total": len(result)}
