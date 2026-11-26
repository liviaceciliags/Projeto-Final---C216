from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.models.review import Review
from app.models.user import User
from app.repositories.orders import OrderRepository
from app.repositories.reviews import ReviewRepository
from app.schemas.review import PublicReviewRead, ReviewInput
from app.services.products import ProductService


class ReviewService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = ReviewRepository(db)

    def create(self, order_id: int, user: User, data: ReviewInput) -> Review:
        order = OrderRepository(self.db).get(order_id)
        if not order:
            raise DomainError(404, "Pedido não encontrado.")
        if user.role != "customer" or order.customer_id != user.id:
            raise DomainError(403, "Você só pode avaliar suas próprias compras.")
        if order.status != "completed":
            raise DomainError(409, "A avaliação fica disponível após a conclusão do pedido.")
        if order.review:
            raise DomainError(409, "Você já avaliou esta compra.")
        review = Review(order_id=order.id, **data.model_dump())
        self.db.add(review)
        try:
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            raise DomainError(409, "Você já avaliou esta compra.") from exc
        self.db.refresh(review)
        return review

    def public(self, product_id: int, offset: int, limit: int) -> list[PublicReviewRead]:
        ProductService(self.db).get_public(product_id)
        return [
            PublicReviewRead(
                id=review.order_id,
                rating=review.rating,
                comment=review.comment,
                created_at=review.created_at,
                reviewer_name=user.name.split()[0] if user.is_active else "Cliente da feira",
                reviewer_photo_url=user.photo_url if user.is_active else None,
            )
            for review, user in self.repository.for_product(product_id, offset, limit)
        ]
