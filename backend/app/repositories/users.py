from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.user import LoginSession, User, utcnow


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email))

    def by_token(self, token_hash: str) -> User | None:
        return self.db.scalar(
            select(User)
            .join(LoginSession)
            .where(
                LoginSession.token_hash == token_hash,
                LoginSession.expires_at > utcnow(),
                User.is_active.is_(True),
            )
        )

    def revoke(self, token_hash: str) -> None:
        self.db.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash))
        self.db.commit()

    def add(self, entity: User | LoginSession) -> None:
        self.db.add(entity)

    def remove_expired_sessions(self) -> None:
        self.db.execute(delete(LoginSession).where(LoginSession.expires_at <= utcnow()))
