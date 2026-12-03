---
name: PokeTienda
description: Ruta verde / Oliva, catálogo académico en español con créditos virtuales.
colors:
  canvas: "#f5f6ed"
  surface: "#fefff9"
  header: "#59683e"
  on-header: "#fff"
  muted-on-header: "#f0f2db"
  text: "#303c27"
  muted: "#576247"
  action: "#e4d79d"
  on-action: "#3a3e23"
  action-hover: "#d8c984"
  focus: "#536533"
  control-border: "#7d8867"
  divider: "#dadfcb"
  contour: "#e5eacf"
  disabled: "#e8ebdd"
  on-disabled: "#60684e"
  error: "#98432f"
typography:
  headline:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 2.5vw, 2.25rem)"
    fontWeight: 900
    lineHeight: 1.15
    letterSpacing: "-.025em"
  title:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 900
  body:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
  label:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontSize: ".875rem"
    fontWeight: 900
  button:
    fontFamily: "Nunito, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 800
rounded:
  type: "3px"
  field: "4px"
  control: "5px"
  panel: "9px"
spacing:
  "8": "8px"
  "10": "10px"
  "12": "12px"
  "16": "16px"
  "18": "18px"
  "20": "20px"
  "24": "24px"
  "32": "32px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.disabled}"
  button-disabled:
    backgroundColor: "{colors.disabled}"
    textColor: "{colors.on-disabled}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "46px"
  navigation:
    backgroundColor: "{colors.header}"
    textColor: "{colors.on-header}"
  type-chip:
    backgroundColor: "#e3edcf"
    textColor: "{colors.text}"
    rounded: "{rounded.type}"
    padding: "3px 7px"
  product-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "12px 16px 16px"
---

# Design System: PokeTienda

## Overview

**Creative North Star: "Ruta verde / Oliva"**

Una colección cálida y sobria: verde terroso, fondos con matiz vegetal y acciones amarillo salvia. Nunito aporta cercanía; las imágenes oficiales obtenidas de PokeAPI y sus contornos orgánicos discretos conservan la temática Pokémon sin convertir la interfaz en decoración.

El sistema documenta el catálogo público implementado, con datos simulados y créditos virtuales. No describe una tienda transaccional, un backend ni un modo oscuro.

**Key Characteristics:**
- Oliva estructural y superficies claras.
- Tipografía redondeada con títulos de peso alto.
- Contornos orgánicos detrás del arte oficial de cada Pokémon.
- Bordes suaves, estados explícitos y profundidad plana.

## Colors

### Primary

Oliva terroso (`header`) ancla la navegación; `focus` identifica el foco y las casillas seleccionadas. Amarillo salvia (`action`, `on-action`, `action-hover`) distingue las acciones disponibles.

### Secondary

Los colores de tipo e ilustración se mantienen independientes de la paleta Oliva. Las etiquetas usan fondos pastel por Pokémon; los contornos acompañan esos tonos. Sus variantes están definidas en el CSS del catálogo, no son acentos globales.

### Neutral

`canvas` es el fondo vegetal claro; `surface`, la tarjeta casi blanca. `text` y `muted` separan contenido principal y ayuda. `control-border` delimita campos; `divider` separa tarjetas y bloques. `contour` es el fondo orgánico vegetal por defecto. La cabecera usa `on-header` y `muted-on-header`.

`disabled` y `on-disabled` señalan acciones futuras sin transparencia; `error` marca precios inválidos y existencias agotadas, siempre acompañado de texto.

**The Oliva Rule.** Mantener la estructura Oliva y reservar los pasteles de tipo para las fichas e ilustraciones.

## Typography

Nunito es la única familia, alojada en `Frontend/public/fonts/nunito-latin.woff2`, con pesos variables (400–900), estilo normal y `font-display: swap`; licencia en `OFL-Nunito.txt`. Los fallbacks están en los tokens.

- **Headline:** título principal fluido y compacto; usa el token `headline`.
- **Title:** nombres de Pokémon; aumentan a (1.375rem) hasta (520px). Los títulos de estados usan (1.5rem), peso (900).
- **Body:** Nunito heredada; no existe una escala corporal personalizada global.
- **Label:** leyendas de filtro de peso alto; navegación y botones usan peso (800).
- **Datos:** precio (1.125rem), peso (900); números de Pokédex y precios usan cifras tabulares. Ayuda, existencias y tipos usan (.75rem).

## Layout

Contenedor compartido centrado: `min(100% - 88px, 1352px)`; hasta (800px), ancho `calc(100% - 40px)`. El cuerpo admite un mínimo de (320px).

El catálogo usa barra lateral de (204px), separación de (32px) y tres columnas de fichas con separación de (18px). Hasta (1150px), pasa a dos columnas, lateral de (190px) y separación de (24px). Hasta (800px), los filtros se pliegan sobre el catálogo; hasta (520px), búsqueda y ordenación se apilan y las fichas pasan a una columna.

