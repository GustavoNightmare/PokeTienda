-- =====================================================================
-- PokeTienda — Ventas de demostración de los últimos 30 días
-- Sirven para que el reporte de ventas del administrador tenga datos.
-- Son coherentes: descuentan stock y créditos y acreditan los inventarios,
-- igual que una compra real. Las fechas son relativas al día en que se
-- crea la base (now()), así que siempre caen en "los últimos 30 días".
-- =====================================================================

BEGIN;

INSERT INTO users (username, password_hash, full_name, age, email, role, credits) VALUES
  ('brock', crypt('brock1234', gen_salt('bf', 10)), 'Brock Harrison', 22, 'brock@poketienda.edu', 'cliente', 90000),
  ('may', crypt('may12345', gen_salt('bf', 10)), 'May Maple', 16, 'may@poketienda.edu', 'cliente', 90000);

DO $$
DECLARE
  dia        INTEGER;
  n          INTEGER;
  comprador  RECORD;
  producto   RECORD;
  pedido_id  INTEGER;
  cantidad   INTEGER;
  suma       INTEGER;
  nombre_usuario TEXT;
  momento    TIMESTAMPTZ;
BEGIN
  PERFORM setseed(0.25);  -- siempre los mismos datos
  FOR dia IN REVERSE 29..0 LOOP
    -- Entre 0 y 3 pedidos por día, con más movimiento los fines de semana.
    FOR n IN 1..floor(random() * 3 + CASE WHEN extract(isodow FROM now() - make_interval(days => dia)) >= 6 THEN 1.6 ELSE 0.8 END)::int LOOP
      -- El azar se calcula antes: dentro del WHERE se evaluaría una vez por fila.
      nombre_usuario := (ARRAY['brock', 'may'])[1 + floor(random() * 2)::int];
      SELECT id, full_name INTO comprador FROM users WHERE username = nombre_usuario;
      momento := date_trunc('day', now()) - make_interval(days => dia)
                 + make_interval(hours => 9 + floor(random() * 11)::int, mins => floor(random() * 60)::int);
      IF momento > now() THEN momento := now() - interval '5 minutes'; END IF;

      INSERT INTO orders (user_id, status, total, recipient_name, phone, city, address, idempotency_key, created_at, updated_at)
      VALUES (comprador.id,
              CASE WHEN dia > 6 THEN 'Entregado' WHEN dia > 1 THEN 'En preparación' ELSE 'Confirmado' END,
              0, comprador.full_name, '3001112233', 'Ciudad Plateada', 'Gimnasio Roca #12',
              gen_random_uuid(), momento, momento)
      RETURNING id INTO pedido_id;

      suma := 0;
      FOR producto IN
        SELECT id, name, image, price FROM products WHERE stock > 3 ORDER BY random() LIMIT 1 + floor(random() * 2)::int
      LOOP
        cantidad := 1 + floor(random() * 2)::int;
        INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity)
        VALUES (pedido_id, producto.id, producto.name, producto.image, producto.price, cantidad);
        UPDATE products SET stock = stock - cantidad WHERE id = producto.id;
        INSERT INTO user_pokemon (user_id, product_id, quantity, last_purchase_at)
        VALUES (comprador.id, producto.id, cantidad, momento)
        ON CONFLICT (user_id, product_id) DO UPDATE
          SET quantity = user_pokemon.quantity + EXCLUDED.quantity,
              last_purchase_at = GREATEST(user_pokemon.last_purchase_at, EXCLUDED.last_purchase_at);
        suma := suma + producto.price * cantidad;
      END LOOP;

      UPDATE orders SET total = suma WHERE id = pedido_id;
      UPDATE users SET credits = credits - suma WHERE id = comprador.id;
    END LOOP;
  END LOOP;
END $$;

COMMIT;
