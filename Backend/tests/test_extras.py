"""Pruebas de colores por tipo, multimedia en base de datos, favoritos y reportes."""

import uuid

import httpx
import pytest

from tests.test_api import API, comprar, login, nuevo_cliente, nuevo_pokemon

GIF_MINIMO = b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;"
OGG_MINIMO = b"OggS" + b"\x00" * 60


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


def nombre_unico(prefijo="Tipo"):
    return prefijo + "".join(chr(97 + int(c, 16) % 26) for c in uuid.uuid4().hex[:6])


class TestColores:
    def test_categorias_tienen_color(self, cliente):
        fuego = next(c for c in cliente.get("/api/categorias").json() if c["nombre"] == "Fuego")
        assert fuego["color"] == "#EE8130"

    def test_pokemon_trae_colores_de_sus_tipos(self, cliente):
        bulbasaur = cliente.get("/api/pokemons/1").json()
        assert bulbasaur["tipos"] == ["Planta", "Veneno"]
        assert bulbasaur["colores"] == ["#7AC74C", "#A33EA1"]

    def test_crear_y_cambiar_color(self, cliente, admin):
        r = cliente.post("/api/categorias", headers=admin, json={"nombre": nombre_unico(), "color": "#12ab34"})
        assert r.status_code == 201 and r.json()["color"] == "#12AB34"
        cid = r.json()["id"]
        r = cliente.put(f"/api/categorias/{cid}", headers=admin, json={"nombre": r.json()["nombre"], "color": "#000000"})
        assert r.json()["color"] == "#000000"
        sin_color = cliente.post("/api/categorias", headers=admin, json={"nombre": nombre_unico()})
        assert sin_color.json()["color"] == "#A8A77A"

    @pytest.mark.parametrize("color", ["rojo", "#12345", "#GGGGGG", "123456", "#1234567"])
    def test_color_invalido(self, cliente, admin, color):
        r = cliente.post("/api/categorias", headers=admin, json={"nombre": nombre_unico(), "color": color})
        assert r.status_code == 422


class TestMultimedia:
    def test_semilla_tiene_sprites_y_grito(self, cliente):
        p = cliente.get("/api/pokemons/25").json()
        assert p["spriteFrente"] == "/images/pokemon/animados/25.gif"
        assert p["spriteEspalda"] == "/images/pokemon/animados/espalda/25.gif"
        assert p["spriteShiny"] == "/images/pokemon/animados/shiny/25.gif"
        assert p["grito"] == "/sonidos/gritos/25.ogg"

    def test_subir_gif_y_grito_y_guardarlos_en_un_pokemon_nuevo(self, cliente, admin):
        gif = cliente.post("/api/multimedia", headers=admin, files={"archivo": ("x.gif", GIF_MINIMO, "image/gif")})
        assert gif.status_code == 201, gif.text
        assert gif.json()["tipo"] == "imagen" and gif.json()["url"].startswith("/api/media/")
        grito = cliente.post("/api/multimedia", headers=admin, files={"archivo": ("x.ogg", OGG_MINIMO, "audio/ogg")})
        assert grito.json()["tipo"] == "audio" and grito.json()["url"].endswith(".ogg")
        # El archivo se sirve tal cual
        servido = cliente.get(gif.json()["url"])
        assert servido.status_code == 200 and servido.content == GIF_MINIMO

        p = nuevo_pokemon(cliente, admin)
        datos = {k: p[k] for k in ("nombre", "tipos", "precio", "stock", "imagen", "descripcion")}
        datos |= {"spriteFrente": gif.json()["url"], "spriteShiny": "", "grito": grito.json()["url"]}
        r = cliente.put(f"/api/pokemons/{p['id']}", headers=admin, json=datos)
        assert r.status_code == 200, r.text
        guardado = cliente.get(f"/api/pokemons/{p['id']}").json()
        assert guardado["spriteFrente"] == gif.json()["url"]
        assert guardado["grito"] == grito.json()["url"]
        assert guardado["spriteShiny"] is None and guardado["spriteEspalda"] is None

    def test_el_tipo_se_detecta_por_contenido_no_por_extension(self, cliente, admin):
        # Un ejecutable renombrado como .gif se rechaza
        r = cliente.post("/api/multimedia", headers=admin, files={"archivo": ("virus.gif", b"MZ\x90\x00" * 10, "image/gif")})
        assert r.status_code == 415
        r = cliente.post("/api/multimedia", headers=admin, files={"archivo": ("pagina.png", b"<script>alert(1)</script>", "image/png")})
        assert r.status_code == 415

    def test_archivo_vacio_y_demasiado_grande(self, cliente, admin):
        assert cliente.post("/api/multimedia", headers=admin, files={"archivo": ("v.gif", b"", "image/gif")}).status_code == 422
        grande = b"OggS" + b"\x00" * (1024 * 1024 + 10)
        assert cliente.post("/api/multimedia", headers=admin, files={"archivo": ("g.ogg", grande, "audio/ogg")}).status_code == 413

    def test_solo_admin_puede_subir(self, cliente, ash):
        archivos = {"archivo": ("x.gif", GIF_MINIMO, "image/gif")}
        assert cliente.post("/api/multimedia", files=archivos).status_code == 401
        assert cliente.post("/api/multimedia", headers=ash, files=archivos).status_code == 403

    def test_ruta_de_sprite_invalida(self, cliente, admin):
        p = nuevo_pokemon(cliente, admin)
        datos = {k: p[k] for k in ("nombre", "tipos", "precio", "stock", "imagen", "descripcion")}
        r = cliente.put(f"/api/pokemons/{p['id']}", headers=admin, json=datos | {"spriteFrente": "javascript:alert(1)"})
        assert r.status_code == 422


