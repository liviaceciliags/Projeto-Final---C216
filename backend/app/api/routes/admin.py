from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.database import get_db
from app.schemas.product import ProductRead
from app.schemas.user import UserRead
from app.services.admin import AdminService
from app.services.products import ProductService

router = APIRouter(
    prefix="/api/admin", tags=["administracao"], dependencies=[Depends(require_role("admin"))]
)


class ActiveInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_active: bool


@router.get("/users", response_model=list[UserRead])
def list_users(db: Session = Depends(get_db), offset: int = Query(0, ge=0)):
    return AdminService(db).repository.users(offset)


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user(user_id: int, data: ActiveInput, db: Session = Depends(get_db)):
    return AdminService(db).set_user_active(user_id, data.is_active)


@router.get("/products", response_model=list[ProductRead])
def list_products(db: Session = Depends(get_db), offset: int = Query(0, ge=0)):
    return [
        ProductService(db).read(product) for product in AdminService(db).repository.products(offset)
    ]


@router.patch("/products/{product_id}", response_model=ProductRead)
def update_product(product_id: int, data: ActiveInput, db: Session = Depends(get_db)):
    return ProductService(db).read(AdminService(db).set_product_active(product_id, data.is_active))
