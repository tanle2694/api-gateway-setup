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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "order-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Order Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
orders: dict[str, dict] = {}

ORDER_STATUSES = {"pending", "confirmed", "shipped", "delivered", "cancelled"}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class OrderItem(BaseModel):
    product_id: str
    quantity: int
    unit_price: float


class CreateOrderRequest(BaseModel):
    customer_id: str
    items: list[OrderItem]


class UpdateOrderStatus(BaseModel):
    status: str
    note: Optional[str] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/orders")
def list_orders(customer_id: Optional[str] = None):
    result = list(orders.values())
    if customer_id:
        result = [o for o in result if o["customer_id"] == customer_id]
    return {"orders": result, "total": len(result)}


@app.get("/orders/{order_id}")
def get_order(order_id: str):
    if order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    return orders[order_id]


@app.post("/orders", status_code=201)
def create_order(req: CreateOrderRequest):
    order_id = str(uuid.uuid4())
    total = sum(item.quantity * item.unit_price for item in req.items)
    now = utcnow()
    order = {
        "id": order_id,
        "customer_id": req.customer_id,
        "items": [item.model_dump() for item in req.items],
        "total": round(total, 2),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    orders[order_id] = order
    return order


@app.patch("/orders/{order_id}/status")
def update_order_status(order_id: str, req: UpdateOrderStatus):
    if order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    if req.status not in ORDER_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid status '{req.status}'."
                f" Valid statuses: {ORDER_STATUSES}"
            ),
        )
    orders[order_id]["status"] = req.status
    orders[order_id]["updated_at"] = utcnow()
    if req.note:
        orders[order_id]["note"] = req.note
    return orders[order_id]


@app.delete("/orders/{order_id}")
def cancel_order(order_id: str):
    if order_id not in orders:
        raise HTTPException(status_code=404, detail="Order not found")
    if orders[order_id]["status"] in {"shipped", "delivered"}:
        raise HTTPException(
            status_code=409,
            detail="Cannot cancel an order that has been shipped or delivered",
        )
    orders[order_id]["status"] = "cancelled"
    orders[order_id]["updated_at"] = utcnow()
    return orders[order_id]
