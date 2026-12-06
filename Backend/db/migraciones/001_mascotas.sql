-- Solo para bases creadas ANTES de agregar las mascotas (si haces `docker compose down -v`
-- no hace falta: 01_esquema.sql ya trae la columna).
-- Uso:  docker compose exec -T db psql -U poketienda -d poketienda < Backend/db/migraciones/001_mascotas.sql
ALTER TABLE user_pokemon ADD COLUMN IF NOT EXISTS companion BOOLEAN NOT NULL DEFAULT false;
