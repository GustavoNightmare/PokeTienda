"""Pruebas de seguridad, validaciones y casos límite de la API.

Complementan test_api.py. Se ejecutan contra la API en marcha:
    docker compose exec backend pytest -q
"""

import os
import uuid
from datetime import UTC, datetime, timedelta

import httpx
import jwt
import pytest

from tests.test_api import API, ENTREGA, comprar, login, nuevo_cliente, nuevo_pokemon

SECRETO = os.environ.get("JWT_SECRET", "")
# Para firmar tokens "válidos pero vencidos" la prueba necesita conocer el secreto real.
requiere_secreto = pytest.mark.skipif(
    not SECRETO, reason="Define JWT_SECRET en .env para probar tokens vencidos firmados con la clave real."
)


@pytest.fixture(scope="module")
def cliente():
    with httpx.Client(base_url=API, timeout=20) as c:
        yield c


@pytest.fixture(scope="module")
def admin(cliente):
    return login(cliente, "admin", "admin123")


@pytest.fixture(scope="module")
def ash(cliente):
    return login(cliente, "ash", "pikachu123")


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def registro(**cambios):
    sufijo = uuid.uuid4().hex[:8]
    datos = {
        "usuario": f"val_{sufijo}", "contrasena": "clave-segura-1", "nombre": "Entrenador Válido",
        "correo": f"val_{sufijo}@poketienda.edu", "edad": 20,
    }
    datos.update(cambios)
    return {k: v for k, v in datos.items() if v is not ...}


# ---------------------------------------------------------------- JWT

class TestJWT:
    def test_token_alterado(self, cliente, ash):
        token = ash["Authorization"].split()[1]
        cabecera, cuerpo, firma = token.split(".")
        alterado = f"{cabecera}.{cuerpo}.{firma[:-3]}abc"
        r = cliente.get("/api/auth/perfil", headers=bearer(alterado))
        assert r.status_code == 401
        assert "no es válida" in r.json()["detail"]

    def test_token_firmado_con_otra_clave(self, cliente):
        falso = jwt.encode({"sub": "2", "exp": datetime.now(UTC) + timedelta(hours=1)}, "una-clave-distinta-pero-larga-de-32-bytes-o-mas", algorithm="HS256")
        assert cliente.get("/api/usuarios", headers=bearer(falso)).status_code == 401

    def test_token_sin_firma_alg_none(self, cliente):
        falso = jwt.encode({"sub": "2", "exp": datetime.now(UTC) + timedelta(hours=1)}, None, algorithm="none")
        assert cliente.get("/api/usuarios", headers=bearer(falso)).status_code == 401

    @requiere_secreto
    def test_token_expirado(self, cliente):
        viejo = jwt.encode({"sub": "1", "exp": datetime.now(UTC) - timedelta(minutes=1)}, SECRETO, algorithm="HS256")
        r = cliente.get("/api/auth/perfil", headers=bearer(viejo))
        assert r.status_code == 401
        assert r.headers.get("www-authenticate") == "Bearer"

    @requiere_secreto
    def test_token_de_usuario_inexistente(self, cliente):
        fantasma = jwt.encode({"sub": "999999", "exp": datetime.now(UTC) + timedelta(hours=1)}, SECRETO, algorithm="HS256")
        r = cliente.get("/api/auth/perfil", headers=bearer(fantasma))
        assert r.status_code == 401 and "ya no existe" in r.json()["detail"]

    def test_secreto_generado_es_largo(self):
        from app.configuracion import Configuracion
        assert len(Configuracion(jwt_secret="").jwt_secret) >= 32
        with pytest.raises(ValueError):
            Configuracion(jwt_secret="corto")

    def test_token_basura_o_esquema_incorrecto(self, cliente):
        assert cliente.get("/api/auth/perfil", headers=bearer("no-es-un-jwt")).status_code == 401
        assert cliente.get("/api/auth/perfil", headers={"Authorization": "Basic YWRtaW46YWRtaW4="}).status_code == 401

    def test_el_token_no_contiene_rol_ni_contrasena(self, ash):
        datos = jwt.decode(ash["Authorization"].split()[1], options={"verify_signature": False})
        assert set(datos) == {"sub", "iat", "exp"}

    def test_token_invalido_en_ruta_publica_tambien_es_401(self, cliente):
        # Un token roto no se ignora en silencio: el cliente debe saber que su sesión expiró.
        assert cliente.get("/api/pokemons", headers=bearer("roto")).status_code == 401


