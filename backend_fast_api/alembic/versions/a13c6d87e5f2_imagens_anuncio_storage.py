"""adiciona imagens dos anúncios no Supabase Storage

Revision ID: a13c6d87e5f2
Revises: f29b2c7d91e4
Create Date: 2026-11-28 18:30:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "a13c6d87e5f2"
down_revision: Union[str, Sequence[str], None] = "f29b2c7d91e4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "anuncios",
        sa.Column(
            "imagens",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
    )

    op.execute("""
        create or replace view anuncios_publicos as
        select a.id, a.titulo, a.descricao, a.cidade, a.bairro, a.status, a.publicado_em,
               i.categoria, i.estado_conservacao, i.quantidade,
               p.id as doador_id, p.nome as doador_nome, a.imagens
        from anuncios a
        join itens i on i.id = a.item_id
        join pessoas p on p.id = a.doador_id
        where a.status in ('ativo', 'reservado')
    """)

    op.execute("""
        insert into storage.buckets (id, name, public, file_size_limit)
        values ('anuncios', 'anuncios', true, 5242880)
    """)
    op.execute("""
        create policy anuncios_imagens_upload_owner
        on storage.objects for insert to authenticated
        with check (
            bucket_id = 'anuncios'
            and (storage.foldername(name))[1] = auth.uid()::text
        )
    """)
    op.execute("""
        create policy anuncios_imagens_delete_owner
        on storage.objects for delete to authenticated
        using (
            bucket_id = 'anuncios'
            and (storage.foldername(name))[1] = auth.uid()::text
        )
    """)
    op.execute("grant select on anuncios_publicos to anon, authenticated")


def downgrade() -> None:
    op.execute("drop policy if exists anuncios_imagens_upload_owner on storage.objects")
    op.execute("drop policy if exists anuncios_imagens_delete_owner on storage.objects")
    op.execute("delete from storage.objects where bucket_id = 'anuncios'")
    op.execute("delete from storage.buckets where id = 'anuncios'")

    op.execute("drop view if exists anuncios_publicos")
    op.execute("""
        create view anuncios_publicos as
        select a.id, a.titulo, a.descricao, a.cidade, a.bairro, a.status, a.publicado_em,
               i.categoria, i.estado_conservacao, i.quantidade,
               p.id as doador_id, p.nome as doador_nome
        from anuncios a
        join itens i on i.id = a.item_id
        join pessoas p on p.id = a.doador_id
        where a.status in ('ativo', 'reservado')
    """)
    op.execute("grant select on anuncios_publicos to anon, authenticated")
    op.drop_column("anuncios", "imagens")
