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
_provider = TracerProvider(sampler=_build_sampler(), resource=Resource.create({"service.name": os.getenv("OTEL_SERVICE_NAME", "review-service")}))
_provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{_otlp_endpoint}/v1/traces")))
trace.set_tracer_provider(_provider)

app = FastAPI(title="Review Service", version="1.0.0")
FastAPIInstrumentor.instrument_app(app)

# In-memory store (use a real DB in production)
reviews: dict[str, dict] = {}


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class CreateReviewRequest(BaseModel):
    product_id: str
    user_id: str
    rating: int  # 1–5
    title: Optional[str] = None
    body: Optional[str] = None


class UpdateReviewRequest(BaseModel):
    rating: Optional[int] = None
    title: Optional[str] = None
    body: Optional[str] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/reviews")
def list_reviews(
    product_id: Optional[str] = None,
    user_id: Optional[str] = None,
):
    result = list(reviews.values())
    if product_id:
        result = [r for r in result if r["product_id"] == product_id]
    if user_id:
        result = [r for r in result if r["user_id"] == user_id]
    return {"reviews": result, "total": len(result)}


@app.get("/reviews/summary/{product_id}")
def product_summary(product_id: str):
    product_reviews = [
        r for r in reviews.values() if r["product_id"] == product_id
    ]
    if not product_reviews:
        return {"product_id": product_id, "total": 0, "average_rating": None}

    avg = sum(r["rating"] for r in product_reviews) / len(product_reviews)
    distribution = {str(i): 0 for i in range(1, 6)}
    for r in product_reviews:
        distribution[str(r["rating"])] += 1

    return {
        "product_id": product_id,
        "total": len(product_reviews),
        "average_rating": round(avg, 2),
        "rating_distribution": distribution,
    }


@app.get("/reviews/{review_id}")
def get_review(review_id: str):
    if review_id not in reviews:
        raise HTTPException(status_code=404, detail="Review not found")
    return reviews[review_id]


@app.post("/reviews", status_code=201)
def create_review(req: CreateReviewRequest):
    if req.rating < 1 or req.rating > 5:
        raise HTTPException(
            status_code=400, detail="Rating must be between 1 and 5"
        )
    # One review per user per product
    if any(
        r["product_id"] == req.product_id and r["user_id"] == req.user_id
        for r in reviews.values()
    ):
        raise HTTPException(
            status_code=409,
            detail="User has already reviewed this product",
        )

    review_id = str(uuid.uuid4())
    now = utcnow()
    review = {
        "id": review_id,
        "product_id": req.product_id,
        "user_id": req.user_id,
        "rating": req.rating,
        "title": req.title,
        "body": req.body,
        "created_at": now,
        "updated_at": now,
    }
    reviews[review_id] = review
    return review


@app.patch("/reviews/{review_id}")
def update_review(review_id: str, req: UpdateReviewRequest):
    if review_id not in reviews:
        raise HTTPException(status_code=404, detail="Review not found")
    if req.rating is not None and (req.rating < 1 or req.rating > 5):
        raise HTTPException(
            status_code=400, detail="Rating must be between 1 and 5"
        )

    for field, value in req.model_dump(exclude_none=True).items():
        reviews[review_id][field] = value
    reviews[review_id]["updated_at"] = utcnow()
    return reviews[review_id]


@app.delete("/reviews/{review_id}", status_code=204)
def delete_review(review_id: str):
    if review_id not in reviews:
        raise HTTPException(status_code=404, detail="Review not found")
    del reviews[review_id]