# ---------------------------------------------------------------- Autorización

class TestAutorizacion:
    @pytest.mark.parametrize("metodo,ruta,cuerpo", [
        ("post", "/api/pokemons", {}),
        ("put", "/api/pokemons/25", {}),
        ("patch", "/api/pokemons/25/stock", {"delta": 1}),
        ("patch", "/api/pokemons/25/estado", {"activo": False}),
        ("delete", "/api/pokemons/25", None),
        ("post", "/api/categorias", {"nombre": "Siniestro"}),
        ("delete", "/api/categorias/1", None),
        ("get", "/api/pedidos", None),
        ("patch", "/api/pedidos/1001/estado", {"estado": "Entregado"}),
        ("get", "/api/usuarios", None),
        ("post", "/api/usuarios/1/creditos", {"cantidad": 1000}),
    ])
    def test_cliente_no_accede_a_funciones_admin(self, cliente, ash, metodo, ruta, cuerpo):
        r = cliente.request(metodo, ruta, headers=ash, json=cuerpo)
        assert r.status_code == 403, (ruta, r.text)
        r = cliente.request(metodo, ruta, json=cuerpo)
        assert r.status_code == 401, (ruta, r.text)

    def test_cliente_no_puede_recargarse_creditos(self, cliente, ash):
        antes = cliente.get("/api/auth/perfil", headers=ash).json()["creditos"]
        assert cliente.post("/api/usuarios/1/creditos", headers=ash, json={"cantidad": 99999}).status_code == 403
        assert cliente.get("/api/auth/perfil", headers=ash).json()["creditos"] == antes

    def test_historial_aislado_por_usuario(self, cliente, ash):
        misty = login(cliente, "misty", "misty1234")
        codigos_ash = {p["codigo"] for p in cliente.get("/api/pedidos/mios", headers=ash).json()}
        codigos_misty = {p["codigo"] for p in cliente.get("/api/pedidos/mios", headers=misty).json()}
        assert "PED-1001" in codigos_ash and "PED-1002" in codigos_misty
        assert not codigos_ash & codigos_misty
        assert cliente.get("/api/pedidos/1001", headers=misty).status_code == 403

    def test_admin_ve_cualquier_pedido(self, cliente, admin):
        assert cliente.get("/api/pedidos/1002", headers=admin).status_code == 200

    def test_pokemon_inactivo_oculto_al_publico(self, cliente, admin, ash):
        p = nuevo_pokemon(cliente, admin, precio=50, stock=5)
        assert cliente.patch(f"/api/pokemons/{p['id']}/estado", headers=admin, json={"activo": False}).status_code == 200
        assert cliente.get(f"/api/pokemons/{p['id']}").status_code == 404
        assert all(x["id"] != p["id"] for x in cliente.get("/api/pokemons").json())
        assert cliente.get(f"/api/pokemons/{p['id']}", headers=admin).status_code == 200
        r = comprar(cliente, ash, [{"pokemonId": p["id"], "cantidad": 1}])
        assert r.status_code in (404, 409), r.text


# ---------------------------------------------------------------- Registro y login

