from sqlalchemy import create_engine, pool

from alembic import context
from app.core.config import get_settings
from app.database import Base
from app.models.notification import Notification  # noqa: F401
from app.models.order import Order  # noqa: F401
from app.models.product import Product  # noqa: F401
from app.models.user import LoginSession, User  # noqa: F401

if context.is_offline_mode():
    context.configure(
        url=get_settings().database_url, target_metadata=Base.metadata, literal_binds=True
    )
    with context.begin_transaction():
        context.run_migrations()
elif context.config.attributes.get("connection") is not None:
    context.configure(
        connection=context.config.attributes["connection"],
        target_metadata=Base.metadata,
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = create_engine(get_settings().database_url, poolclass=pool.NullPool)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata, compare_type=True)
        with context.begin_transaction():
            context.run_migrations()
