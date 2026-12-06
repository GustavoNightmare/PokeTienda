# Imágenes del catálogo

Imágenes originales obtenidas del campo `sprites.other["official-artwork"].front_default` de PokeAPI. Se conservan localmente, sin redibujarlas ni alterar sus colores. No son imágenes generadas por IA.

Archivos: `{número de Pokédex}.png` para los Pokémon #1 a #100, #133 (Eevee) y #143 (Snorlax), los mismos 102 Pokémon de la semilla de la base de datos (`Backend/db/02_semilla.sql`).

- Endpoint de referencia de cada Pokémon: `https://pokeapi.co/api/v2/pokemon/{id}`
- URL de origen de cada imagen: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{id}.png`
- Las 16 imágenes iniciales (1–5, 7, 25, 26, 37, 52, 54, 60, 92, 94, 133, 143) conservan su procedencia como metadatos PNG. Las demás se descargaron con `python Backend/scripts/generar_semilla.py --imagenes`.

## Sprites animados y gritos

- `animados/{id}.gif`, `animados/espalda/{id}.gif` y `animados/shiny/{id}.gif`: sprites animados de `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/` (estilo Pokémon Showdown).
- `public/sonidos/gritos/{id}.ogg`: gritos de `https://github.com/PokeAPI/cries` (`cries/pokemon/latest`; para Pikachu se usa `legacy`, porque el archivo "latest" es un MP3 con extensión .ogg).
- Se descargan con `python Backend/scripts/descargar_multimedia.py`.

Pokémon y sus imágenes pertenecen a sus respectivos titulares. PokeAPI distribuye referencias de estos recursos y no convierte sus derechos en una licencia propia del proyecto. Uso en este proyecto académico, sin afirmar afiliación oficial.
