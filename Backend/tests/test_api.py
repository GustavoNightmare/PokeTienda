"""Pruebas de integración contra la API en ejecución (con la base de datos de la semilla).

Con Docker:   docker compose exec backend pytest -q
Sin Docker:   API_URL=http://localhost:8000 pytest -q

Las pruebas crean usuarios y Pokémon propios con nombres aleatorios, así que
pueden ejecutarse varias veces sin reiniciar la base de datos.
"""

import os
import uuid
from concurrent.futures import ThreadPoolExecutor

import httpx
import pytest

API = os.environ.get("API_URL", "http://localhost:8000")
ENTREGA = {
    "nombreDestinatario": "Ash Ketchum",
    "telefono": "3001234567",
    "ciudad": "Pueblo Paleta",
    "direccion": "Calle Principal #10",
    "notas": "",
}


@pytest.fixture(scope="session")
def cliente():
    with httpx.Client(base_url=API, timeout=20) as c:
        yield c


def login(cliente, usuario, contrasena):
    r = cliente.post("/api/auth/login", json={"usuario": usuario, "contrasena": contrasena})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.fixture(scope="session")
def admin(cliente):
    return login(cliente, "admin", "admin123")


def nuevo_cliente(cliente):
    sufijo = uuid.uuid4().hex[:8]
    r = cliente.post("/api/auth/registro", json={
        "usuario": f"prueba_{sufijo}", "contrasena": "clave-segura-1", "nombre": "Entrenador Prueba",
        "correo": f"prueba_{sufijo}@poketienda.edu", "edad": 20,
    })
    assert r.status_code == 201, r.text
    datos = r.json()
    return {"Authorization": f"Bearer {datos['token']}"}, datos["usuario"]


def nuevo_pokemon(cliente, admin, precio=100, stock=5):
    pid = 9000 + uuid.uuid4().int % 999
    while cliente.get(f"/api/pokemons/{pid}", headers=admin).status_code == 200:
        pid = 9000 + uuid.uuid4().int % 999
    r = cliente.post("/api/pokemons", headers=admin, json={
        "id": pid, "nombre": f"Pruebamon {pid}", "tipos": ["Normal"], "precio": precio, "stock": stock,
        "imagen": "/images/pokemon/133.png", "descripcion": "Pokémon creado por las pruebas.",
    })
    assert r.status_code == 201, r.text
    return r.json()


def comprar(cliente, headers, items, clave=None):
    return cliente.post("/api/pedidos", headers=headers, json={
        "items": items, "datosEntrega": ENTREGA, "claveIdempotencia": clave or str(uuid.uuid4()),
    })


def test_salud(cliente):
    assert cliente.get("/api/salud").json()["estado"] == "ok"


def test_catalogo_semilla(cliente):
    datos = cliente.get("/api/pokemons").json()
    assert len(datos) >= 100
    assert any(p["stock"] == 0 for p in datos)
    pikachu = cliente.get("/api/pokemons/25").json()
    assert pikachu["nombre"] == "Pikachu" and pikachu["tipos"] == ["Eléctrico"]


def test_filtros(cliente):
    fuego = cliente.get("/api/pokemons", params={"tipo": "Fuego", "precioMax": 400}).json()
    assert fuego and all("Fuego" in p["tipos"] and p["precio"] <= 400 for p in fuego)
    assert cliente.get("/api/pokemons", params={"busqueda": "#25"}).json()[0]["id"] == 25
    assert cliente.get("/api/pokemons", params={"precioMin": 500, "precioMax": 100}).status_code == 422


