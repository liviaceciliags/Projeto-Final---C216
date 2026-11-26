"""Create orders with snapshots and idempotency keys."""

import sqlalchemy as sa

from alembic import op

revision = "003"
down_revision = "002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "orders",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("customer_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("producer_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("courier_id", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("request_key", sa.String(36), nullable=False),
        sa.Column("product_name", sa.String(100), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("unit", sa.String(20), nullable=False),
        sa.Column("unit_price", sa.Numeric(10, 2), nullable=False),
        sa.Column("fulfillment", sa.String(20), nullable=False),
        sa.Column("address", sa.String(250), nullable=False),
        sa.Column("pickup_address", sa.String(250), nullable=False),
        sa.Column("city", sa.String(100), nullable=False),
        sa.Column("state", sa.String(2), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("quantity > 0", name="order_positive_quantity"),
        sa.CheckConstraint("unit_price > 0", name="order_positive_price"),
        sa.CheckConstraint("fulfillment IN ('pickup','delivery')", name="order_fulfillment"),
        sa.CheckConstraint(
            "status IN ('placed','confirmed','ready','in_transit','completed','canceled')",
            name="order_status",
        ),
        sa.UniqueConstraint("customer_id", "request_key", name="order_request_key"),
    )
    for column in ("customer_id", "producer_id", "courier_id", "status"):
        op.create_index(f"ix_orders_{column}", "orders", [column])


def downgrade():
    op.drop_table("orders")
