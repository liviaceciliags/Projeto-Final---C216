from sqlalchemy.orm import Session

from app.core.errors import DomainError
from app.models.product import Product
from app.models.user import User
from app.repositories.admin import AdminRepository


class AdminService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = AdminRepository(db)

    def set_user_active(self, user_id: int, active: bool) -> User:
        user = self.db.get(User, user_id)
        if not user:
            raise DomainError(404, "Conta não encontrada.")
        if user.role == "admin":
            raise DomainError(409, "Contas administrativas não podem ser suspensas por esta tela.")
        user.is_active = active
        if not active:
            self.repository.revoke_user_sessions(user.id)
        self.db.commit()
        return user

    def set_product_active(self, product_id: int, active: bool) -> Product:
        product = self.db.get(Product, product_id)
        if not product:
            raise DomainError(404, "Produto não encontrado.")
        product.is_active = active
        self.db.commit()
        return product
