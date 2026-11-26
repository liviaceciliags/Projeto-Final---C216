from datetime import UTC, datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('customer','producer','courier','admin')", name="user_role"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20))
    city: Mapped[str] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(2))
    bio: Mapped[str] = mapped_column(String(500), default="")
    is_active: Mapped[bool] = mapped_column(default=True)
    photo_data: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    photo_version: Mapped[str | None] = mapped_column(String(32))
    payment_options: Mapped[list["ProducerPaymentMethod"]] = relationship(
        cascade="all, delete-orphan", lazy="selectin"
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    @property
    def photo_url(self) -> str | None:
        return (
            f"/api/profiles/{self.id}/photo?v={self.photo_version}" if self.photo_version else None
        )

    @property
    def payment_methods(self) -> list[str]:
        return sorted(option.method for option in self.payment_options)


class ProducerPaymentMethod(Base):
    __tablename__ = "producer_payment_methods"
    __table_args__ = (
        CheckConstraint("method IN ('card','pix','cash')", name="producer_payment_method"),
    )

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    method: Mapped[str] = mapped_column(String(10), primary_key=True)


class LoginSession(Base):
    __tablename__ = "sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
