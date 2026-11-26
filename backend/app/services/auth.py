from datetime import timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import DomainError
from app.core.security import DUMMY_HASH, hash_token, new_token, password_hasher
from app.models.user import LoginSession, ProducerPaymentMethod, User, utcnow
from app.repositories.users import UserRepository
from app.schemas.user import LoginInput, ProfileUpdate, RegisterInput


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = UserRepository(db)

    def register(self, data: RegisterInput) -> User:
        values = data.model_dump(exclude={"password"})
        values["email"] = str(data.email).lower()
        user = User(**values, password_hash=password_hasher.hash(data.password))
        self.repository.add(user)
        try:
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            raise DomainError(409, "Este e-mail já está cadastrado.") from exc
        self.db.refresh(user)
        return user

    def login(self, data: LoginInput) -> tuple[User, str]:
        user = self.repository.by_email(str(data.email).lower())
        valid = password_hasher.verify(data.password, user.password_hash if user else DUMMY_HASH)
        if not user or not valid or not user.is_active:
            raise DomainError(401, "E-mail ou senha inválidos.")
        token = new_token()
        self.repository.remove_expired_sessions()
        self.repository.add(
            LoginSession(
                user_id=user.id,
                token_hash=hash_token(token),
                expires_at=utcnow() + timedelta(hours=get_settings().session_hours),
            )
        )
        self.db.commit()
        return user, token

    def update_profile(self, user: User, data: ProfileUpdate) -> User:
        if data.payment_methods is not None:
            if user.role != "producer":
                raise DomainError(403, "Somente produtores podem definir formas de pagamento.")
            selected = set(data.payment_methods)
            existing = {option.method: option for option in user.payment_options}
            user.payment_options = [
                existing.get(method) or ProducerPaymentMethod(method=method)
                for method in sorted(selected)
            ]
        for key, value in data.model_dump(exclude={"payment_methods"}).items():
            setattr(user, key, value)
        self.db.commit()
        self.db.refresh(user)
        return user