class TestRegistro:
    @pytest.mark.parametrize("cambios", [
        {"usuario": "ab"},                       # muy corto
        {"usuario": "con espacio"},
        {"usuario": "x" * 31},
        {"usuario": "ñandú"},                   # solo ASCII
        {"contrasena": "1234567"},              # < 8
        {"contrasena": "        "},             # solo espacios
        {"nombre": "Ash123"},                   # números en el nombre
        {"nombre": "A"},
        {"correo": "no-es-correo"},
        {"edad": -1},
        {"edad": 121},
        {"edad": "20"},                         # texto en vez de número
        {"edad": 20.5},
        {"usuario": ...},                       # campo faltante
        {"rol": "admin"},                       # campo prohibido
        {"creditos": 999999},                   # campo prohibido
    ])
    def test_datos_invalidos_422(self, cliente, cambios):
        r = cliente.post("/api/auth/registro", json=registro(**cambios))
        assert r.status_code == 422, (cambios, r.text)
        cuerpo = r.json()
        assert isinstance(cuerpo["detail"], str) and cuerpo["errores"]

    def test_nombres_con_tildes_y_apostrofes_validos(self, cliente):
        for nombre in ("María José", "O'Connor", "Jean-Luc Picard", "Ñoño Pérez"):
            r = cliente.post("/api/auth/registro", json=registro(nombre=nombre))
            assert r.status_code == 201, (nombre, r.text)

    def test_cuenta_nueva_es_cliente_con_saldo_inicial(self, cliente):
        r = cliente.post("/api/auth/registro", json=registro())
        u = r.json()["usuario"]
        assert u["rol"] == "cliente" and u["creditos"] == 1000
        assert "contrasena" not in u and "passwordHash" not in u

    def test_correo_duplicado_sin_importar_mayusculas(self, cliente):
        datos = registro()
        assert cliente.post("/api/auth/registro", json=datos).status_code == 201
        otro = registro(correo=datos["correo"].upper())
        assert cliente.post("/api/auth/registro", json=otro).status_code == 409

    def test_login_no_distingue_mayusculas_en_usuario(self, cliente):
        assert cliente.post("/api/auth/login", json={"usuario": "ASH", "contrasena": "pikachu123"}).status_code == 200

    def test_login_usuario_inexistente_mismo_mensaje(self, cliente):
        # No revela si el usuario existe.
        r = cliente.post("/api/auth/login", json={"usuario": "noexiste_zz", "contrasena": "loquesea1"})
        assert r.status_code == 401 and r.json()["detail"] == "Usuario o contraseña incorrectos."

    def test_login_cuerpo_vacio_o_no_json(self, cliente):
        assert cliente.post("/api/auth/login", json={}).status_code == 422
        r = cliente.post("/api/auth/login", content="usuario=ash", headers={"Content-Type": "text/plain"})
        assert r.status_code == 422


# ---------------------------------------------------------------- Catálogo

class TestCatalogo:
    def test_pokemon_inexistente_404(self, cliente):
        r = cliente.get("/api/pokemons/8888")
        assert r.status_code == 404 and "no existe" in r.json()["detail"].lower()

    def test_id_no_numerico_422(self, cliente):
        assert cliente.get("/api/pokemons/pikachu").status_code == 422

    def test_busqueda_con_comodines_sql_es_literal(self, cliente):
        assert cliente.get("/api/pokemons", params={"busqueda": "%"}).json() == []
        assert cliente.get("/api/pokemons", params={"busqueda": "_"}).json() == []

    def test_busqueda_con_inyeccion_sql_no_rompe(self, cliente):
        r = cliente.get("/api/pokemons", params={"busqueda": "'; DROP TABLE products; --"})
        assert r.status_code == 200 and r.json() == []
        assert len(cliente.get("/api/pokemons").json()) >= 100

    def test_busqueda_sin_tildes_ni_mayusculas(self, cliente):
        nombres = [p["nombre"] for p in cliente.get("/api/pokemons", params={"busqueda": "PIKA"}).json()]
        assert "Pikachu" in nombres

    @pytest.mark.parametrize("orden,clave,inverso", [
        ("precio-asc", "precio", False), ("precio-desc", "precio", True), ("nombre", "nombre", False), ("numero", "id", False),
    ])
    def test_ordenamiento(self, cliente, orden, clave, inverso):
        datos = cliente.get("/api/pokemons", params={"orden": orden}).json()
        valores = [p[clave].lower() if isinstance(p[clave], str) else p[clave] for p in datos]
        assert valores == sorted(valores, reverse=inverso)

    def test_orden_invalido_422(self, cliente):
        assert cliente.get("/api/pokemons", params={"orden": "random"}).status_code == 422

    def test_solo_disponibles(self, cliente):
        datos = cliente.get("/api/pokemons", params={"soloDisponibles": True}).json()
        assert datos and all(p["stock"] > 0 for p in datos)

    def test_varios_tipos(self, cliente):
        datos = cliente.get("/api/pokemons", params=[("tipo", "Fuego"), ("tipo", "Agua")]).json()
        assert datos and all({"Fuego", "Agua"} & set(p["tipos"]) for p in datos)

    def test_conteo_de_categorias_coincide(self, cliente):
        fuego = next(c for c in cliente.get("/api/categorias").json() if c["nombre"] == "Fuego")
        assert fuego["cantidadPokemons"] == len(cliente.get("/api/pokemons", params={"tipo": "Fuego"}).json())


