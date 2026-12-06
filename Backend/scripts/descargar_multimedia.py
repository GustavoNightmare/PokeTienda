"""Descarga sprites animados y gritos de los Pokémon de la semilla (solo librería estándar).

Uso (requiere internet, una sola vez):
    python Backend/scripts/descargar_multimedia.py

Guarda los archivos en Frontend/public para que la tienda funcione sin internet:
    images/pokemon/animados/{id}.gif          sprite animado de frente (estilo Pokémon Showdown)
    images/pokemon/animados/espalda/{id}.gif  sprite animado de espaldas
    images/pokemon/animados/shiny/{id}.gif    variante shiny animada
    sonidos/gritos/{id}.ogg                   grito del Pokémon

Fuentes: repositorios públicos de PokeAPI (github.com/PokeAPI/sprites y github.com/PokeAPI/cries).
"""

from __future__ import annotations

import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
PUBLICO = RAIZ / "Frontend" / "public"
SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown"
GRITOS = "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest"
GRITOS_CLASICOS = "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/legacy"

# Los mismos Pokémon que la semilla (Backend/scripts/generar_semilla.py).
IDS = list(range(1, 101)) + [133, 143]

RECURSOS = {
    "images/pokemon/animados/{id}.gif": SPRITES + "/{id}.gif",
    "images/pokemon/animados/espalda/{id}.gif": SPRITES + "/back/{id}.gif",
    "images/pokemon/animados/shiny/{id}.gif": SPRITES + "/shiny/{id}.gif",
    "sonidos/gritos/{id}.ogg": GRITOS + "/{id}.ogg",
}


def es_ogg_invalido(destino: Path) -> bool:
    # Algunos gritos "latest" (p. ej. Pikachu) son MP3 con extensión .ogg; Safari y nginx los sirven mal.
    return destino.suffix == ".ogg" and destino.exists() and destino.read_bytes()[:4] != b"OggS"


def descargar(tarea: tuple[str, Path]) -> str:
    url, destino = tarea
    if es_ogg_invalido(destino):
        destino.unlink()
        url = url.replace(GRITOS, GRITOS_CLASICOS)
    if destino.exists() and destino.stat().st_size > 0:
        return "ok"
    destino.parent.mkdir(parents=True, exist_ok=True)
    for intento in range(4):
        try:
            peticion = urllib.request.Request(url, headers={"User-Agent": "PokeTienda-multimedia/1.0"})
            with urllib.request.urlopen(peticion, timeout=30) as respuesta:
                destino.write_bytes(respuesta.read())
            return "nuevo"
        except Exception as error:  # noqa: BLE001 - reintento sencillo
            if intento == 3:
                return f"error {url}: {error}"
            time.sleep(2 * (intento + 1))
    return "error"


def main() -> None:
    tareas = [
        (url.format(id=pokedex), PUBLICO / ruta.format(id=pokedex))
        for ruta, url in RECURSOS.items()
        for pokedex in IDS
    ]
    with ThreadPoolExecutor(max_workers=12) as pool:
        resultados = list(pool.map(descargar, tareas))
    errores = [r for r in resultados if r.startswith("error")]
    print(f"{len(tareas) - len(errores)}/{len(tareas)} archivos listos ({resultados.count('nuevo')} descargados ahora).")
    for error in errores:
        print(error)
    sys.exit(1 if errores else 0)


if __name__ == "__main__":
    main()
