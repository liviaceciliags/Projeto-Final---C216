from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependencies import current_user, require_role
from app.database import get_db
from app.models.user import User
from app.schemas.order import DeliveryRead, OrderAction, OrderInput, OrderRead
from app.services.orders import OrderService

router = APIRouter(prefix="/api/orders", tags=["pedidos"])


@router.get("", response_model=list[OrderRead])
def list_orders(
    user: User = Depends(current_user), db: Session = Depends(get_db), offset: int = Query(0, ge=0)
):
    return OrderService(db).repository.for_user(user, offset)


@router.get("/available", response_model=list[DeliveryRead])
def available_deliveries(
    user: User = Depends(require_role("courier")),
    db: Session = Depends(get_db),
    offset: int = Query(0, ge=0),
):
    return OrderService(db).repository.available(user, offset)


@router.post("", response_model=OrderRead, status_code=201)
def create_order(
    data: OrderInput, user: User = Depends(require_role("customer")), db: Session = Depends(get_db)
):
    return OrderService(db).create(data, user)


@router.patch("/{order_id}", response_model=OrderRead)
def update_order(
    order_id: int,
    data: OrderAction,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    return OrderService(db).transition(order_id, data.action, user)
