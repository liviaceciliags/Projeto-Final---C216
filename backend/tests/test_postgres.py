"""Real PostgreSQL tests isolated in an owned, randomly named schema."""

import os
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4

import pytest
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session
from test_products import PRODUCT

from alembic import command
from app.core.errors import DomainError
from app.database import Base
from app.models.notification import Notification
from app.models.order import Order
from app.models.product import Product
from app.models.user import User
from app.schemas.order import OrderInput
from app.schemas.product import ProductInput
from app.schemas.user import RegisterInput
from app.services.auth import AuthService
from app.services.orders import OrderService
from app.services.products import ProductService

pytestmark = pytest.mark.skipif(
    not os.getenv("TEST_DATABASE_URL"), reason="TEST_DATABASE_URL ausente"
)


def migrate(engine, target, *, downgrade=False):
    config = Config("alembic.ini")
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        (command.downgrade if downgrade else command.upgrade)(config, target)


@pytest.fixture
def postgres_engine():
    url = os.environ["TEST_DATABASE_URL"]
    if not url.startswith("postgresql"):
        pytest.fail("TEST_DATABASE_URL deve apontar para PostgreSQL")
    schema = f"test_{uuid4().hex}"
    admin_engine = create_engine(url)
    with admin_engine.begin() as connection:
        connection.execute(text(f'CREATE SCHEMA "{schema}"'))
    engine = create_engine(url, connect_args={"options": f"-csearch_path={schema}"})
    try:
        migrate(engine, "head")
        yield engine
    finally:
        engine.dispose()
        # The identifier is generated above, never supplied by a caller or environment variable.
        with admin_engine.begin() as connection:
            connection.execute(text(f'DROP SCHEMA "{schema}" CASCADE'))
        admin_engine.dispose()


def test_migrations_match_models_and_can_be_reapplied(postgres_engine):
    with postgres_engine.connect() as connection:
        assert compare_metadata(MigrationContext.configure(connection), Base.metadata) == []
    migrate(postgres_engine, "base", downgrade=True)
    migrate(postgres_engine, "head")
    with postgres_engine.connect() as connection:
        assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "008"


def setup_purchase(engine):
    with Session(engine) as db:
        users = []
        for role, email in (
            ("producer", "producer@example.com"),
            ("customer", "one@example.com"),
            ("customer", "two@example.com"),
        ):
            users.append(
                AuthService(db).register(
                    RegisterInput(
                        name="Teste PostgreSQL",
                        email=email,
                        password="postgres-test-password",
                        role=role,
                        city="Santa Rita do Sapucaí",
                        state="MG",
                    )
                )
            )
        product = ProductService(db).create(ProductInput(**{**PRODUCT, "stock": 1}), users[0])
        return product.id, users[1].id, users[2].id


def test_incremental_migrations_preserve_existing_marketplace(postgres_engine):
    product_id, customer_id, _ = setup_purchase(postgres_engine)
    with Session(postgres_engine) as db:
        order = OrderService(db).create(
            OrderInput(
                product_id=product_id, quantity=1, fulfillment="pickup", request_key=uuid4()
            ),
            db.get(User, customer_id),
        )
        order_id = order.id
    # This isolated schema now contains the same baseline data as a pre-increment installation.
    migrate(postgres_engine, "003", downgrade=True)
    migrate(postgres_engine, "head")
    with Session(postgres_engine) as db:
        product = db.get(Product, product_id)
        assert product.name == PRODUCT["name"]
        assert product.stock == 0
        assert product.photo_url is None
        assert product.harvested_on is None
        assert product.expires_on is None
        assert product.availability == "pending_dates"
        assert db.get(User, customer_id).payment_methods == []
        assert db.get(Order, order_id).review is None
        assert db.get(Order, order_id).quantity == 1


@pytest.mark.parametrize("same_request", [False, True])
def test_concurrent_purchase_prevents_overselling(postgres_engine, same_request):
    product_id, first_id, second_id = setup_purchase(postgres_engine)
    barrier = Barrier(2)
    common_key = uuid4()

    def purchase(customer_id):
        with Session(postgres_engine) as db:
            customer = db.get(User, customer_id)
            barrier.wait(timeout=10)
            try:
                result = OrderService(db).create(
                    OrderInput(
                        product_id=product_id,
                        quantity=1,
                        fulfillment="pickup",
                        request_key=common_key if same_request else uuid4(),
                    ),
                    customer,
                )
                return result.id
            except DomainError as exc:
                return exc.status

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(purchase, [first_id, first_id if same_request else second_id]))
    if same_request:
        assert results[0] == results[1]
    else:
        assert results.count(409) == 1
    with Session(postgres_engine) as db:
        assert db.get(Product, product_id).stock == 0
        assert len(list(db.scalars(select(Order)))) == 1
        assert len(list(db.scalars(select(Notification)))) == 2
