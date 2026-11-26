from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.repositories.orders import OrderRepository
from app.repositories.products import ProductRepository
from app.schemas.order import OrderInput
from app.services.notifications import NotificationService


class OrderService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = OrderRepository(db)

    def repeated(self, order: Order, data: OrderInput) -> Order:
        if (order.product_id, order.quantity, order.fulfillment, order.address) != (
            data.product_id,
            data.quantity,
            data.fulfillment,
            data.address if data.fulfillment == "delivery" else "",
        ):
            raise DomainError(409, "Identificador de compra já utilizado com outros dados.")
        return order

    def create(self, data: OrderInput, customer: User) -> Order:
        previous = self.repository.by_request(customer.id, str(data.request_key))
        if previous:
            return self.repeated(previous, data)
        product = ProductRepository(self.db).get(data.product_id, lock=True)
        # A concurrent request may have completed while this one waited for the product lock.
        previous = self.repository.by_request(customer.id, str(data.request_key))
        if previous:
            return self.repeated(previous, data)
        if not product or not product.is_active:
            raise DomainError(404, "Produto não encontrado.")
        if product.availability in {"expired", "pending_dates"}:
            raise DomainError(
                409, "Este produto venceu ou está com as datas pendentes. Escolha outro anúncio."
            )
        if not self.db.get(User, product.producer_id).is_active:
            raise DomainError(409, "Este produtor não está disponível.")
        if data.fulfillment == "delivery":
            if not product.delivery_available:
                raise DomainError(409, "Este produto está disponível apenas para retirada.")
            if (customer.city.casefold(), customer.state) != (
                product.city.casefold(),
                product.state,
            ):
                raise DomainError(409, "A entrega atende somente a cidade e UF do produto.")
            if len(data.address) < 5:
                raise DomainError(422, "Informe o endereço completo para entrega.")
        reserved = self.db.execute(
            update(Product)
            .where(
                Product.id == product.id,
                Product.stock >= data.quantity,
            )
            .values(stock=Product.stock - data.quantity)
        )
        if reserved.rowcount != 1:
            raise DomainError(409, "Estoque insuficiente para esta quantidade.")
        order = Order(
            customer_id=customer.id,
            producer_id=product.producer_id,
            product_id=product.id,
            request_key=str(data.request_key),
            product_name=product.name,
            quantity=data.quantity,
            unit=product.unit,
            unit_price=product.price,
            fulfillment=data.fulfillment,
            address=data.address if data.fulfillment == "delivery" else "",
            pickup_address=product.pickup_address,
            city=product.city,
            state=product.state,
        )
        self.db.add(order)
        try:
            self.db.flush()
            NotificationService(self.db).order_changed(order)
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            previous = self.repository.by_request(customer.id, str(data.request_key))
            if previous:
                return self.repeated(previous, data)
            raise
        self.db.refresh(order)
        return order

    def transition(self, order_id: int, action: str, user: User) -> Order:
        order = self.repository.get(order_id)
        if not order:
            raise DomainError(404, "Pedido não encontrado.")
        is_producer = user.role == "producer" and user.id == order.producer_id
        is_customer = user.role == "customer" and user.id == order.customer_id
        is_courier = user.role == "courier" and user.id == order.courier_id
        if action == "claim":
            if user.role != "courier" or (user.city.casefold(), user.state) != (
                order.city.casefold(),
                order.state,
            ):
                raise DomainError(403, "Entrega indisponível para seu perfil ou região.")
            if order.status != "ready" or order.fulfillment != "delivery" or order.courier_id:
                raise DomainError(409, "Esta entrega já foi assumida ou ainda não está pronta.")
            order.courier_id = user.id
            order.status = "in_transit"
        elif not (is_producer or is_customer or is_courier):
            raise DomainError(403, "Você não tem acesso a este pedido.")
        elif action == "cancel" and (is_customer or is_producer):
            if order.status not in {"placed", "confirmed"}:
                raise DomainError(409, "Este pedido não pode mais ser cancelado.")
            self.db.execute(
                update(Product)
                .where(Product.id == order.product_id)
                .values(stock=Product.stock + order.quantity)
            )
            order.status = "canceled"
        elif action == "confirm" and is_producer and order.status == "placed":
            order.status = "confirmed"
        elif action == "ready" and is_producer and order.status == "confirmed":
            order.status = "ready"
        elif action == "complete" and (
            (is_producer and order.fulfillment == "pickup" and order.status == "ready")
            or (is_courier and order.status == "in_transit")
        ):
            order.status = "completed"
        else:
            raise DomainError(409, "Ação incompatível com o estado atual do pedido.")
        NotificationService(self.db).order_changed(order)
        self.db.commit()
        self.db.refresh(order)
        return order
