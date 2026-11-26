from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.schemas.review import ReviewRead


class OrderInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=10000, strict=True)
    fulfillment: Literal["pickup", "delivery"]
    address: str = Field(default="", max_length=250)
    request_key: UUID


class OrderAction(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: Literal["confirm", "ready", "complete", "cancel", "claim"]


class OrderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    product_name: str
    customer_id: int
    producer_id: int
    courier_id: int | None
    quantity: int
    unit: str
    unit_price: Decimal
    fulfillment: str
    address: str
    pickup_address: str
    city: str
    state: str
    status: str
    created_at: datetime
    review: ReviewRead | None = None

    @computed_field
    @property
    def total(self) -> Decimal:
        return self.unit_price * self.quantity


class DeliveryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_name: str
    quantity: int
    unit: str
    city: str
    state: str
