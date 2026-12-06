-- Para bases creadas ANTES de los colores por tipo, la multimedia en BD y los favoritos.
-- Con `docker compose down -v` no hace falta (01_esquema.sql y 02_semilla.sql ya lo traen).
-- Uso:  docker compose exec -T db psql -U poketienda -d poketienda < Backend/db/migraciones/002_colores_multimedia_favoritos.sql
BEGIN;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS color VARCHAR(7) NOT NULL DEFAULT '#A8A77A';
DO $$ BEGIN
  ALTER TABLE categories ADD CONSTRAINT categories_color_check CHECK (color ~ '^#[0-9A-Fa-f]{6}$');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

UPDATE categories c SET color = v.color FROM (VALUES
  ('Normal', '#A8A77A'),
  ('Fuego', '#EE8130'),
  ('Agua', '#6390F0'),
  ('Planta', '#7AC74C'),
  ('Eléctrico', '#F7D02C'),
  ('Hielo', '#96D9D6'),
  ('Lucha', '#C22E28'),
  ('Veneno', '#A33EA1'),
  ('Tierra', '#E2BF65'),
  ('Volador', '#A98FF3'),
  ('Psíquico', '#F95587'),
  ('Bicho', '#A6B91A'),
  ('Roca', '#B6A136'),
  ('Fantasma', '#735797'),
  ('Dragón', '#6F35FC'),
  ('Siniestro', '#705746'),
  ('Acero', '#B7B7CE'),
  ('Hada', '#D685AD')
) AS v(name, color) WHERE c.name = v.name AND c.color = '#A8A77A';

ALTER TABLE products ADD COLUMN IF NOT EXISTS sprite_front VARCHAR(500);
ALTER TABLE products ADD COLUMN IF NOT EXISTS sprite_back  VARCHAR(500);
ALTER TABLE products ADD COLUMN IF NOT EXISTS sprite_shiny VARCHAR(500);
ALTER TABLE products ADD COLUMN IF NOT EXISTS cry          VARCHAR(500);

-- Pokémon de la semilla que conservan su imagen original: usan los archivos locales.
UPDATE products SET
  sprite_front = '/images/pokemon/animados/' || id || '.gif',
  sprite_back  = '/images/pokemon/animados/espalda/' || id || '.gif',
  sprite_shiny = '/images/pokemon/animados/shiny/' || id || '.gif',
  cry          = '/sonidos/gritos/' || id || '.ogg'
WHERE (id BETWEEN 1 AND 100 OR id IN (133, 143))
  AND image = '/images/pokemon/' || id || '.png'
  AND sprite_front IS NULL;

CREATE TABLE IF NOT EXISTS favorites (
    user_id    INTEGER     NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
    product_id INTEGER     NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS ix_favorites_product ON favorites (product_id);

COMMIT;
