"""Genera Backend/db/02_semilla.sql con ~100 Pokémon a partir de PokéAPI.

Uso (requiere internet, solo librería estándar):
    python Backend/scripts/generar_semilla.py            # genera el SQL
    python Backend/scripts/generar_semilla.py --imagenes # además descarga el arte oficial

El SQL generado se guarda en el repositorio, así que Docker NO necesita internet
para crear la base de datos. Solo vuelve a ejecutar este script si quieres
cambiar la lista de Pokémon.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SALIDA_SQL = RAIZ / "Backend" / "db" / "02_semilla.sql"
CARPETA_IMAGENES = RAIZ / "Frontend" / "public" / "images" / "pokemon"
CACHE = Path(__file__).resolve().parent / ".cache_pokeapi"

API = "https://pokeapi.co/api/v2"
ARTE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{id}.png"

# Pokédex #1–#100 más Eevee y Snorlax, que ya estaban en el catálogo de prueba.
IDS = list(range(1, 101)) + [133, 143]

TIPOS_ES = {
    "normal": "Normal", "fire": "Fuego", "water": "Agua", "grass": "Planta",
    "electric": "Eléctrico", "ice": "Hielo", "fighting": "Lucha", "poison": "Veneno",
    "ground": "Tierra", "flying": "Volador", "psychic": "Psíquico", "bug": "Bicho",
    "rock": "Roca", "ghost": "Fantasma", "dragon": "Dragón", "dark": "Siniestro",
    "steel": "Acero", "fairy": "Hada",
}

# Colores oficiales aproximados de cada tipo (fondo de tarjetas e insignias).
COLORES_TIPO = {
    "Normal": "#A8A77A",
    "Fuego": "#EE8130",
    "Agua": "#6390F0",
    "Planta": "#7AC74C",
    "Eléctrico": "#F7D02C",
    "Hielo": "#96D9D6",
    "Lucha": "#C22E28",
    "Veneno": "#A33EA1",
    "Tierra": "#E2BF65",
    "Volador": "#A98FF3",
    "Psíquico": "#F95587",
    "Bicho": "#A6B91A",
    "Roca": "#B6A136",
    "Fantasma": "#735797",
    "Dragón": "#6F35FC",
    "Siniestro": "#705746",
    "Acero": "#B7B7CE",
    "Hada": "#D685AD",
}

# Datos que ya usaba el frontend simulado: se conservan para que la demo sea coherente.
ORIGINALES = {
    25: (350, 11, "Un compañero eléctrico lleno de energía."),  # 12 - 1 vendido a Ash (PED-1001)
    1: (300, 8, "Lleva una semilla que crece junto a él."),
    4: (320, 5, "La llama de su cola refleja su vitalidad."),
    7: (300, 7, "Pequeño, curioso y protegido por su caparazón."),  # 9 - 2 vendidos a Misty (PED-1002)
    94: (650, 0, "Un Pokémon travieso que se esconde entre las sombras."),
    133: (400, 6, "Un compañero de grandes posibilidades."),
    2: (450, 7, "El capullo de su lomo crece al absorber la luz del sol."),
    3: (800, 3, "Su enorme flor desprende un aroma que atrae a otros Pokémon."),
    5: (480, 6, "Un Pokémon de carácter intenso y una cola ardiente."),
    37: (380, 8, "Sus seis colas y su cálido pelaje lo hacen inconfundible."),
    54: (280, 10, "Su aspecto distraído esconde sorprendentes poderes."),
    60: (250, 9, "Un nadador ágil con una espiral característica en el vientre."),
    26: (550, 4, "Almacena electricidad en sus mejillas y la descarga con fuerza."),
    92: (330, 7, "Flota entre la niebla envuelto en una nube de gas."),
    52: (270, 11, "Curioso y nocturno, siente fascinación por los objetos brillantes."),
    143: (700, 2, "Un gigante tranquilo que disfruta comer y dormir a sus anchas."),
}

# Algunos agotados extra para demostrar el caso "sin stock".
AGOTADOS = {13, 42, 66, 89}


def obtener_json(url: str) -> dict:
    CACHE.mkdir(exist_ok=True)
    archivo = CACHE / (url.replace(API, "").strip("/").replace("/", "_") + ".json")
    if archivo.exists():
        return json.loads(archivo.read_text(encoding="utf-8"))
    for intento in range(4):
        try:
            peticion = urllib.request.Request(url, headers={"User-Agent": "PokeTienda-semilla/1.0"})
            with urllib.request.urlopen(peticion, timeout=30) as respuesta:
                datos = json.loads(respuesta.read().decode("utf-8"))
            archivo.write_text(json.dumps(datos), encoding="utf-8")
            return datos
        except Exception:  # noqa: BLE001 - reintento sencillo
            if intento == 3:
                raise
            time.sleep(2 * (intento + 1))
    raise RuntimeError(url)


def descripcion_es(especie: dict) -> str:
    textos = [e["flavor_text"] for e in especie["flavor_text_entries"] if e["language"]["name"] == "es"]
    if not textos:
        return "Un Pokémon listo para unirse a tu equipo."
    texto = " ".join(textos[-1].replace("\f", " ").replace("\n", " ").replace("\u00ad", "").split())
    if len(texto) <= 240:
        return texto
    corte = texto[:240]
    return corte[: corte.rfind(".") + 1] if "." in corte else corte[:237].rstrip() + "..."


def precio_por_estadisticas(total: int) -> int:
    return max(150, round(total * 0.9 / 10) * 10)


def stock_para(pokedex: int) -> int:
    if pokedex in AGOTADOS:
        return 0
    return 2 + (pokedex * 7) % 13  # determinista: 2..14


def sql_texto(valor: str) -> str:
    return "'" + valor.replace("'", "''") + "'"


def main() -> None:
    descargar = "--imagenes" in sys.argv
    pokemons = []
    for pokedex in IDS:
        datos = obtener_json(f"{API}/pokemon/{pokedex}")
        especie = obtener_json(f"{API}/pokemon-species/{pokedex}")
        nombre = next((n["name"] for n in especie["names"] if n["language"]["name"] == "es"), datos["name"].title())
        tipos = [TIPOS_ES[t["type"]["name"]] for t in sorted(datos["types"], key=lambda t: t["slot"])]
        total = sum(s["base_stat"] for s in datos["stats"])
        precio, stock, descripcion = ORIGINALES.get(
            pokedex, (precio_por_estadisticas(total), stock_para(pokedex), descripcion_es(especie))
        )
        pokemons.append({
            "id": pokedex, "nombre": nombre, "tipos": tipos, "precio": precio, "stock": stock,
            "ilustracion": datos["name"], "imagen": f"/images/pokemon/{pokedex}.png", "descripcion": descripcion,
        })
        if descargar:
            destino = CARPETA_IMAGENES / f"{pokedex}.png"
            if not destino.exists():
                urllib.request.urlretrieve(ARTE.format(id=pokedex), destino)
        print(f"#{pokedex:>3} {nombre:<12} {'/'.join(tipos):<20} {precio:>4} cr  stock {stock}")

    categorias = sorted({t for p in pokemons for t in p["tipos"]}, key=lambda t: list(TIPOS_ES.values()).index(t))

    lineas = [
        "-- =====================================================================",
        "-- PokeTienda — Datos iniciales de prueba",
        "-- Generado por Backend/scripts/generar_semilla.py a partir de PokéAPI.",
        "-- Precios y existencias son ficticios (créditos virtuales, no dinero real).",
        "-- =====================================================================",
        "",
        "BEGIN;",
        "",
        "-- Categorías: tipos Pokémon",
        "INSERT INTO categories (name, color) VALUES",
        ",\n".join(f"  ({sql_texto(c)}, {sql_texto(COLORES_TIPO[c])})" for c in categorias) + ";",
        "",
        f"-- Catálogo: {len(pokemons)} Pokémon",
        "INSERT INTO products (id, name, price, stock, illustration, image, description,",
        "                      sprite_front, sprite_back, sprite_shiny, cry) VALUES",
        ",\n".join(
            f"  ({p['id']}, {sql_texto(p['nombre'])}, {p['precio']}, {p['stock']}, "
            f"{sql_texto(p['ilustracion'])}, {sql_texto(p['imagen'])}, {sql_texto(p['descripcion'])},\n"
            f"   '/images/pokemon/animados/{p['id']}.gif', '/images/pokemon/animados/espalda/{p['id']}.gif', "
            f"'/images/pokemon/animados/shiny/{p['id']}.gif', '/sonidos/gritos/{p['id']}.ogg')"
            for p in pokemons
        ) + ";",
        "",
        "-- Relación Pokémon ↔ tipos (position 1 = tipo principal)",
        "INSERT INTO product_categories (product_id, category_id, position)",
        "SELECT v.product_id, c.id, v.position FROM (VALUES",
        ",\n".join(
            f"  ({p['id']}, {sql_texto(t)}, {i})" for p in pokemons for i, t in enumerate(p["tipos"], start=1)
        ),
        ") AS v(product_id, category_name, position)",
        "JOIN categories c ON c.name = v.category_name;",
        "",
        "-- Cuentas de demostración (contraseñas ficticias, se guardan con bcrypt vía pgcrypto)",
        "INSERT INTO users (username, password_hash, full_name, age, email, role, credits) VALUES",
        "  ('admin', crypt('admin123', gen_salt('bf', 10)), 'Prof. Oak', 50, 'admin@poketienda.edu', 'admin', 5000),",
        "  ('ash', crypt('pikachu123', gen_salt('bf', 10)), 'Ash Ketchum', 18, 'ash@poketienda.edu', 'cliente', 1500),",
        "  ('misty', crypt('misty1234', gen_salt('bf', 10)), 'Misty Waterflower', 17, 'misty@poketienda.edu', 'cliente', 900);",
        "",
        "-- Pedidos de ejemplo (PED-1001 y PED-1002)",
        "INSERT INTO orders (user_id, status, total, recipient_name, phone, city, address, notes, idempotency_key, created_at)",
        "SELECT u.id, 'Entregado', 350, 'Ash Ketchum', '3001234567', 'Pueblo Paleta', 'Calle Principal #10',",
        "       'Entregar en el laboratorio del Prof. Oak', gen_random_uuid(), '2026-11-20 10:30:00-05'",
        "FROM users u WHERE u.username = 'ash';",
        "INSERT INTO orders (user_id, status, total, recipient_name, phone, city, address, notes, idempotency_key, created_at)",
        "SELECT u.id, 'En preparación', 600, 'Misty Waterflower', '3109876543', 'Ciudad Celeste', 'Gimnasio Celeste #4',",
        "       NULL, gen_random_uuid(), '2026-11-24 16:05:00-05'",
        "FROM users u WHERE u.username = 'misty';",
        "",
        "INSERT INTO order_items (order_id, product_id, product_name, product_image, unit_price, quantity) VALUES",
        "  (1001, 25, 'Pikachu', '/images/pokemon/25.png', 350, 1),",
        "  (1002, 7, 'Squirtle', '/images/pokemon/7.png', 300, 2);",
        "",
        "-- Inventario personal coherente con los pedidos anteriores",
        "INSERT INTO user_pokemon (user_id, product_id, quantity, last_purchase_at)",
        "SELECT u.id, 25, 1, '2026-11-20 10:30:00-05' FROM users u WHERE u.username = 'ash';",
        "INSERT INTO user_pokemon (user_id, product_id, quantity, last_purchase_at)",
        "SELECT u.id, 7, 2, '2026-11-24 16:05:00-05' FROM users u WHERE u.username = 'misty';",
        "",
        "COMMIT;",
        "",
    ]
    SALIDA_SQL.write_text("\n".join(lineas), encoding="utf-8", newline="\n")
    print(f"\n{len(pokemons)} Pokémon y {len(categorias)} categorías -> {SALIDA_SQL}")


if __name__ == "__main__":
    main()