def test_login_incorrecto(cliente):
    r = cliente.post("/api/auth/login", json={"usuario": "ash", "contrasena": "mala"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Usuario o contraseña incorrectos."


def test_registro_no_permite_rol(cliente):
    r = cliente.post("/api/auth/registro", json={
        "usuario": "hacker1", "contrasena": "12345678", "nombre": "Hacker", "correo": "h@x.com", "edad": 20,
        "rol": "admin",
    })
    assert r.status_code == 422


def test_registro_duplicado(cliente):
    r = cliente.post("/api/auth/registro", json={
        "usuario": "ASH", "contrasena": "12345678", "nombre": "Otro Ash", "correo": "otro@x.com", "edad": 20,
    })
    assert r.status_code == 409


def test_rutas_protegidas(cliente):
    assert cliente.get("/api/inventario").status_code == 401
    assert cliente.get("/api/pedidos/mios").status_code == 401
    ash = login(cliente, "ash", "pikachu123")
    assert cliente.get("/api/pedidos", headers=ash).status_code == 403
    assert cliente.post("/api/categorias", headers=ash, json={"nombre": "Prueba"}).status_code == 403
    assert cliente.get("/api/pokemons", params={"incluirInactivos": True}, headers=ash).status_code == 403
    # PED-1002 es de Misty
    assert cliente.get("/api/pedidos/1002", headers=ash).status_code == 403


def test_compra_completa_e_idempotencia(cliente, admin):
    pokemon = nuevo_pokemon(cliente, admin, precio=120, stock=5)
    headers, usuario = nuevo_cliente(cliente)
    clave = str(uuid.uuid4())

    r = comprar(cliente, headers, [{"pokemonId": pokemon["id"], "cantidad": 2}], clave)
    assert r.status_code == 201, r.text
    pedido = r.json()
    assert pedido["total"] == 240 and pedido["detalles"][0]["precioUnitario"] == 120

    # Reintento con la misma clave: no cobra ni descuenta de nuevo.
    r2 = comprar(cliente, headers, [{"pokemonId": pokemon["id"], "cantidad": 2}], clave)
    assert r2.status_code == 200 and r2.json()["id"] == pedido["id"]

    perfil = cliente.get("/api/auth/perfil", headers=headers).json()
    assert perfil["creditos"] == usuario["creditos"] - 240
    assert cliente.get(f"/api/pokemons/{pokemon['id']}").json()["stock"] == 3
    inventario = cliente.get("/api/inventario", headers=headers).json()
    assert inventario[0]["pokemonId"] == pokemon["id"]
    assert inventario[0]["cantidad"] == 2

    # El precio del pedido se conserva aunque cambie el catálogo.
    cambios = {k: pokemon[k] for k in ("nombre", "tipos", "stock", "imagen", "descripcion")} | {"precio": 999}
    assert cliente.put(f"/api/pokemons/{pokemon['id']}", headers=admin, json=cambios).status_code == 200
    guardado = cliente.get(f"/api/pedidos/{pedido['id']}", headers=headers).json()
    assert guardado["detalles"][0]["precioUnitario"] == 120

    # Con historial no se puede borrar: 409
    assert cliente.delete(f"/api/pokemons/{pokemon['id']}", headers=admin).status_code == 409


def test_sin_stock_y_saldo_insuficiente(cliente, admin):
    barato = nuevo_pokemon(cliente, admin, precio=10, stock=1)
    caro = nuevo_pokemon(cliente, admin, precio=5000, stock=3)
    headers, _ = nuevo_cliente(cliente)

    r = comprar(cliente, headers, [{"pokemonId": barato["id"], "cantidad": 2}])
    assert r.status_code == 409 and "stock" in r.json()["detail"]

    r = comprar(cliente, headers, [{"pokemonId": caro["id"], "cantidad": 1}])
    assert r.status_code == 409 and "Saldo insuficiente" in r.json()["detail"]

    # Nada cambió tras los rechazos
    assert cliente.get(f"/api/pokemons/{caro['id']}").json()["stock"] == 3
    assert cliente.get("/api/inventario", headers=headers).json() == []


def test_cantidades_invalidas(cliente, admin):
    pokemon = nuevo_pokemon(cliente, admin)
    headers, _ = nuevo_cliente(cliente)
    for cantidad in (0, -1, 1.5, "2"):
        r = comprar(cliente, headers, [{"pokemonId": pokemon["id"], "cantidad": cantidad}])
        assert r.status_code == 422, cantidad
    r = comprar(cliente, headers, [{"pokemonId": pokemon["id"], "cantidad": 1}, {"pokemonId": pokemon["id"], "cantidad": 1}])
    assert r.status_code == 422


def test_compras_concurrentes_no_dejan_stock_negativo(cliente, admin):
    pokemon = nuevo_pokemon(cliente, admin, precio=10, stock=3)
    compradores = [nuevo_cliente(cliente)[0] for _ in range(6)]

    def intentar(headers):
        with httpx.Client(base_url=API, timeout=20) as c:
            return comprar(c, headers, [{"pokemonId": pokemon["id"], "cantidad": 1}]).status_code

    with ThreadPoolExecutor(max_workers=6) as pool:
        codigos = list(pool.map(intentar, compradores))
    assert codigos.count(201) == 3 and codigos.count(409) == 3
    assert cliente.get(f"/api/pokemons/{pokemon['id']}").json()["stock"] == 0


def test_crud_categorias(cliente, admin):
    nombre = "Prueba" + "".join(chr(97 + int(c, 16) % 26) for c in uuid.uuid4().hex[:6])
    r = cliente.post("/api/categorias", headers=admin, json={"nombre": nombre})
    assert r.status_code == 201, r.text
    cid = r.json()["id"]
    assert cliente.put(f"/api/categorias/{cid}", headers=admin, json={"nombre": nombre + "x"}).status_code == 200
    assert cliente.delete(f"/api/categorias/{cid}", headers=admin).status_code == 204
    assert cliente.get(f"/api/categorias/{cid}").status_code == 404
    normal = next(c for c in cliente.get("/api/categorias").json() if c["nombre"] == "Normal")
    assert cliente.delete(f"/api/categorias/{normal['id']}", headers=admin).status_code == 409
