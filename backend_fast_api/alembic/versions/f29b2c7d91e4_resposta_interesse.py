"""adiciona resposta do doador ao interesse

Revision ID: f29b2c7d91e4
Revises: d0b1c2e3f4a5
Create Date: 2026-11-28 17:05:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f29b2c7d91e4"
down_revision: Union[str, Sequence[str], None] = "d0b1c2e3f4a5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("interesses", sa.Column("resposta", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("interesses", "resposta")
