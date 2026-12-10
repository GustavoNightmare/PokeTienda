# PokeTienda

Tienda virtual de Pokémon (proyecto académico de **Desarrollo de Aplicaciones Web**). Permite explorar un catálogo tipo Pokédex, agregar Pokémon al carrito, comprarlos con **créditos virtuales** (sin dinero real) y consultar el historial de pedidos y el inventario personal. Incluye un panel de administración para el catálogo, las categorías, los pedidos y los usuarios.

| Capa | Tecnología | Carpeta |
| --- | --- | --- |
| Frontend | Angular 22 + TypeScript + Tailwind CSS 4, servido con nginx | `Frontend/` |
| Backend | API REST con **FastAPI** (Python 3.13), SQLAlchemy 2, JWT, bcrypt | `Backend/` |
| Base de datos | **PostgreSQL 17** con **SQLAlchemy 2** (ORM) y migraciones con **Alembic** | `Backend/app/modelos/`, `Backend/alembic/` |
| Orquestación | Docker Compose | `docker-compose.yml` |

## Tecnologías elegidas y por qué

El docente aprobó usar **FastAPI** para el backend (el enunciado sugería NestJS, Spring Boot o Laravel).

| Tecnología | Por qué la elegimos |
| --- | --- |
| **FastAPI (Python)** | Rinde a la par de Node.js para una API como esta (es asíncrono, sobre Starlette/uvicorn). El código es corto y fácil de leer. Genera **Swagger (OpenAPI) automáticamente** en `/api/docs`, así que cada endpoint queda documentado y se puede probar desde el navegador sin herramientas extra. Pydantic valida los datos de entrada y devuelve 422 con mensajes claros. |
| **PostgreSQL** | Lo exige el enunciado y es una base relacional robusta: claves foráneas, `CHECK` (stock y créditos nunca negativos), transacciones y bloqueo de filas (`SELECT … FOR UPDATE`) para que dos compras simultáneas no vendan más stock del que hay. |
| **Angular** | Se usó en la primera entrega. Organiza el frontend en componentes, servicios y guards con TypeScript, y su `HttpClient` con interceptores facilita enviar el token JWT en cada petición. |
| **Docker Compose** | Levanta base de datos, API y tienda con un solo comando (`docker compose up --build`), igual en cualquier equipo, sin instalar Python, Node ni PostgreSQL. Al arrancar, el backend aplica las migraciones de Alembic, que crean las tablas y cargan los datos iniciales. |
| **JWT + bcrypt** | JWT permite proteger la API sin guardar sesiones en el servidor; bcrypt guarda las contraseñas con hash, nunca en texto plano. |

## 1. Ejecutar con Docker (recomendado)

### Requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (en Windows necesita WSL 2) o Docker Engine + Docker Compose v2.
- Puertos libres: **4200** (tienda), **8000** (API) y **5433** (PostgreSQL).

No necesitas instalar Node, Python ni PostgreSQL.

### Pasos

```sh
git clone https://github.com/GustavoNightmare/PokeTienda.git
cd PokeTienda
docker compose up --build
```

La primera vez tarda unos minutos (descarga imágenes y compila Angular). Cuando veas `frontend ... Started`, abre:

| Qué | URL |
| --- | --- |
| **Tienda** | <http://localhost:4200> |
| **Documentación de la API (Swagger)** | <http://localhost:8000/api/docs> (también <http://localhost:4200/api/docs>) |
| ReDoc | <http://localhost:8000/api/redoc> |
| Estado de la API y la BD | <http://localhost:8000/api/salud> |
| **Base de datos (pgAdmin)** | <http://localhost:5050> — ya conectado, sin login: *Servers → PokeTienda → Databases → poketienda → Schemas → public → Tables*, clic derecho en una tabla → *View/Edit Data → All Rows*. |

