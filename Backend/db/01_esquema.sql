-- =====================================================================
-- PokeTienda — Esquema relacional (PostgreSQL 15+)
-- Se ejecuta automáticamente la primera vez que arranca el contenedor
-- de PostgreSQL (carpeta /docker-entrypoint-initdb.d).
-- =====================================================================

BEGIN;

-- crypt()/gen_salt() para guardar las contraseñas de la semilla con bcrypt.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------
-- Usuarios y perfiles. El saldo de créditos vive en el propio usuario.
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      VARCHAR(30)  NOT NULL CHECK (username ~ '^[A-Za-z0-9_.-]{3,30}$'),
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(100) NOT NULL CHECK (length(btrim(full_name)) >= 2),
    age           SMALLINT     NOT NULL CHECK (age BETWEEN 0 AND 120),
    email         VARCHAR(254) NOT NULL,
    role          VARCHAR(10)  NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente', 'admin')),
    credits       INTEGER      NOT NULL DEFAULT 1000 CHECK (credits >= 0),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- Únicos sin distinguir mayúsculas.
CREATE UNIQUE INDEX ux_users_username ON users (lower(username));
CREATE UNIQUE INDEX ux_users_email    ON users (lower(email));

-- ---------------------------------------------------------------------
-- Categorías del catálogo (tipos Pokémon).
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       VARCHAR(40) NOT NULL CHECK (length(btrim(name)) >= 2),
    -- Color del tipo (fondo de tarjetas e insignias), editable por el administrador.
    color      VARCHAR(7)  NOT NULL DEFAULT '#A8A77A' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_categories_name ON categories (lower(name));

-- ---------------------------------------------------------------------
-- Productos: Pokémon a la venta. El id es el número de Pokédex.
-- ---------------------------------------------------------------------
CREATE TABLE products (
    id           INTEGER      PRIMARY KEY CHECK (id BETWEEN 1 AND 9999),
    name         VARCHAR(60)  NOT NULL CHECK (length(btrim(name)) >= 2),
    price        INTEGER      NOT NULL CHECK (price > 0),
    stock        INTEGER      NOT NULL DEFAULT 0 CHECK (stock >= 0),
    illustration VARCHAR(40)  NOT NULL DEFAULT 'generica',
    image        VARCHAR(500) NOT NULL,
    description  VARCHAR(240) NOT NULL,
    -- Multimedia opcional: sprites animados (GIF) y grito. Rutas locales o subidas en /api/media/.
    sprite_front VARCHAR(500),
    sprite_back  VARCHAR(500),
    sprite_shiny VARCHAR(500),
    cry          VARCHAR(500),
    active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_products_active_price ON products (active, price);
CREATE INDEX ix_products_name_lower   ON products (lower(name));

-- Relación N:M producto ↔ categoría (un Pokémon tiene 1 o 2 tipos).
CREATE TABLE product_categories (
    product_id  INTEGER  NOT NULL REFERENCES products (id)   ON DELETE CASCADE,
    category_id INTEGER  NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    position    SMALLINT NOT NULL DEFAULT 1 CHECK (position BETWEEN 1 AND 2),
    PRIMARY KEY (product_id, category_id),
    UNIQUE (product_id, position)
);
CREATE INDEX ix_product_categories_category ON product_categories (category_id);

-- ---------------------------------------------------------------------
-- Pedidos. Los datos de entrega se guardan en el propio pedido.
-- idempotency_key evita procesar dos veces la misma confirmación.
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    id              INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1001) PRIMARY KEY,
    user_id         INTEGER      NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    status          VARCHAR(20)  NOT NULL DEFAULT 'Confirmado'
                    CHECK (status IN ('Confirmado', 'En preparación', 'Entregado')),
    total           INTEGER      NOT NULL CHECK (total >= 0),
    recipient_name  VARCHAR(100) NOT NULL,
    phone           VARCHAR(15)  NOT NULL CHECK (phone ~ '^[0-9]{7,15}$'),
    city            VARCHAR(80)  NOT NULL,
    address         VARCHAR(150) NOT NULL,
    notes           VARCHAR(200),
    idempotency_key UUID         NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ux_orders_user_idempotency UNIQUE (user_id, idempotency_key)
);
CREATE INDEX ix_orders_user_created ON orders (user_id, created_at DESC);
CREATE INDEX ix_orders_created      ON orders (created_at DESC);

-- Detalle: conserva nombre, imagen y precio unitario vigentes al comprar.
CREATE TABLE order_items (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id      INTEGER      NOT NULL REFERENCES orders (id)   ON DELETE CASCADE,
    product_id    INTEGER      NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    product_name  VARCHAR(60)  NOT NULL,
    product_image VARCHAR(500) NOT NULL,
    unit_price    INTEGER      NOT NULL CHECK (unit_price > 0),
    quantity      INTEGER      NOT NULL CHECK (quantity > 0),
    subtotal      INTEGER      GENERATED ALWAYS AS (unit_price * quantity) STORED,
    CONSTRAINT ux_order_items_order_product UNIQUE (order_id, product_id)
);
CREATE INDEX ix_order_items_product ON order_items (product_id);

-- ---------------------------------------------------------------------
-- Inventario personal: Pokémon adquiridos por cada usuario.
-- ---------------------------------------------------------------------
CREATE TABLE user_pokemon (
    user_id          INTEGER     NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
    product_id       INTEGER     NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    quantity         INTEGER     NOT NULL CHECK (quantity > 0),
    last_purchase_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Mascota: el Pokémon sale de la Pokébola y pasea por la tienda (máx. 3 por usuario, lo valida la API).
    companion        BOOLEAN     NOT NULL DEFAULT false,
    PRIMARY KEY (user_id, product_id)
);
CREATE INDEX ix_user_pokemon_product ON user_pokemon (product_id);

-- ---------------------------------------------------------------------
-- Favoritos: Pokémon marcados con corazón por cada usuario.
-- ---------------------------------------------------------------------
CREATE TABLE favorites (
    user_id    INTEGER     NOT NULL REFERENCES users (id)    ON DELETE CASCADE,
    product_id INTEGER     NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, product_id)
);
CREATE INDEX ix_favorites_product ON favorites (product_id);

COMMIT;
