"""Loads the fictional hotels' KB docs + room inventory into Postgres,
embedding each document with the local sentence-transformers model.
Run after `docker compose up -d db`: python scripts/seed_db.py
"""
import asyncio
import pathlib
import sys

import asyncpg
import yaml
from pgvector.asyncpg import register_vector

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from app.config import settings  # noqa: E402
from app.embeddings import embed_many  # noqa: E402

SEED_DIR = pathlib.Path(__file__).resolve().parents[1] / "seed_data"


async def main() -> None:
    conn = await asyncpg.connect(settings.database_url)
    await register_vector(conn)
    try:
        for path in sorted(SEED_DIR.glob("*.yaml")):
            data = yaml.safe_load(path.read_text())
            tenant_id = data["tenant_id"]
            name = data["name"]

            await conn.execute(
                "INSERT INTO tenants (id, name) VALUES ($1, $2) "
                "ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name",
                tenant_id, name,
            )

            await conn.execute("DELETE FROM documents WHERE tenant_id = $1", tenant_id)
            docs = data["documents"]
            vectors = embed_many([d["content"] for d in docs])
            for doc, vec in zip(docs, vectors):
                await conn.execute(
                    "INSERT INTO documents (tenant_id, title, content, embedding) "
                    "VALUES ($1, $2, $3, $4)",
                    tenant_id, doc["title"], doc["content"], vec,
                )

            await conn.execute("DELETE FROM rooms WHERE tenant_id = $1", tenant_id)
            for room in data["rooms"]:
                await conn.execute(
                    "INSERT INTO rooms (tenant_id, room_type, nightly_rate, total_units) "
                    "VALUES ($1, $2, $3, $4)",
                    tenant_id, room["room_type"], room["nightly_rate"], room["total_units"],
                )

            print(f"seeded {tenant_id}: {len(docs)} docs, {len(data['rooms'])} room types")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
