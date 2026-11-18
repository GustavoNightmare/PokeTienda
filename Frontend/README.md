# PokeTienda — Frontend

Proyecto académico en **Angular 22 + TypeScript**. Primera etapa: catálogo público con datos simulados. Diseño **Ruta verde / Oliva**, elegido por el estudiante mediante Impeccable.

## Requisitos y ejecución

- Node.js **22.22.3+** de la rama 22, **24.15.0+** de la rama 24, o **26+**, según los requisitos de Angular 22.
- npm; usar la versión indicada en `package.json` si se dispone de ella.

Desde esta carpeta:

```powershell
npm ci
npm start
```

Abrir **http://localhost:4200/catalogo**. No requiere backend, PostgreSQL ni variables de entorno en esta etapa.

```powershell
npm run build
npm test -- --watch=false
```

La compilación se genera en `dist/Frontend/`. Para desplegar, el servidor debe redirigir las rutas de la SPA a `index.html`.

Nota: la compilación actual muestra una advertencia no bloqueante porque el CSS del catálogo (6,73 kB) supera el presupuesto preventivo de 4 kB; está por debajo del límite de error de 8 kB. No se modificaron esos presupuestos para ocultarla.

## Funcionalidades actuales

- Catálogo de seis Pokémon con ilustración, número, tipos, precio en créditos y stock.
- Búsqueda inmediata por nombre o número, por ejemplo `pikachu`, `1` o `#0001`; ignora mayúsculas y acentos.
- Filtros por tipos (coincidir con cualquiera de los seleccionados), precio mínimo/máximo inclusivo y disponibilidad. Pulsar **Aplicar filtros** para confirmar los campos del panel.
- Validación: precios enteros no negativos y seguros; mínimo no superior al máximo. Los límites vacíos no restringen el rango.
- Orden por destacados, número, nombre o precio.
- Limpieza de búsqueda y filtros, estados de carga, error y sin resultados.
- Filtros plegables en móvil, navegación por teclado y anuncios de resultados accesibles.
- Al pie del catálogo, **Probar estados de la interfaz** permite recargar y simular un error; **Volver a intentar** restaura la consulta.

## Organización

Se conserva la estructura del estudiante: componentes dentro de `src/app`, contratos en `interfaces` y servicios en `servicios`.

- `barra-navegacion`: identidad, enlace al catálogo y accesos futuros.
- `lista-pokemons`: interacción, formulario y presentación del catálogo.
- `interfaces/pokemon.ts`: contrato `Pokemon` y tipos disponibles.
- `servicios/traer-pokemons.ts`: consulta asíncrona simulada; al integrar el backend, reemplazar su implementación por HTTP manteniendo el contrato.
- `app.routes.ts`: `/catalogo`; raíz y rutas no reconocidas redirigen allí.
- `src/styles.css`: paleta Oliva, tipografía y estilos compartidos.

## Datos de prueba y supuestos

| Pokémon | Precio (créditos) | Stock |
| --- | ---: | ---: |
| Pikachu | 350 | 12 |
| Bulbasaur | 300 | 8 |
| Charmander | 320 | 5 |
| Squirtle | 300 | 9 |
| Gengar | 650 | 0 |
| Eevee | 400 | 6 |

Precios y existencias ficticios, sin dinero real. La consulta tarda aproximadamente 400 ms para demostrar el estado de carga. No hay persistencia ni autenticación; no se asigna un saldo al visitante. Recargar restaura los datos originales.

Las imágenes oficiales en `public/images/pokemon/` se obtuvieron del campo `sprites.other["official-artwork"].front_default` de PokeAPI y se sirven localmente. Los endpoints y URLs de origen están en `public/images/pokemon/FUENTES.md`. Pokémon y sus imágenes pertenecen a sus respectivos titulares. Los dibujos del primer boceto ya no se utilizan en el catálogo.

Nunito se sirve localmente desde `public/fonts/nunito-latin.woff2`, obtenida de Google Fonts (`fonts.gstatic.com/s/nunito/v32/XRXV3I6Li01BKofINeaB.woff2`), bajo licencia SIL Open Font License incluida en `public/fonts/OFL-Nunito.txt`.

## Pendiente

Detalle del Pokémon, registro/inicio de sesión, carrito, compras, historial, inventario y administración. Los botones de compra, sesión y carrito están deshabilitados y claramente identificados; no aparentan flujos implementados.

La segunda entrega incorporará API REST propia, PostgreSQL, autenticación y validaciones definitivas de saldo, stock y permisos. El enunciado y alcance completo están en `../CONTEXTO.md`.
