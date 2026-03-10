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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "payment-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Payment Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
payments: dict[str, dict] = {}

PAYMENT_METHODS = {"credit_card", "debit_card", "paypal", "bank_transfer"}
PAYMENT_STATUSES = {"pending", "completed", "failed", "refunded"}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class ProcessPaymentRequest(BaseModel):
    order_id: str
    customer_id: str
    amount: float
    currency: str = "USD"
    payment_method: str


class RefundRequest(BaseModel):
    reason: str
    amount: Optional[float] = None  # partial refund if specified


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/payments")
def list_payments(
    customer_id: Optional[str] = None,
    order_id: Optional[str] = None,
):
    result = list(payments.values())
    if customer_id:
        result = [p for p in result if p["customer_id"] == customer_id]
    if order_id:
        result = [p for p in result if p["order_id"] == order_id]
    return {"payments": result, "total": len(result)}


@app.get("/payments/{payment_id}")
def get_payment(payment_id: str):
    if payment_id not in payments:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payments[payment_id]


@app.post("/payments", status_code=201)
def process_payment(req: ProcessPaymentRequest):
    if req.payment_method not in PAYMENT_METHODS:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid payment method '{req.payment_method}'."
                f" Valid methods: {PAYMENT_METHODS}"
            ),
        )
    if req.amount <= 0:
        raise HTTPException(
            status_code=400, detail="Amount must be greater than 0"
        )

    payment_id = str(uuid.uuid4())
    now = utcnow()
    payment = {
        "id": payment_id,
        "order_id": req.order_id,
        "customer_id": req.customer_id,
        "amount": round(req.amount, 2),
        "currency": req.currency.upper(),
        "payment_method": req.payment_method,
        # Simulated: always succeeds; in production, call a payment gateway
        "status": "completed",
        "gateway_reference": f"GW-{uuid.uuid4().hex[:12].upper()}",
        "created_at": now,
        "updated_at": now,
    }
    payments[payment_id] = payment
    return payment


@app.post("/payments/{payment_id}/refund")
def refund_payment(payment_id: str, req: RefundRequest):
    if payment_id not in payments:
        raise HTTPException(status_code=404, detail="Payment not found")

    payment = payments[payment_id]
    if payment["status"] != "completed":
        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot refund a payment with status '{payment['status']}'"
            ),
        )

    refund_amount = req.amount if req.amount else payment["amount"]
    if refund_amount > payment["amount"]:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Refund amount {refund_amount} exceeds"
                f" original payment {payment['amount']}"
            ),
        )

    payments[payment_id]["status"] = "refunded"
    payments[payment_id]["refund_amount"] = round(refund_amount, 2)
    payments[payment_id]["refund_reason"] = req.reason
    payments[payment_id]["updated_at"] = utcnow()
    return payments[payment_id]
