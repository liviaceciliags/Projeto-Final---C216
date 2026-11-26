from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.user import LoginSession, User


class AdminRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def users(self, offset: int) -> list[User]:
        return list(self.db.scalars(select(User).order_by(User.id).offset(offset).limit(100)))

    def products(self, offset: int) -> list[Product]:
        return list(
            self.db.scalars(select(Product).order_by(Product.id.desc()).offset(offset).limit(100))
        )

    def revoke_user_sessions(self, user_id: int) -> None:
        self.db.execute(delete(LoginSession).where(LoginSession.user_id == user_id))