# ---------------------------------------------------------------- Administración de productos

class TestAdminPokemons:
    def base(self, **cambios):
        datos = {
            "id": 9000 + uuid.uuid4().int % 999, "nombre": "Validamon", "tipos": ["Normal"], "precio": 100,
            "stock": 3, "imagen": "/images/pokemon/1.png", "descripcion": "Pokémon de validación.",
        }
        datos.update(cambios)
        return datos

    @pytest.mark.parametrize("cambios", [
        {"precio": 0}, {"precio": -5}, {"precio": 10.5}, {"precio": "100"},
        {"stock": -1}, {"tipos": []}, {"tipos": ["Fuego", "Agua", "Planta"]}, {"tipos": ["Fuego", "fuego"]},
        {"nombre": "X"}, {"descripcion": "abc"}, {"imagen": "javascript:alert(1)"}, {"imagen": "sin-barra.png"},
        {"id": 0}, {"id": 10000}, {"total": 5},
    ])
    def test_crear_invalido_422(self, cliente, admin, cambios):
        r = cliente.post("/api/pokemons", headers=admin, json=self.base(**cambios))
        assert r.status_code == 422, (cambios, r.text)

    def test_tipo_inexistente_rechazado(self, cliente, admin):
        r = cliente.post("/api/pokemons", headers=admin, json=self.base(tipos=["Dragónico"]))
        assert r.status_code in (404, 409, 422), r.text

    def test_id_duplicado_409(self, cliente, admin):
        assert cliente.post("/api/pokemons", headers=admin, json=self.base(id=25)).status_code == 409

    def test_editar_inexistente_404(self, cliente, admin):
        datos = self.base()
        datos.pop("id")
        assert cliente.put("/api/pokemons/8888", headers=admin, json=datos).status_code == 404

    def test_ajuste_stock(self, cliente, admin):
        p = nuevo_pokemon(cliente, admin, stock=2)
        ruta = f"/api/pokemons/{p['id']}/stock"
        assert cliente.patch(ruta, headers=admin, json={"delta": 0}).status_code == 422
        assert cliente.patch(ruta, headers=admin, json={"delta": -3}).status_code == 409
        assert cliente.patch(ruta, headers=admin, json={"delta": 5}).json()["stock"] == 7
        assert cliente.patch(ruta, headers=admin, json={"delta": -7}).json()["stock"] == 0

    def test_eliminar_sin_historial_204(self, cliente, admin):
        p = nuevo_pokemon(cliente, admin)
        assert cliente.delete(f"/api/pokemons/{p['id']}", headers=admin).status_code == 204
        assert cliente.get(f"/api/pokemons/{p['id']}", headers=admin).status_code == 404

    def test_categoria_duplicada_e_invalida(self, cliente, admin):
        assert cliente.post("/api/categorias", headers=admin, json={"nombre": "fuego"}).status_code == 409
        assert cliente.post("/api/categorias", headers=admin, json={"nombre": "Tipo 2"}).status_code == 422
        assert cliente.put("/api/categorias/99999", headers=admin, json={"nombre": "Nadie"}).status_code == 404


# ---------------------------------------------------------------- Pedidos

