from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.user import utcnow


class NotificationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add_once(self, user_id: int, event_key: str, title: str, message: str, href: str):
        # The unique event key makes polling and concurrent requests safe on both databases.
        insert = pg_insert if self.db.get_bind().dialect.name == "postgresql" else sqlite_insert
        self.db.execute(
            insert(Notification)
            .values(
                user_id=user_id,
                event_key=event_key,
                title=title,
                message=message,
                href=href,
                is_read=False,
                created_at=utcnow(),
            )
            .on_conflict_do_nothing(index_elements=["user_id", "event_key"])
        )

    def list(self, user_id: int, offset: int, limit: int):
        return self.db.scalars(
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()

    def unread_count(self, user_id: int) -> int:
        return self.db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.user_id == user_id, Notification.is_read.is_(False))
        )

    def mark_read(self, user_id: int, notification_id: int | None = None) -> int:
        statement = update(Notification).where(Notification.user_id == user_id)
        if notification_id is not None:
            statement = statement.where(Notification.id == notification_id)
        return self.db.execute(statement.values(is_read=True)).rowcount
