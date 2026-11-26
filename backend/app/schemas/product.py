from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core import dates
from app.schemas.user import STATES, PaymentMethod

Category = Literal["vegetables", "fruits", "greens", "dairy", "pantry"]


class ProductFields(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(min_length=10, max_length=1000)
    category: Category
    unit: Literal["kg", "unidade", "maço", "litro", "dúzia", "pote"]
    price: Decimal = Field(gt=0, le=99999999, max_digits=10, decimal_places=2)
    stock: int = Field(ge=0, le=1000000, strict=True)
    city: str = Field(min_length=2, max_length=100)
    state: str
    pickup_address: str = Field(min_length=5, max_length=250)
    delivery_available: bool

    @field_validator("state")
    @classmethod
    def valid_state(cls, value: str) -> str:
        if value.upper() not in STATES:
            raise ValueError("UF invalida")
        return value.upper()


class ProductInput(ProductFields):
    harvested_on: date
    expires_on: date

    @model_validator(mode="after")
    def valid_dates(self):
        if self.expires_on < self.harvested_on:
            raise ValueError("A validade não pode ser anterior à colheita/coleta.")
        if self.harvested_on > dates.market_today():
            raise ValueError("A colheita/coleta não pode estar no futuro.")
        return self


class ProductRead(ProductFields):
    model_config = ConfigDict(from_attributes=True)
    id: int
    producer_id: int
    producer_name: str = ""
    photo_url: str | None = None
    producer_photo_url: str | None = None
    payment_methods: list[PaymentMethod] = Field(default_factory=list)
    average_rating: float | None = None
    review_count: int = 0
    purchased_from_producer: bool = False
    is_active: bool
    harvested_on: date | None = None
    expires_on: date | None = None
    availability: str = "available"