class TestPedidos:
    def test_navegador_no_puede_enviar_precio_ni_total(self, cliente, admin):
        p = nuevo_pokemon(cliente, admin, precio=300)
        headers, _ = nuevo_cliente(cliente)
        r = cliente.post("/api/pedidos", headers=headers, json={
            "items": [{"pokemonId": p["id"], "cantidad": 1, "precio": 1}],
            "datosEntrega": ENTREGA, "claveIdempotencia": str(uuid.uuid4()),
        })
        assert r.status_code == 422
        r = cliente.post("/api/pedidos", headers=headers, json={
            "items": [{"pokemonId": p["id"], "cantidad": 1}], "total": 1,
            "datosEntrega": ENTREGA, "claveIdempotencia": str(uuid.uuid4()),
        })
        assert r.status_code == 422

    @pytest.mark.parametrize("cambio", [
        {"telefono": "123"}, {"telefono": "300-123-4567"}, {"nombreDestinatario": "R2D2"},
        {"direccion": "C1"}, {"ciudad": ""}, {"notas": "x" * 201},
    ])
    def test_datos_de_entrega_invalidos(self, cliente, ash, cambio):
        r = cliente.post("/api/pedidos", headers=ash, json={
            "items": [{"pokemonId": 25, "cantidad": 1}], "datosEntrega": ENTREGA | cambio,
            "claveIdempotencia": str(uuid.uuid4()),
        })
        assert r.status_code == 422, (cambio, r.text)

    def test_pedido_vacio_cantidad_excesiva_y_clave_invalida(self, cliente, ash):
        base = {"datosEntrega": ENTREGA, "claveIdempotencia": str(uuid.uuid4())}
        assert cliente.post("/api/pedidos", headers=ash, json=base | {"items": []}).status_code == 422
        assert cliente.post("/api/pedidos", headers=ash, json=base | {"items": [{"pokemonId": 25, "cantidad": 100}]}).status_code == 422
        assert cliente.post("/api/pedidos", headers=ash, json=base | {"items": [{"pokemonId": 25, "cantidad": 1}], "claveIdempotencia": "abc"}).status_code == 422

    def test_pokemon_inexistente_en_pedido_404(self, cliente, ash):
        r = comprar(cliente, ash, [{"pokemonId": 8888, "cantidad": 1}])
        assert r.status_code == 404

    def test_pokemon_agotado_409(self, cliente, ash):
        r = comprar(cliente, ash, [{"pokemonId": 94, "cantidad": 1}])  # Gengar, stock 0 en la semilla
        assert r.status_code == 409

    def test_compra_atomica_si_un_item_falla_no_cobra_nada(self, cliente, admin):
        hay = nuevo_pokemon(cliente, admin, precio=10, stock=5)
        poco = nuevo_pokemon(cliente, admin, precio=10, stock=1)
        headers, usuario = nuevo_cliente(cliente)
        r = comprar(cliente, headers, [{"pokemonId": hay["id"], "cantidad": 2}, {"pokemonId": poco["id"], "cantidad": 2}])
        assert r.status_code == 409
        assert cliente.get(f"/api/pokemons/{hay['id']}").json()["stock"] == 5
        assert cliente.get("/api/auth/perfil", headers=headers).json()["creditos"] == usuario["creditos"]
        assert cliente.get("/api/pedidos/mios", headers=headers).json() == []

    def test_saldo_exacto_permitido(self, cliente, admin):
        headers, usuario = nuevo_cliente(cliente)
        p = nuevo_pokemon(cliente, admin, precio=usuario["creditos"], stock=1)
        assert comprar(cliente, headers, [{"pokemonId": p["id"], "cantidad": 1}]).status_code == 201
        assert cliente.get("/api/auth/perfil", headers=headers).json()["creditos"] == 0

    def test_misma_clave_en_otro_usuario_no_choca(self, cliente, admin):
        p = nuevo_pokemon(cliente, admin, precio=10, stock=5)
        clave = str(uuid.uuid4())
        a, _ = nuevo_cliente(cliente)
        b, _ = nuevo_cliente(cliente)
        assert comprar(cliente, a, [{"pokemonId": p["id"], "cantidad": 1}], clave).status_code == 201
        assert comprar(cliente, b, [{"pokemonId": p["id"], "cantidad": 1}], clave).status_code == 201

    def test_estados_de_pedido(self, cliente, admin):
        ruta = "/api/pedidos/1001/estado"
        assert cliente.patch(ruta, headers=admin, json={"estado": "Enviado a Marte"}).status_code == 422
        assert cliente.patch("/api/pedidos/99999/estado", headers=admin, json={"estado": "Entregado"}).status_code == 404
        r = cliente.patch(ruta, headers=admin, json={"estado": "Entregado"})
        assert r.status_code == 200 and r.json()["estado"] == "Entregado"

    def test_pedido_inexistente_404(self, cliente, admin):
        assert cliente.get("/api/pedidos/99999", headers=admin).status_code == 404

    def test_recarga_de_creditos_validada(self, cliente, admin):
        headers, usuario = nuevo_cliente(cliente)
        ruta = f"/api/usuarios/{usuario['id']}/creditos"
        for cantidad in (0, -100, 100001, 10.5):
            assert cliente.post(ruta, headers=admin, json={"cantidad": cantidad}).status_code == 422
        assert cliente.post("/api/usuarios/999999/creditos", headers=admin, json={"cantidad": 10}).status_code == 404
        assert cliente.post(ruta, headers=admin, json={"cantidad": 250}).json()["creditos"] == usuario["creditos"] + 250