class TestFavoritos:
    def test_agregar_listar_y_quitar(self, cliente, admin):
        headers, _ = nuevo_cliente(cliente)
        assert cliente.get("/api/favoritos", headers=headers).json() == []
        assert cliente.put("/api/favoritos/25", headers=headers).status_code == 204
        assert cliente.put("/api/favoritos/4", headers=headers).status_code == 204
        assert cliente.put("/api/favoritos/25", headers=headers).status_code == 204  # repetir no duplica
        ids = [p["id"] for p in cliente.get("/api/favoritos", headers=headers).json()]
        assert ids == [4, 25]  # el más reciente primero
        assert cliente.delete("/api/favoritos/25", headers=headers).status_code == 204
        assert cliente.delete("/api/favoritos/25", headers=headers).status_code == 204  # idempotente
        assert [p["id"] for p in cliente.get("/api/favoritos", headers=headers).json()] == [4]

    def test_favoritos_son_personales(self, cliente):
        a, _ = nuevo_cliente(cliente)
        b, _ = nuevo_cliente(cliente)
        cliente.put("/api/favoritos/7", headers=a)
        assert cliente.get("/api/favoritos", headers=b).json() == []

    def test_pokemon_inexistente_o_deshabilitado(self, cliente, admin):
        headers, _ = nuevo_cliente(cliente)
        assert cliente.put("/api/favoritos/8888", headers=headers).status_code == 404
        p = nuevo_pokemon(cliente, admin)
        assert cliente.put(f"/api/favoritos/{p['id']}", headers=headers).status_code == 204
        cliente.patch(f"/api/pokemons/{p['id']}/estado", headers=admin, json={"activo": False})
        assert cliente.get("/api/favoritos", headers=headers).json() == []  # no se muestran los retirados
        assert cliente.put(f"/api/favoritos/{p['id']}", headers=headers).status_code == 404

    def test_requiere_sesion(self, cliente):
        assert cliente.get("/api/favoritos").status_code == 401
        assert cliente.put("/api/favoritos/25").status_code == 401
        assert cliente.delete("/api/favoritos/25").status_code == 401


class TestReporteVentas:
    def test_solo_admin(self, cliente, ash):
        assert cliente.get("/api/reportes/ventas").status_code == 401
        assert cliente.get("/api/reportes/ventas", headers=ash).status_code == 403

    @pytest.mark.parametrize("dias", [0, -5, 366, "muchos"])
    def test_dias_invalidos(self, cliente, admin, dias):
        assert cliente.get("/api/reportes/ventas", headers=admin, params={"dias": dias}).status_code == 422

    def test_estructura_y_coherencia(self, cliente, admin):
        r = cliente.get("/api/reportes/ventas", headers=admin, params={"dias": 7}).json()
        assert r["dias"] == 7 and len(r["porDia"]) == 7
        assert r["porDia"][-1]["fecha"] == r["hasta"] and r["porDia"][0]["fecha"] == r["desde"]
        resumen = r["resumen"]
        assert sum(d["ingresos"] for d in r["porDia"]) == resumen["ingresos"]
        assert sum(d["pedidos"] for d in r["porDia"]) == resumen["pedidos"]
        assert sum(d["unidades"] for d in r["porDia"]) == resumen["unidades"]
        assert sum(t["ingresos"] for t in r["porTipo"]) == resumen["ingresos"]
        assert sum(e["pedidos"] for e in r["porEstado"]) == resumen["pedidos"]
        if resumen["pedidos"]:
            assert resumen["ticketPromedio"] == resumen["ingresos"] // resumen["pedidos"]
        assert len(r["topPokemons"]) <= 5
        assert all(p["stock"] <= 2 for p in r["stockBajo"])

    def test_una_compra_de_hoy_aparece_en_el_reporte(self, cliente, admin):
        antes = cliente.get("/api/reportes/ventas", headers=admin, params={"dias": 1}).json()
        p = nuevo_pokemon(cliente, admin, precio=1, stock=80)
        headers, _ = nuevo_cliente(cliente)
        assert comprar(cliente, headers, [{"pokemonId": p["id"], "cantidad": 60}]).status_code == 201
        despues = cliente.get("/api/reportes/ventas", headers=admin, params={"dias": 1}).json()
        assert despues["resumen"]["ingresos"] == antes["resumen"]["ingresos"] + 60
        assert despues["resumen"]["pedidos"] == antes["resumen"]["pedidos"] + 1
        assert despues["porDia"][0]["unidades"] == antes["porDia"][0]["unidades"] + 60
        assert despues["topPokemons"][0]["pokemonId"] == p["id"] and despues["topPokemons"][0]["unidades"] == 60
