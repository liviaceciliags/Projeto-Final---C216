from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.notifications import router as notifications_router
from app.api.routes.orders import router as orders_router
from app.api.routes.photos import router as photos_router
from app.api.routes.products import router as products_router
from app.api.routes.reviews import router as reviews_router
from app.core.config import get_settings
from app.core.errors import DomainError
from app.core.security import AuthLimiter
from app.database import get_db


def create_app() -> FastAPI:
    application = FastAPI(title="Feira da Terra", version="0.1.0")
    limiter = AuthLimiter()

    @application.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        # Do not echo submitted passwords or other personal data in validation errors.
        return JSONResponse(status_code=422, content={"detail": "Confira os campos preenchidos."})

    @application.exception_handler(DomainError)
    async def domain_error(request: Request, exc: DomainError) -> JSONResponse:
        return JSONResponse(status_code=exc.status, content={"detail": exc.message})

    @application.middleware("http")
    async def protect_mutations(request: Request, call_next):
        if request.method in {"POST", "PATCH", "PUT", "DELETE"}:
            origin = request.headers.get("origin")
            if (origin and origin not in get_settings().allowed_origins) or (
                request.headers.get("X-Requested-With") != "FeiraDaTerra"
            ):
                return JSONResponse(status_code=403, content={"detail": "Origem não autorizada."})
            if request.url.path in {"/api/auth/login", "/api/auth/register"}:
                host = request.client.host if request.client else "unknown"
                if not limiter.allow(host):
                    return JSONResponse(
                        status_code=429,
                        content={"detail": "Aguarde um minuto e tente novamente."},
                        headers={"Retry-After": "60"},
                    )
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Cache-Control"] = "no-store"
        return response

    application.include_router(auth_router)
    application.include_router(admin_router)
    application.include_router(products_router)
    application.include_router(orders_router)
    application.include_router(notifications_router)
    application.include_router(photos_router)
    application.include_router(reviews_router)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-Requested-With"],
    )

    @application.get("/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/health/ready", tags=["health"])
    def readiness(db: Session = Depends(get_db)):
        try:
            db.execute(text("SELECT 1"))
        except SQLAlchemyError:
            return JSONResponse(status_code=503, content={"status": "unavailable"})
        return {"status": "ready"}

    return application


app = create_app()