Cada vez que arranca, el backend ejecuta `python -m app.migrar` (equivale a `alembic upgrade head`). Con la base vacía aplica la migración `0001` (crea las tablas) y la `0002` (carga `Backend/db/02_semilla.sql`: 102 Pokémon con sprites y gritos, 16 tipos con color, cuentas y pedidos de ejemplo; y `Backend/db/03_ventas_demo.sql`: ventas de los últimos 30 días para el reporte). Si la base ya está al día, no hace nada. Ver [Migraciones con Alembic](#migraciones-con-alembic).

### Comandos útiles

| Comando | Para qué |
| --- | --- |
| `docker compose up -d --build` | Arranca todo en segundo plano. |
| `docker compose ps` | Ver el estado de los contenedores. |
| `docker compose logs -f backend` | Ver los logs de la API. |
| `docker compose stop` | Detener sin borrar datos. |
| `docker compose down` | Detener y quitar contenedores (los datos se conservan en el volumen). |
| `docker compose down -v` | **Borra la base de datos y los archivos subidos.** El siguiente `up` vuelve a crear el esquema, la semilla y las ventas de demo desde cero. |
| `docker compose exec backend pytest -q` | Ejecuta las 140 pruebas de integración de la API contra la BD. |
| `docker compose exec db psql -U poketienda` | Abre una consola SQL. |

> Las pruebas de integración crean usuarios y Pokémon de prueba (`Pruebamon …`). Si quieres dejar la base limpia para la demostración, ejecuta `docker compose down -v` y luego `docker compose up -d`.

### Variables de entorno

Funciona sin configurar nada. Para cambiar puertos o credenciales, copia `.env.example` como `.env` en la raíz:

| Variable | Valor por defecto | Descripción |
| --- | --- | --- |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | `poketienda` | Base de datos y credenciales de PostgreSQL. |
| `POSTGRES_PUERTO` | `5433` | Puerto de PostgreSQL en tu equipo (dentro de Docker es 5432). |
| `API_PUERTO` | `8000` | Puerto de la API. |
| `FRONTEND_PUERTO` | `4200` | Puerto de la tienda. |
| `JWT_SECRET` | *(vacío)* | Clave para firmar los tokens (mínimo 32 caracteres). Si no la defines, la API genera una aleatoria en cada arranque y las sesiones se cierran al reiniciar el backend. |
| `JWT_MINUTOS` | `480` | Duración de la sesión. |
| `CORS_ORIGINS` | `http://localhost:4200` | Orígenes permitidos (separados por coma). |
| `CREDITOS_INICIALES` | `1000` | Saldo de las cuentas nuevas. |

El archivo `.env` está en `.gitignore`: no subas secretos al repositorio.

## 2. Cuentas de prueba

Contraseñas ficticias, solo para la demostración (se guardan con hash bcrypt en la base de datos):

| Perfil | Usuario | Contraseña | Créditos | Notas |
| --- | --- | --- | ---: | --- |
| Administrador | `admin` | `admin123` | 5000 | Acceso a `/admin`. |
| Cliente | `ash` | `pikachu123` | 1500 | Tiene el pedido PED-1001 y un Pikachu en su inventario. |
| Cliente | `misty` | `misty1234` | 900 | Tiene el pedido PED-1002 (útil para probar que Ash no puede verlo). |
| Cliente | `brock` / `may` | `brock1234` / `may12345` | ~65 000 | Hicieron las ventas de demostración de los últimos 30 días (para el reporte). |

Las cuentas registradas desde la tienda son siempre de **cliente** y empiezan con 1000 créditos.

### Recorrido sugerido para la sustentación

1. Explora `/catalogo`: búsqueda por nombre o número (`#25`), filtros por tipo, precio y disponibilidad, orden y paginación.
2. Abre un Pokémon y agrégalo al carrito. Prueba uno **agotado** (Gengar #94, Weedle #13, Machop #66…).
3. Inicia sesión como `ash`, completa los datos de entrega y confirma. El saldo baja, el stock baja y el Pokémon aparece en `/inventario` y `/pedidos`.
4. Caso límite de **saldo insuficiente**: agrega dos Venusaur (800 c/u) con Ash.
5. Inicia sesión como `admin`: crea/edita Pokémon, ajusta stock, deshabilita uno, intenta eliminar uno ya vendido (409), intenta eliminar la categoría *Normal* (409), cambia el estado de un pedido y abona créditos a un usuario.
6. En Swagger prueba sin token (401), con token de cliente en rutas de admin (403), datos inválidos (422) y recursos inexistentes (404).
7. Extras: marca favoritos, compra para ver la Pokébola, saca mascotas y haz clic en la página para que te sigan; como admin crea un Pokémon subiendo un GIF y un grito, cambia el color de un tipo y revisa **📊 Reportes**.

## 3. API REST

Todas las rutas empiezan por `/api`. Errores siempre como `{"detail": "mensaje en español"}` (los 422 agregan `errores` con la lista completa). Autenticación con `Authorization: Bearer <token>`.

| Método | Ruta | Acceso | Descripción | Códigos |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/registro` | Público | Crea una cuenta de cliente y devuelve token. | 201, 409, 422 |
| POST | `/api/auth/login` | Público | Inicia sesión. | 200, 401, 422 |
| GET | `/api/auth/perfil` | Sesión | Perfil y saldo actual. | 200, 401 |
| GET | `/api/pokemons` | Público | Catálogo. Filtros: `busqueda`, `tipo` (repetible), `precioMin`, `precioMax`, `soloDisponibles`, `orden` (`numero`, `nombre`, `precio-asc`, `precio-desc`), `incluirInactivos` (solo admin). | 200, 403, 422 |
| GET | `/api/pokemons/{id}` | Público | Detalle de un Pokémon. | 200, 404 |
| POST | `/api/pokemons` | Admin | Crea un Pokémon (opcional: `spriteFrente`, `spriteEspalda`, `spriteShiny`, `grito`). | 201, 409, 422 |
| PUT | `/api/pokemons/{id}` | Admin | Edita un Pokémon. | 200, 404, 422 |
| PATCH | `/api/pokemons/{id}/stock` | Admin | Suma o resta existencias (`{"delta": 5}`). | 200, 404, 409 |
| PATCH | `/api/pokemons/{id}/estado` | Admin | Habilita o deshabilita (`{"activo": false}`). | 200, 404 |
| DELETE | `/api/pokemons/{id}` | Admin | Elimina si nunca se vendió; si no, 409 (se debe deshabilitar). | 204, 404, 409 |
| GET | `/api/categorias` | Público | Categorías (tipos) con su color y cantidad de Pokémon activos. | 200 |
| GET | `/api/categorias/{id}` | Público | Detalle de una categoría. | 200, 404 |
| POST | `/api/categorias` | Admin | Crea una categoría (`{"nombre": "Siniestro", "color": "#705746"}`). | 201, 409, 422 |
| PUT | `/api/categorias/{id}` | Admin | Renombra o cambia el color de una categoría. | 200, 404, 409, 422 |
| DELETE | `/api/categorias/{id}` | Admin | Elimina si ningún Pokémon la usa. | 204, 404, 409 |
| POST | `/api/pedidos` | Sesión | Confirma una compra. | 201, 200 (reintento), 404, 409, 422 |
| GET | `/api/pedidos/mios` | Sesión | Historial del usuario. | 200, 401 |
| GET | `/api/pedidos/{id}` | Dueño o admin | Detalle de un pedido. | 200, 403, 404 |
| GET | `/api/pedidos` | Admin | Todos los pedidos (filtro opcional `estado`). | 200, 403 |
| PATCH | `/api/pedidos/{id}/estado` | Admin | `Confirmado`, `En preparación` o `Entregado`. | 200, 404, 422 |
| GET | `/api/inventario` | Sesión | Pokémon adquiridos por el usuario. | 200, 401 |
| PUT | `/api/inventario/{pokemonId}/acompanante` | Sesión | Saca (`{"activo": true}`) o guarda un Pokémon como mascota. Solo los propios, máximo 3. | 200, 401, 404, 409, 422 |
| GET | `/api/favoritos` | Sesión | Mis Pokémon favoritos. | 200, 401 |
| PUT | `/api/favoritos/{id}` | Sesión | Marca un favorito (repetirlo no duplica). | 204, 401, 404 |
| DELETE | `/api/favoritos/{id}` | Sesión | Quita un favorito. | 204, 401 |
| POST | `/api/multimedia` | Admin | Sube una imagen o sprite (PNG, GIF, JPG, WEBP ≤ 3 MB) o un grito (OGG, MP3, WAV ≤ 1 MB). El tipo se detecta por el contenido del archivo. Devuelve la URL `/api/media/...`. | 201, 401, 403, 413, 415, 422 |
| GET | `/api/media/{archivo}` | Público | Sirve los archivos subidos (volumen `multimedia`). | 200, 404 |
| GET | `/api/reportes/ventas?dias=30` | Admin | Reporte de ventas (1–365 días): ingresos, pedidos, unidades, clientes, ticket promedio, variación frente al periodo anterior, ventas por día, top 5, por tipo, por estado y stock crítico. | 200, 401, 403, 422 |
| GET | `/api/usuarios` | Admin | Lista de usuarios. | 200, 403 |
| POST | `/api/usuarios/{id}/creditos` | Admin | Abona créditos (`{"cantidad": 500}`). | 200, 404, 422 |
| GET | `/api/salud` | Público | Comprueba la API y PostgreSQL. | 200 |

Ejemplo de compra (el navegador **no** envía precios ni totales):

```json
POST /api/pedidos
{
  "items": [{ "pokemonId": 25, "cantidad": 2 }],
  "datosEntrega": {
    "nombreDestinatario": "Ash Ketchum", "telefono": "3001234567",
    "ciudad": "Pueblo Paleta", "direccion": "Calle Principal #10", "notas": null
  },
  "claveIdempotencia": "2f1c7d4e-8a0b-4c1e-9f3a-6b2d5e8c1a90"
}
```

### Reglas de negocio implementadas en el servidor

- El total se calcula con los precios de la base de datos; los precios enviados por el navegador se ignoran (ni siquiera se aceptan en el cuerpo).
- Solo cantidades enteras positivas (1–99 por Pokémon, sin repetir Pokémon en un pedido).
- Se valida que el Pokémon exista, esté activo y tenga stock, y que el usuario tenga saldo suficiente.
- La compra es **una transacción**: se descuentan créditos y stock, se registra el pedido con el **precio unitario vigente** y se acreditan los Pokémon al inventario. Si algo falla, no queda nada a medias.
- **Concurrencia:** se bloquean las filas del usuario y de los Pokémon (`SELECT … FOR UPDATE`, en orden de id). Además, la base de datos tiene `CHECK (stock >= 0)` y `CHECK (credits >= 0)`.
- **Doble confirmación:** cada intento lleva una `claveIdempotencia` (UUID) con restricción única por usuario; un reintento devuelve el pedido existente (200) sin volver a cobrar.
- Un cliente no puede ver pedidos ni inventarios ajenos, modificar su saldo ni asignarse un rol (el registro rechaza campos extra y el rol se lee siempre de la base de datos).
- Pokémon y categorías con historial no se borran: se responde 409 y se ofrece deshabilitar.

## 4. Modelo de datos

```mermaid
erDiagram
    users ||--o{ orders : "realiza"
    users ||--o{ user_pokemon : "posee"
    orders ||--|{ order_items : "contiene"
    products ||--o{ order_items : "vendido en"
    products ||--o{ user_pokemon : "en inventario"
    products ||--|{ product_categories : "tiene"
    categories ||--o{ product_categories : "clasifica"
    users ||--o{ favorites : "marca"
    products ||--o{ favorites : "favorito de"

    users {
        int id PK
        varchar username UK
        varchar password_hash
        varchar full_name
        smallint age
        varchar email UK
        varchar role
        int credits
    }
    categories {
        int id PK
        varchar name UK
        varchar color "#RRGGBB"
    }
    products {
        int id PK "N.º Pokédex"
        varchar name
        int price
        int stock
        varchar image
        varchar description
        varchar sprite_front
        varchar sprite_back
        varchar sprite_shiny
        varchar cry
        bool active
    }
    product_categories {
        int product_id PK,FK
        int category_id PK,FK
        smallint position
    }
    orders {
        int id PK "PED-1001…"
        int user_id FK
        varchar status
        int total
        varchar recipient_name
        varchar phone
        varchar city
        varchar address
        uuid idempotency_key
        timestamptz created_at
    }
    order_items {
        int id PK
        int order_id FK
        int product_id FK
        varchar product_name
        int unit_price
        int quantity
        int subtotal "generada"
    }
    user_pokemon {
        int user_id PK,FK
        int product_id PK,FK
        int quantity
        timestamptz last_purchase_at
        bool companion
    }
    favorites {
        int user_id PK,FK
        int product_id PK,FK
        timestamptz created_at
    }
```

Restricciones e índices: claves primarias y foráneas (`RESTRICT` para no perder historial), `CHECK` en precios, stock, créditos, cantidades, teléfono y estados; índices únicos sin distinguir mayúsculas en usuario, correo y nombre de categoría; índices para catálogo (`active, price`), historial (`user_id, created_at`) y búsquedas por producto. Todo está definido en los modelos de [`Backend/app/modelos/`](Backend/app/modelos/) y se crea con la migración [`0001_esquema_inicial`](Backend/alembic/versions/20261210_0001_esquema_inicial.py).

### Migraciones con Alembic

La base de datos se maneja con **SQLAlchemy 2**: los modelos de `Backend/app/modelos/` son la fuente de verdad. Sus cambios se versionan con **Alembic** en `Backend/alembic/versions/`. Alembic guarda en la tabla `alembic_version` qué migración tiene aplicada cada base, así que en cualquier equipo basta con `alembic upgrade head` para dejarla al día.

| Migración | Qué hace |
| --- | --- |
| `0001_esquema_inicial` | Crea las 8 tablas con sus claves, `CHECK`, índices y la extensión `pgcrypto`. Se generó con `--autogenerate` a partir de los modelos. |
| `0002_datos_iniciales` | Carga `Backend/db/02_semilla.sql` y `03_ventas_demo.sql`. Su `downgrade` vacía las tablas. |

**Flujo para cambiar la base** (por ejemplo, agregar una columna):

1. Edita el modelo en `Backend/app/modelos/`, por ejemplo: `apodo: Mapped[str | None] = mapped_column("nickname", String(40))`.
2. Reconstruye el backend para que tome el modelo nuevo: `docker compose up -d --build backend`.
3. Genera la migración comparando los modelos con la base:
   ```sh
   docker compose exec backend alembic revision --autogenerate -m "agrega apodo a pokemon"
   ```
   El archivo aparece en `Backend/alembic/versions/` porque esa carpeta está montada en el contenedor. **Revísalo** antes de aplicarlo.
4. Aplícala con `docker compose exec backend alembic upgrade head`, o reinicia el backend, que la aplica solo al arrancar.

| Comando (antepón `docker compose exec backend`) | Para qué |
| --- | --- |
| `alembic current` | Muestra la revisión aplicada en la base. |
| `alembic history --verbose` | Muestra el historial de migraciones. |
| `alembic upgrade head` | Aplica las migraciones pendientes. |
| `alembic downgrade -1` | Deshace la última migración. |
| `alembic check` | Comprueba que los modelos y la base coinciden (que no haya cambios sin migración). |
| `alembic upgrade head --sql` | Muestra el SQL que ejecutaría, sin aplicarlo. |

Sin Docker, los mismos comandos se ejecutan desde `Backend/` con el entorno virtual activo; toman `DATABASE_URL` del `.env`.

## Extras

### Animaciones y colores guardados en la base de datos
- Cada Pokémon tiene en PostgreSQL su **sprite animado** de frente, de espalda y shiny, y su **grito** (`products.sprite_front/back/shiny`, `cry`). Los 102 de la semilla usan archivos locales de `Frontend/public`.
- Al **crear o editar un Pokémon**, el administrador puede subir un GIF, una imagen o un audio desde el panel (botones *Subir GIF* / *Subir audio*). El backend valida el tipo por la firma del archivo, no por la extensión: un `.exe` renombrado a `.gif` se rechaza con 415, y un archivo demasiado grande con 413. Los archivos se guardan en el volumen `multimedia` y se sirven en `/api/media/...`. También se pueden pegar URLs o usar el botón *Sprites y grito de PokeAPI por N.º* (números 1 a 1025).
- Cada **tipo** tiene un color (`categories.color`) que el admin elige en la pestaña Categorías. Ese color pinta el fondo degradado de las tarjetas, la ficha, el detalle y el inventario, y también las insignias, con texto oscuro o claro según el contraste.

### Detalle animado
En `/catalogo/:id` el Pokémon aparece con su sprite animado y se puede cambiar a **Espalda**, **Shiny** o **Ilustración**; solo se muestran las variantes que tiene guardadas. **Escuchar grito** reproduce su sonido.

### Favoritos
El corazón de cada tarjeta, de la ficha y del detalle guarda el favorito en el servidor (tabla `favorites`), así que se conserva al recargar o al cambiar de equipo. En el catálogo, el filtro **Solo mis favoritos** muestra únicamente los marcados. Sin sesión, el corazón lleva al login.

### Animación al comprar
Al confirmar un pedido, una Pokébola cae, tiembla tres veces, se abre con un destello y salen los Pokémon comprados mientras suena su grito: *"¡Raichu y Psyduck se unieron a tu equipo!"*. Se puede saltar con el botón o con Escape.

### Mascotas (acompañantes)
- En `/inventario` o tras una compra, **Sacar de la Pokébola** hace que el Pokémon pasee por la parte inferior de la tienda (máximo 3, guardado en `user_pokemon.companion`).
- **Interacción:** al hacer clic o pulsar Enter sobre una mascota, salta y suena su grito. También se puede arrastrar y soltar.
- **Siguen el clic:** al hacer clic en una zona libre de la página, caminan hasta ese punto. Los clics en botones, enlaces o formularios no las llaman.
- **Reaccionan al saldo:**
  - con **0 créditos** se ponen tristes (colores apagados, nube con lluvia, caminan lento);
  - con **poco saldo** se preocupan;
  - al **comprar o recibir créditos** se alegran (corazones).
- La Pokébola de la esquina inferior izquierda las oculta o las muestra. Con *reducir movimiento* activado en el sistema no caminan.

### Reporte de ventas
La pestaña **📊 Reportes** del admin tiene:
- **Periodo:** 7, 30 o 90 días.
- **Indicadores:** ingresos con su variación frente al periodo anterior, pedidos, Pokémon vendidos, ticket promedio y clientes.
- **Gráficas:** barras de ingresos por día (con detalle al pasar el mouse o usar las flechas, y una tabla accesible), top 5 con sprites, dona de ingresos por tipo con sus colores y pedidos por estado.
- **Stock crítico:** lista de Pokémon con poco inventario.

Todo se calcula en PostgreSQL. `03_ventas_demo.sql` crea unas 60 compras de los últimos 30 días, coherentes con stock, saldos e inventarios, para que el reporte tenga datos desde el primer arranque.

> **¿Tu base se creó antes de usar Alembic?** No hay que hacer nada: al arrancar, el backend detecta que ya tiene tablas, la marca como revisión `0002` (`alembic stamp`) sin tocar los datos y aplica solo las migraciones nuevas. Para empezar de cero: `docker compose down -v` y `docker compose up -d` (se borran los datos y los archivos subidos).

## 5. Desarrollo sin Docker (opcional)

Útil si quieres recarga automática mientras programas. Puedes dejar solo la base de datos en Docker:

```sh
docker compose up -d db
```

**Backend** (Python 3.12 o superior):

```sh
cd Backend
python -m venv .venv
.venv\Scripts\activate          # Windows  (Linux/macOS: source .venv/bin/activate)
pip install -r requirements-dev.txt
copy .env.example .env          # Linux/macOS: cp .env.example .env
# en .env usa el puerto 5433 si la BD está en Docker:
# DATABASE_URL=postgresql+psycopg://poketienda:poketienda@localhost:5433/poketienda
alembic upgrade head            # crea las tablas y carga los datos iniciales
uvicorn app.main:app --reload
```

**Frontend** (Node 24.15+ o 22.22.3+):

```sh
cd Frontend
npm ci
npm start
```

Abre <http://localhost:4200>. `ng serve` reenvía `/api` a `http://localhost:8000` con `proxy.conf.json`, igual que nginx en Docker, así que el frontend siempre usa la URL relativa `/api`.

Pruebas:

| Comando | Qué prueba |
| --- | --- |
| `cd Frontend && npm test -- --watch=false` | 132 pruebas unitarias de Angular (usan un backend falso en memoria: `src/testing/servidor-falso.ts`). |
| `cd Backend && pytest -q` (con la API corriendo) | 140 pruebas de integración: `test_api.py` (flujos completos, compras concurrentes, idempotencia), `test_seguridad_validaciones.py` (JWT alterado, vencido o firmado con otra clave; 401/403 en cada ruta de admin; 422 de cada campo; inyección SQL; compra atómica; CORS; mascotas) y `test_extras.py` (colores, subida de archivos con firma inválida o demasiado grandes, favoritos y coherencia del reporte de ventas). |

## 6. Estructura del proyecto

```text
PokeTienda/
├── docker-compose.yml        # db + backend + frontend
├── .env.example              # Variables opcionales del compose
├── README.md
├── CONTEXTO.md · PRODUCT.md · DESIGN.md
├── Backend/
│   ├── Dockerfile
│   ├── requirements.txt / requirements-dev.txt
│   ├── db/
│   │   ├── 02_semilla.sql    # 102 Pokémon (con sprites y gritos), tipos con color, cuentas, pedidos
│   │   ├── 03_ventas_demo.sql # Ventas de los últimos 30 días para el reporte
│   ├── scripts/
│   │   ├── generar_semilla.py      # Regenera la semilla desde PokéAPI
│   │   └── descargar_multimedia.py # Sprites animados y gritos
│   ├── tests/test_api.py     # Pruebas de integración
│   └── app/
│       ├── main.py           # FastAPI, CORS, Swagger, routers
│       ├── configuracion.py  # Variables de entorno
│       ├── base_datos.py     # Motor y sesión de SQLAlchemy
│       ├── seguridad.py      # bcrypt y JWT
│       ├── dependencias.py   # Usuario actual, solo admin
│       ├── errores.py        # Formato de errores en español
│       ├── modelos/          # Tablas (ORM)
│       ├── esquemas/         # Validación y JSON (Pydantic)
│       ├── rutas/            # Un router por recurso
│       └── servicios/        # Lógica de compra transaccional
└── Frontend/
    ├── Dockerfile · nginx.conf · proxy.conf.json
    ├── public/images/pokemon # Arte oficial + animados/ (frente, espalda, shiny)
    ├── public/sonidos/gritos # Grito de cada Pokémon (.ogg)
    └── src/
        ├── testing/          # Backend falso para las pruebas unitarias
        └── app/
            ├── interfaces/   # Contratos de datos (iguales al JSON de la API)
            ├── servicios/    # Llamadas HTTP a la API
            ├── interceptores/# Token de sesión en cada petición
            ├── guards/       # Protección de rutas
            ├── mascotas/     # Pokémon acompañantes que pasean, siguen el clic y reaccionan al saldo
            ├── apertura-pokebola/ # Animación al confirmar la compra
            ├── reporte-ventas/    # Gráficas del reporte (SVG, sin librerías)
            ├── boton-favorito/ · insignias-tipo/  # Corazón y etiquetas de color por tipo
            └── …             # Componentes de cada pantalla
```

### Rutas del frontend

| Ruta | Pantalla |
| --- | --- |
| `/catalogo` | Catálogo con búsqueda, filtros, orden y paginación. |
| `/catalogo/:id` | Detalle de un Pokémon. |
| `/carrito` | Carrito, datos de entrega y confirmación. |
| `/iniciar-sesion` · `/registro` | Acceso y registro. |
| `/inventario` | Inventario personal y mascotas (requiere sesión). |
| `/pedidos` | Historial de pedidos (requiere sesión). |
| `/admin` | Catálogo (con subida de sprites y gritos), categorías con color, pedidos, usuarios y reportes (solo administrador). |

La sesión (token) y el carrito se guardan en `localStorage`, así que no se pierden al recargar. El carrito es solo del navegador; la compra siempre se valida en el servidor.

## 7. Semilla de datos

`Backend/db/02_semilla.sql` se generó con `Backend/scripts/generar_semilla.py` a partir de [PokéAPI](https://pokeapi.co/): Pokémon #1–#100 más Eevee (#133) y Snorlax (#143), con nombre, tipos en español y descripción oficial en español. Precios (según sus estadísticas base) y stock son ficticios; algunos Pokémon están agotados a propósito. Los 16 Pokémon del catálogo simulado original conservan sus precios y descripciones.

Para regenerarla (requiere internet):

```sh
python Backend/scripts/generar_semilla.py --imagenes
docker compose down -v && docker compose up -d --build
```

## 8. Problemas frecuentes

| Problema | Solución |
| --- | --- |
| `failed to connect to the docker API` / `dockerDesktopLinuxEngine` | Docker Desktop no está abierto. Ábrelo y espera a que diga *Engine running*. En Windows necesita WSL 2 y la virtualización activada. |
| `port is already allocated` | Otro programa usa 4200, 8000 o 5433. Cambia el puerto en `.env` (por ejemplo `FRONTEND_PUERTO=4300`). |
| Cambié un modelo y la base no cambió | Genera y aplica una migración: `docker compose exec backend alembic revision --autogenerate -m "descripcion"` y `docker compose exec backend alembic upgrade head` (ver [Migraciones con Alembic](#migraciones-con-alembic)). |
| `Can't locate revision` / `Target database is not up to date` | Revisa `docker compose exec backend alembic current` y `alembic history`; si la base es de pruebas, empieza de cero con `docker compose down -v`. |
| Me cierra la sesión cada vez que reinicio el backend | Es normal si no definiste `JWT_SECRET`: se genera uno nuevo en cada arranque. Crea un `.env` (ver `.env.example`) con un secreto de 32 caracteres o más. |
| La tienda dice "No se pudo conectar con el servidor" | Revisa `docker compose ps` y `docker compose logs backend`. Sin Docker: comprueba que `uvicorn` esté corriendo en el puerto 8000. |
| PowerShell bloquea `npm.ps1` | Usa CMD o `npm.cmd ci` / `npm.cmd start`. |
| Advertencia de presupuesto de CSS al compilar | Es solo una advertencia (límite preventivo de 4 kB por componente). |

## Créditos

Pokémon y sus imágenes pertenecen a sus respectivos titulares. Procedencia de las ilustraciones en [FUENTES.md](Frontend/public/images/pokemon/FUENTES.md); licencia de Nunito en [OFL-Nunito.txt](Frontend/public/fonts/OFL-Nunito.txt). Proyecto académico sin afiliación oficial.
