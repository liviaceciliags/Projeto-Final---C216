from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

STATES = set(
    "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split()
)


class ProfileInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=2)
    bio: str = Field(default="", max_length=500)

    @field_validator("state")
    @classmethod
    def valid_state(cls, value: str) -> str:
        value = value.upper()
        if value not in STATES:
            raise ValueError("UF invalida")
        return value


class RegisterInput(ProfileInput):
    model_config = ConfigDict(str_strip_whitespace=False, extra="forbid")

    @field_validator("name", "city", "state", "bio", "email", mode="before")
    @classmethod
    def trim_public_fields(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=12, max_length=128)
    role: Literal["customer", "producer", "courier"]


PaymentMethod = Literal["card", "pix", "cash"]


class ProfileUpdate(ProfileInput):
    payment_methods: list[PaymentMethod] | None = Field(default=None, max_length=3)


class LoginInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=1, max_length=128)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: str
    city: str
    state: str
    bio: str
    is_active: bool
    photo_url: str | None = None
    payment_methods: list[PaymentMethod] = Field(default_factory=list)
