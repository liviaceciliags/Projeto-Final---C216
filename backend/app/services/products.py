from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.models.product import Product
from app.models.user import User
from app.repositories.orders import OrderRepository
from app.repositories.products import ProductRepository
from app.repositories.reviews import ReviewRepository
from app.schemas.product import ProductInput, ProductRead
from app.services.notifications import NotificationService


class ProductService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = ProductRepository(db)

    def read(
        self,
        product: Product,
        producer_name: str | None = None,
        summary: tuple[float | None, int] | None = None,
        purchased_before: bool = False,
    ) -> ProductRead:
        result = ProductRead.model_validate(product)
        result.purchased_from_producer = purchased_before
        producer = self.db.get(User, product.producer_id)
        result.producer_name = producer_name or producer.name
        result.producer_photo_url = producer.photo_url
        result.payment_methods = producer.payment_methods
        result.average_rating, result.review_count = (
            summary
            if summary is not None
            else ReviewRepository(self.db).summaries([product.id]).get(product.id, (None, 0))
        )
        return result

    def get_public(self, product_id: int, viewer: User | None = None) -> ProductRead:
        product = self.repository.get(product_id)
        if not product or product.availability not in {"available", "sold_out"}:
            raise DomainError(404, "Produto não encontrado.")
        if not self.db.get(User, product.producer_id).is_active:
            raise DomainError(404, "Produto não encontrado.")
        purchased_before = bool(
            viewer
            and viewer.role == "customer"
            and OrderRepository(self.db).purchased_producers(viewer.id, [product.producer_id])
        )
        return self.read(product, purchased_before=purchased_before)

    def owned(self, product_id: int, user: User) -> Product:
        product = self.repository.get(product_id, lock=True)
        if not product or not product.is_active:
            raise DomainError(404, "Produto não encontrado.")
        if product.producer_id != user.id:
            raise DomainError(403, "Você só pode alterar seus próprios produtos.")
        return product

    def create(self, data: ProductInput, user: User) -> ProductRead:
        product = Product(**data.model_dump(), producer_id=user.id)
        self.db.add(product)
        self.db.commit()
        self.db.refresh(product)
        return self.read(product)

    def update(self, product_id: int, data: ProductInput, user: User) -> ProductRead:
        product = self.owned(product_id, user)
        before = product.availability
        for key, value in data.model_dump().items():
            setattr(product, key, value)
        NotificationService(self.db).product_changed(product, before)
        self.db.commit()
        return self.read(product)

    def delete(self, product_id: int, user: User) -> None:
        product = self.owned(product_id, user)
        before = product.availability
        product.is_active = False
        NotificationService(self.db).product_changed(product, before)
        self.db.commit()
