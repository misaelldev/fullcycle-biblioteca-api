import logging
import time
import uuid

import structlog
from fastapi import Depends, FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest

from src.config import settings
from src.database import Base, engine
from src.routers import auth, books, loans, members, seed
from src.security import ensure_default_admin, get_current_admin


def configure_logging() -> None:
    log_level = getattr(logging, settings.log_level.upper(), logging.INFO)
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(log_level),
        logger_factory=structlog.PrintLoggerFactory(),
        cache_logger_on_first_use=True,
    )


configure_logging()
logger = structlog.get_logger()

HTTP_REQUESTS_TOTAL = Counter(
    "http_requests_total",
    "Total de requisições HTTP",
    ["method", "route", "status"],
)
HTTP_REQUEST_DURATION_SECONDS = Histogram(
    "http_request_duration_seconds",
    "Duração das requisições HTTP em segundos",
    ["method", "route"],
)

Base.metadata.create_all(bind=engine)
ensure_default_admin()

app = FastAPI(title=settings.app_name, version=settings.app_version)


@app.middleware("http")
async def observability_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    start = time.perf_counter()
    status_code = 500

    try:
        response = await call_next(request)
        status_code = response.status_code
        response.headers["X-Request-ID"] = request_id
        return response
    except Exception:
        logger.exception(
            "request_failed",
            request_id=request_id,
            method=request.method,
            path=request.url.path,
        )
        raise
    finally:
        duration = time.perf_counter() - start
        route = request.scope.get("route")
        route_label = route.path if route else "unmatched"

        if request.url.path != "/metrics":
            HTTP_REQUESTS_TOTAL.labels(
                method=request.method,
                route=route_label,
                status=str(status_code),
            ).inc()
            HTTP_REQUEST_DURATION_SECONDS.labels(
                method=request.method,
                route=route_label,
            ).observe(duration)

            if status_code < 500:
                logger.info(
                    "http_request",
                    request_id=request_id,
                    method=request.method,
                    path=request.url.path,
                    route=route_label,
                    status=status_code,
                    duration_ms=round(duration * 1000, 2),
                )


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)

app.include_router(auth.router)
app.include_router(books.router)
app.include_router(members.router, dependencies=[Depends(get_current_admin)])
app.include_router(loans.router, dependencies=[Depends(get_current_admin)])
app.include_router(seed.router, dependencies=[Depends(get_current_admin)])


@app.get("/")
def root():
    return {"message": "Biblioteca API está rodando"}


@app.get("/metrics", tags=["observability"])
def metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
