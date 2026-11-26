"""Store the payment methods accepted by each producer."""

import sqlalchemy as sa

from alembic import op

revision = "005"
down_revision = "004"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "producer_payment_methods",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), primary_key=True),
        sa.Column("method", sa.String(10), primary_key=True),
        sa.CheckConstraint("method IN ('card','pix','cash')", name="producer_payment_method"),
    )


def downgrade():
    op.drop_table("producer_payment_methods")
