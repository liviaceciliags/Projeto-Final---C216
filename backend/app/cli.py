"""Administrative bootstrap; requires direct access to the application database."""

import argparse
from getpass import getpass

from app.database import SessionLocal
from app.models.user import User
from app.schemas.user import RegisterInput
from app.services.auth import AuthService


def main() -> None:
    parser = argparse.ArgumentParser(description="Cria uma conta administrativa local")
    parser.add_argument("command", choices=["create-admin"])
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--city", required=True)
    parser.add_argument("--state", required=True)
    args = parser.parse_args()
    password = getpass("Senha (mínimo 12 caracteres): ")
    if password != getpass("Confirme a senha: "):
        raise SystemExit("As senhas não coincidem.")
    data = RegisterInput(
        email=args.email,
        name=args.name,
        city=args.city,
        state=args.state,
        password=password,
        role="customer",
    )
    with SessionLocal() as db:
        service = AuthService(db)
        if service.repository.by_email(str(data.email).lower()):
            raise SystemExit("E-mail já cadastrado. Nenhuma conta existente foi alterada.")
        from app.core.security import password_hasher

        values = data.model_dump(exclude={"password", "role"})
        values["email"] = str(data.email).lower()
        db.add(User(**values, role="admin", password_hash=password_hasher.hash(password)))
        db.commit()
    print("Administrador criado.")


if __name__ == "__main__":
    main()
