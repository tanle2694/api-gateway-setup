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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "product-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Product Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
products: dict[str, dict] = {
    "prod-001": {
        "id": "prod-001",
        "name": "Widget A",
        "description": "A high-quality widget",
        "price": 29.99,
        "category": "widgets",
        "sku": "WGT-A-001",
        "active": True,
        "created_at": "2024-01-01T00:00:00+00:00",
        "updated_at": "2024-01-01T00:00:00+00:00",
    },
    "prod-002": {
        "id": "prod-002",
        "name": "Widget B",
        "description": "A premium widget",
        "price": 49.99,
        "category": "widgets",
        "sku": "WGT-B-002",
        "active": True,
        "created_at": "2024-01-01T00:00:00+00:00",
        "updated_at": "2024-01-01T00:00:00+00:00",
    },
}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class CreateProductRequest(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    category: Optional[str] = None
    sku: str


class UpdateProductRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    active: Optional[bool] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/products")
def list_products(
    category: Optional[str] = None,
    active_only: bool = True,
):
    result = list(products.values())
    if active_only:
        result = [p for p in result if p["active"]]
    if category:
        result = [p for p in result if p.get("category") == category]
    return {"products": result, "total": len(result)}


@app.get("/products/{product_id}")
def get_product(product_id: str):
    if product_id not in products:
        raise HTTPException(status_code=404, detail="Product not found")
    return products[product_id]


@app.post("/products", status_code=201)
def create_product(req: CreateProductRequest):
    if any(p["sku"] == req.sku for p in products.values()):
        raise HTTPException(
            status_code=409, detail=f"SKU '{req.sku}' already exists"
        )

    product_id = str(uuid.uuid4())
    now = utcnow()
    product = {
        "id": product_id,
        "name": req.name,
        "description": req.description,
        "price": round(req.price, 2),
        "category": req.category,
        "sku": req.sku,
        "active": True,
        "created_at": now,
        "updated_at": now,
    }
    products[product_id] = product
    return product


@app.patch("/products/{product_id}")
def update_product(product_id: str, req: UpdateProductRequest):
    if product_id not in products:
        raise HTTPException(status_code=404, detail="Product not found")

    for field, value in req.model_dump(exclude_none=True).items():
        products[product_id][field] = (
            round(value, 2) if field == "price" else value
        )
    products[product_id]["updated_at"] = utcnow()
    return products[product_id]


@app.delete("/products/{product_id}", status_code=204)
def deactivate_product(product_id: str):
    if product_id not in products:
        raise HTTPException(status_code=404, detail="Product not found")
    # Soft delete — keep the record, just mark inactive
    products[product_id]["active"] = False
    products[product_id]["updated_at"] = utcnow()
