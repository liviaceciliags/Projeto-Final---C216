"""Add truthful dates; legacy products remain pending until their producer fills them."""

import sqlalchemy as sa

from alembic import op

revision = "007"
down_revision = "006"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("products", sa.Column("harvested_on", sa.Date(), nullable=True))
    op.add_column("products", sa.Column("expires_on", sa.Date(), nullable=True))
    op.create_index("ix_products_expires_on", "products", ["expires_on"])
    op.create_check_constraint(
        "product_dates_order",
        "products",
        "(harvested_on IS NULL AND expires_on IS NULL) OR "
        "(harvested_on IS NOT NULL AND expires_on IS NOT NULL AND expires_on >= harvested_on)",
    )


def downgrade():
    op.drop_constraint("product_dates_order", "products", type_="check")
    op.drop_index("ix_products_expires_on", table_name="products")
    op.drop_column("products", "expires_on")
    op.drop_column("products", "harvested_on")
