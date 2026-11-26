from uuid import uuid4

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.dates import market_today
from app.core.errors import DomainError
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.repositories.notifications import NotificationRepository

STATUS_LABELS = {
    "placed": "Pedido recebido",
    "confirmed": "Pedido confirmado",
    "ready": "Pedido pronto",
    "in_transit": "Pedido saiu para entrega",
    "completed": "Pedido concluído",
    "canceled": "Pedido cancelado",
}


class NotificationService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = NotificationRepository(db)

    def order_changed(self, order: Order) -> None:
        title = STATUS_LABELS[order.status]
        message = f"Pedido #{order.id} · {order.product_name}: {title.lower()}."
        recipients = {order.customer_id, order.producer_id, order.courier_id} - {None}
        for user_id in recipients:
            self.repository.add_once(
                user_id, f"order:{order.id}:{order.status}", title, message, "/orders"
            )
        if order.status == "ready" and order.fulfillment == "delivery":
            couriers = self.db.scalars(
                select(User.id).where(
                    User.role == "courier",
                    User.is_active.is_(True),
                    func.lower(User.city) == order.city.lower(),
                    User.state == order.state,
                )
            )
            for user_id in couriers:
                self.repository.add_once(
                    user_id,
                    f"delivery-ready:{order.id}",
                    "Nova entrega na sua região",
                    f"Pedido #{order.id} ficou disponível para retirada com o produtor.",
                    "/orders?tab=available",
                )

    def product_changed(self, product: Product, before: str) -> None:
        if before == product.availability:
            return
        labels = {
            "available": "disponível na feira",
            "sold_out": "sem estoque",
            "inactive": "retirado da feira",
            "expired": "vencido e fora da feira",
            "pending_dates": "aguardando as datas de colheita/coleta e validade",
        }
        # Only availability changes generate an event, not every field edit.
        event_key = f"product:{product.id}:{uuid4().hex}"
        recipients = {product.producer_id}
        orders = self.db.scalars(
            select(Order).where(
                Order.product_id == product.id, Order.status.not_in(["completed", "canceled"])
            )
        )
        for order in orders:
            recipients.update({order.customer_id, order.courier_id} - {None})
        for user_id in recipients:
            self.repository.add_once(
                user_id,
                event_key,
                "Disponibilidade do produto alterada",
                f"{product.name}: {labels[product.availability]}.",
                f"/products/{product.id}/edit"
                if user_id == product.producer_id and product.is_active
                else "/orders",
            )

    def sync_product_alerts(self, user: User) -> None:
        unavailable = or_(
            Product.expires_on < market_today(),
            Product.expires_on.is_(None),
            Product.harvested_on.is_(None),
        )
        statement = select(Product).where(Product.is_active.is_(True), unavailable)
        if user.role == "producer":
            statement = statement.where(Product.producer_id == user.id)
        elif user.role in {"customer", "courier"}:
            owner = Order.customer_id if user.role == "customer" else Order.courier_id
            statement = statement.where(Product.expires_on < market_today()).where(
                Product.id.in_(
                    select(Order.product_id).where(
                        owner == user.id, Order.status.not_in(["completed", "canceled"])
                    )
                )
            )
        else:
            return
        for product in self.db.scalars(statement):
            expired = product.expires_on is not None and product.expires_on < market_today()
            key = f"expired:{product.expires_on}" if expired else "pending-dates"
            title = "Produto vencido" if expired else "Preencha as datas do produto"
            message = (
                f"{product.name} venceu em {product.expires_on:%d/%m/%Y} e saiu da feira."
                if expired
                else f"{product.name} está fora da feira até receber "
                "as datas de colheita/coleta e validade."
            )
            if user.role != "producer":
                message += " Seu pedido continua disponível para acompanhamento."
            self.repository.add_once(
                user.id,
                f"product:{product.id}:{key}",
                title,
                message,
                f"/products/{product.id}/edit" if user.role == "producer" else "/orders",
            )
        self.db.commit()

    def list(self, user: User, offset: int, limit: int):
        self.sync_product_alerts(user)
        return {
            "items": self.repository.list(user.id, offset, limit),
            "unread_count": self.repository.unread_count(user.id),
        }

    def mark_read(self, user: User, notification_id: int | None = None):
        if not self.repository.mark_read(user.id, notification_id) and notification_id is not None:
            raise DomainError(404, "Notificação não encontrada.")
        self.db.commit()
