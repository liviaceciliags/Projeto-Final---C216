from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.dependencies import current_user
from app.database import get_db
from app.models.user import User
from app.schemas.notification import NotificationPage
from app.services.notifications import NotificationService

router = APIRouter(prefix="/api/notifications", tags=["notificações"])


@router.get("", response_model=NotificationPage)
def list_notifications(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    return NotificationService(db).list(user, offset, limit)


@router.post("/read-all", status_code=204)
def read_all(user: User = Depends(current_user), db: Session = Depends(get_db)):
    NotificationService(db).mark_read(user)


@router.patch("/{notification_id}/read", status_code=204)
def read_notification(
    notification_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)
):
    NotificationService(db).mark_read(user, notification_id)