La cabecera tiene altura mínima de (88px); hasta (650px), se distribuye en dos filas con accesos futuros debajo. El pie se apila hasta (600px). Espaciados extraídos conservan los valores reales, sin imponer una escala matemática nueva.

## Elevation & Depth

No hay sombras. La profundidad depende de superficies tonales, bordes de (1px) y contornos planos detrás de las ilustraciones. El foco global es un contorno sólido de (3px), separado (4px); la búsqueda agrupa el foco con separación de (3px). En cabecera, el foco es blanco.

El único movimiento CSS específico es el giro de la flecha de filtros (180ms, ease-out). No se animan las fichas ni los esqueletos; `prefers-reduced-motion` anula animaciones y transiciones.

## Shapes

Esquinas suavemente redondeadas: etiquetas pequeñas, campos discretos, controles y paneles mayores usan los tokens `rounded`. Tarjetas y paneles de estado comparten silueta. El motivo orgánico es un SVG plano detrás del Pokémon; no sustituye la geometría rectangular de los controles. Los iconos son SVG de trazo, no caracteres tipográficos.

## Components

- **Botones:** compactos y firmes, altura mínima (44px), borde de (1px). Primario amarillo salvia; secundario casi blanco. Hover cambia solo el fondo. Los deshabilitados usan colores explícitos y cursor de indisponibilidad. Las acciones futuras de ficha tienen altura mínima (40px), texto (.75rem) y padding (8px 12px).
- **Campos:** búsqueda con icono de (20px), campo de (46px) y foco agrupado; ordenación nativa de altura mínima (46px). Precios con etiqueta visible, radio de campo y borde de error cuando `aria-invalid` es verdadero. Casillas nativas con acento Oliva.
- **Navegación:** marca de peso (900), símbolo de Poké Ball bicolor y enlace activo subrayado con borde de (3px). Carrito e inicio de sesión permanecen deshabilitados, con «Próximamente» visible; no tienen estados interactivos inventados.
- **Etiquetas de tipo:** pequeñas, pastel, peso (800), sin salto de línea; son informativas, no filtros ni botones.
- **Fichas:** borde divisor, imagen PNG oficial sobre contorno orgánico SVG, número tabular, nombre y tipo; pie separado con precio, stock y acción futura. El padding móvil es (16px 20px). Las imágenes se alojan en `Frontend/public/images/pokemon/` y conservan la proporción con `object-fit: contain`, sin recorte ni recoloreado. Su procedencia en PokeAPI se documenta en `FUENTES.md`.
- **Estados:** carga con seis esqueletos estáticos; vacío y error con panel centrado, mensaje y recuperación. Los resultados se anuncian mediante región de estado; la validación explica el problema por escrito.

Fuentes de verdad: `Frontend/src/styles.css`, `Frontend/src/app/barra-navegacion/barra-navegacion.{css,html}`, `Frontend/src/app/lista-pokemons/lista-pokemons.{css,html}` y `Frontend/src/app/app.{css,html}`. Los snippets de `.impeccable/design.json` son muestras estáticas sin dependencias Angular; no implementan lógica de producto.

### Ficha emergente del catálogo

La imagen y el nombre de cada Pokémon son botones que abren un `dialog` nativo sin cambiar de ruta ni reiniciar filtros, búsqueda o posición del catálogo. La ficha conserva Oliva y Nunito: superficie clara, imagen oficial sin recortar, nombre, tipos, descripción, precio, existencias y selector de cantidad para agregar al carrito. En escritorio se organiza en dos columnas; hasta 600px, en una columna con desplazamiento interno cuando hace falta.

La ficha se centra sobre un fondo oscurecido, bloquea el desplazamiento del documento y mantiene el foco dentro. Se cierra con el botón de cierre, Escape o una pulsación completa en el fondo; devuelve el foco al disparador. La ruta directa de detalle sigue disponible por compatibilidad. Implementación: `Frontend/src/app/ficha-pokemon/`. Verificación: 92 pruebas unitarias y comprobación en Edge sin interfaz gráfica a 1365×900 y 375×812, incluyendo imágenes, teclado, cierre, carrito y conservación de búsqueda.

## Do's and Don'ts

### Do:
- **Do** conservar Oliva, Nunito local y los colores propios de cada Pokémon.
- **Do** mantener foco visible, etiquetas y estados acompañados de texto.
- **Do** identificar precios y existencias como datos de demostración y atribuir las imágenes oficiales a su fuente.

### Don't:
- **Don't** presentar carrito, sesión o compra como funciones disponibles.
- **Don't** añadir sombras, modo oscuro ni otra familia tipográfica como si fueran parte del sistema entregado.
- **Don't** recolorear las imágenes con la paleta de navegación ni presentar el proyecto como afiliado oficialmente a Pokémon.
