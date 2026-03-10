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
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from service_client import service_request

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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "purchase-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Purchase / Procurement Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)
HTTPXClientInstrumentor().instrument()

# In-memory store (use a real DB in production)
purchase_orders: dict[str, dict] = {}
suppliers: dict[str, dict] = {
    "SUP-001": {"id": "SUP-001", "name": "Acme Supplies", "contact": "acme@example.com"},
    "SUP-002": {"id": "SUP-002", "name": "Global Goods", "contact": "gg@example.com"},
}

PO_STATUSES = {"draft", "pending_approval", "approved", "received", "cancelled"}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class PurchaseOrderItem(BaseModel):
    product_id: str
    quantity: int
    unit_cost: float


class CreatePurchaseOrderRequest(BaseModel):
    supplier_id: str
    items: list[PurchaseOrderItem]
    note: Optional[str] = None


class UpdatePOStatus(BaseModel):
    status: str
    note: Optional[str] = None


class CreateSupplierRequest(BaseModel):
    name: str
    contact: str


@app.get("/health")
def health():
    return {"status": "ok"}


# ── Suppliers ──────────────────────────────────────────────────────────────

@app.get("/suppliers")
def list_suppliers():
    return {"suppliers": list(suppliers.values()), "total": len(suppliers)}


@app.get("/suppliers/{supplier_id}")
def get_supplier(supplier_id: str):
    if supplier_id not in suppliers:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return suppliers[supplier_id]


@app.post("/suppliers", status_code=201)
def create_supplier(req: CreateSupplierRequest):
    supplier_id = str(uuid.uuid4())
    supplier = {"id": supplier_id, "name": req.name, "contact": req.contact}
    suppliers[supplier_id] = supplier
    return supplier


# ── Purchase Orders ────────────────────────────────────────────────────────

@app.get("/purchase-orders")
def list_purchase_orders(supplier_id: Optional[str] = None):
    result = list(purchase_orders.values())
    if supplier_id:
        result = [po for po in result if po["supplier_id"] == supplier_id]
    return {"purchase_orders": result, "total": len(result)}


@app.get("/purchase-orders/{po_id}")
def get_purchase_order(po_id: str):
    if po_id not in purchase_orders:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return purchase_orders[po_id]


@app.post("/purchase-orders", status_code=201)
def create_purchase_order(req: CreatePurchaseOrderRequest):
    if req.supplier_id not in suppliers:
        raise HTTPException(status_code=404, detail="Supplier not found")

    po_id = str(uuid.uuid4())
    total = sum(i.quantity * i.unit_cost for i in req.items)
    now = utcnow()
    po = {
        "id": po_id,
        "supplier_id": req.supplier_id,
        "items": [i.model_dump() for i in req.items],
        "total_cost": round(total, 2),
        "status": "draft",
        "note": req.note,
        "created_at": now,
        "updated_at": now,
    }
    purchase_orders[po_id] = po
    return po


@app.put("/purchase-orders/{po_id}/status")
def update_po_status(po_id: str, req: UpdatePOStatus):
    if po_id not in purchase_orders:
        raise HTTPException(
            status_code=404, detail="Purchase order not found"
        )
    if req.status not in PO_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{req.status}'. Valid: {PO_STATUSES}",
        )

    po = purchase_orders[po_id]
    old_status = po["status"]
    po["status"] = req.status
    po["updated_at"] = utcnow()
    if req.note:
        po["note"] = req.note

    # On approval, reserve inventory for each item via service-to-service call
    if req.status == "approved" and old_status != "approved":
        reservation_ids = []
        for item in po["items"]:
            resp = service_request(
                "POST",
                "/inventory/reserve",
                json={
                    "order_id": po_id,
                    "product_id": item["product_id"],
                    "quantity": item["quantity"],
                },
            )
            if resp.status_code != 201:
                # Compensate: release all reservations made so far
                for rid in reservation_ids:
                    service_request(
                        "POST",
                        "/inventory/release",
                        json={"reservation_id": rid},
                    )
                po["status"] = old_status
                raise HTTPException(
                    status_code=resp.status_code,
                    detail=(
                        f"Inventory reserve failed for "
                        f"{item['product_id']}: {resp.text}"
                    ),
                )
            reservation_ids.append(resp.json()["id"])

        po["reservation_ids"] = reservation_ids

    return po
