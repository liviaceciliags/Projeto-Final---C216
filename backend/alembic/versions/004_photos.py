"""Add optional photos without altering existing accounts or products."""

import sqlalchemy as sa

from alembic import op

revision = "004"
down_revision = "003"
branch_labels = None
depends_on = None


def upgrade():
    for table in ("users", "products"):
        op.add_column(table, sa.Column("photo_data", sa.LargeBinary(), nullable=True))
        op.add_column(table, sa.Column("photo_version", sa.String(32), nullable=True))


def downgrade():
    for table in ("products", "users"):
        op.drop_column(table, "photo_version")
        op.drop_column(table, "photo_data")
