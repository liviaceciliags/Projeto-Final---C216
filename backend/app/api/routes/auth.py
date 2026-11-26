from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.api.dependencies import current_user
from app.core.config import get_settings
from app.core.security import COOKIE_NAME, hash_token
from app.database import get_db
from app.models.user import User
from app.repositories.users import UserRepository
from app.schemas.user import LoginInput, ProfileUpdate, RegisterInput, UserRead
from app.services.auth import AuthService

router = APIRouter(prefix="/api/auth", tags=["contas"])


@router.post("/register", response_model=UserRead, status_code=201)
def register(data: RegisterInput, db: Session = Depends(get_db)) -> User:
    return AuthService(db).register(data)


@router.post("/login", response_model=UserRead)
def login(data: LoginInput, request: Request, response: Response, db: Session = Depends(get_db)):
    user, token = AuthService(db).login(data)
    old_token = request.cookies.get(COOKIE_NAME)
    if old_token:
        UserRepository(db).revoke(hash_token(old_token))
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        samesite="strict",
        secure=get_settings().cookie_secure,
        max_age=get_settings().session_hours * 3600,
        path="/",
    )
    return user


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)) -> None:
    token = request.cookies.get(COOKIE_NAME)
    if token:
        UserRepository(db).revoke(hash_token(token))
    response.delete_cookie(COOKIE_NAME, path="/")


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(current_user)) -> User:
    return user


@router.patch("/me", response_model=UserRead)
def update_profile(
    data: ProfileUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> User:
    return AuthService(db).update_profile(user, data)