# ---------------------------------------------------------------- Mascotas (acompañantes)

class TestMascotas:
    def test_sacar_y_guardar_mascotas_con_maximo_3(self, cliente, admin):
        pokemons = [nuevo_pokemon(cliente, admin, precio=10, stock=5) for _ in range(4)]
        headers, _ = nuevo_cliente(cliente)
        assert comprar(cliente, headers, [{"pokemonId": p["id"], "cantidad": 1} for p in pokemons]).status_code == 201
        ruta = "/api/inventario/{}/acompanante"
        for p in pokemons[:3]:
            r = cliente.put(ruta.format(p["id"]), headers=headers, json={"activo": True})
            assert r.status_code == 200 and r.json()["acompanante"] is True
        # Repetir sobre uno que ya está fuera no cuenta como uno nuevo
        assert cliente.put(ruta.format(pokemons[0]["id"]), headers=headers, json={"activo": True}).status_code == 200
        r = cliente.put(ruta.format(pokemons[3]["id"]), headers=headers, json={"activo": True})
        assert r.status_code == 409 and "Pokébola" in r.json()["detail"]
        assert cliente.put(ruta.format(pokemons[0]["id"]), headers=headers, json={"activo": False}).status_code == 200
        assert cliente.put(ruta.format(pokemons[3]["id"]), headers=headers, json={"activo": True}).status_code == 200
        fuera = {i["pokemonId"] for i in cliente.get("/api/inventario", headers=headers).json() if i["acompanante"]}
        assert fuera == {p["id"] for p in pokemons[1:]}

    def test_no_se_puede_sacar_un_pokemon_que_no_es_tuyo(self, cliente, ash):
        r = cliente.put("/api/inventario/94/acompanante", headers=ash, json={"activo": True})
        assert r.status_code == 404

    def test_mascota_requiere_sesion_y_booleano(self, cliente, ash):
        assert cliente.put("/api/inventario/25/acompanante", json={"activo": True}).status_code == 401
        assert cliente.put("/api/inventario/25/acompanante", headers=ash, json={"activo": "si"}).status_code == 422
        assert cliente.put("/api/inventario/25/acompanante", headers=ash, json={}).status_code == 422


# ---------------------------------------------------------------- Infraestructura

def test_cors_permite_el_frontend(cliente):
    r = cliente.options("/api/pokemons", headers={
        "Origin": "http://localhost:4200", "Access-Control-Request-Method": "GET",
    })
    assert r.headers.get("access-control-allow-origin") == "http://localhost:4200"


def test_cors_rechaza_otro_origen(cliente):
    r = cliente.options("/api/pokemons", headers={
        "Origin": "http://sitio-malicioso.com", "Access-Control-Request-Method": "GET",
    })
    assert r.headers.get("access-control-allow-origin") is None


def test_documentacion_openapi(cliente):
    esquema = cliente.get("/api/openapi.json").json()
    assert "/api/pedidos" in esquema["paths"] and "HTTPBearer" in str(esquema["components"])
    assert cliente.get("/api/docs").status_code == 200


def test_ruta_inexistente_404_en_espanol(cliente):
    r = cliente.get("/api/no-existe")
    assert r.status_code == 404 and isinstance(r.json()["detail"], str)
