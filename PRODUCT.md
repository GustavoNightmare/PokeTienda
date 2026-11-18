# PokeTienda

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Clientes que exploran Pokémon y forman una colección mediante compras con créditos virtuales. Administradores que gestionan el catálogo y consultan pedidos. Proyecto universitario que debe poder demostrarse al docente.

## Product Purpose

Una tienda de Pokémon con exploración tipo Pokédex, carrito, pedidos e inventario personal. El éxito consiste en demostrar flujos comprensibles y funcionales, primero con datos simulados y después con una API REST y PostgreSQL. No hay dinero real ni pasarela de pago.

## Operating Context

Frontend Angular 22 con TypeScript, adaptable a escritorio y dispositivos móviles. Componentes directamente dentro de `Frontend/src/app`, contratos en `interfaces` y acceso a datos en `servicios`. No reorganizar las carpetas del estudiante. Requisitos académicos completos en `CONTEXTO.md`.

## Capabilities and Constraints

- Primer alcance confirmado: catálogo público con título, navegación, búsqueda, filtros y Pokémon de prueba. Incluir accesos de sesión y carrito, sin implementar esos flujos todavía.
- Más adelante: detalle, registro e inicio de sesión, carrito, compras con créditos, historial e inventario propio; administración de productos, categorías y pedidos.
- El backend calculará totales y validará saldo, stock y permisos. Tecnología del backend pendiente; PostgreSQL obligatorio.
- Los datos de demostración y sus precios se identificarán como simulados.
- Usar las imágenes oficiales disponibles en PokeAPI, no los dibujos esquemáticos del primer boceto. Se conservan localmente con atribución y procedencia; esto no reemplaza la API REST propia de la entrega final.
- Primera entrega: 3 de diciembre de 2026. Segunda entrega: 10 de diciembre de 2026.
- Pendientes: saldo inicial, mecanismo de recarga, categorías, duplicados, ampliación de datos, estados de pedido y adaptación del formulario de entrega.

## Brand Commitments

Nombre: **PokeTienda**. Temática Pokémon y catálogo inspirado en una Pokédex. Interfaz en español. El estudiante eligió **Ruta verde** y, tras comparar las variantes, confirmó el tono **Oliva**. Mantener la distribución de esa propuesta. Usar Impeccable para el proceso de diseño y revisión.

## Evidence on Hand

`CONTEXTO.md` documenta el enunciado y las decisiones confirmadas. El proyecto contiene componentes y servicios base, interfaces vacías y una plantilla principal sin interfaz implementada. No hay identidad visual existente ni material comercial que permita inventar testimonios o cifras de negocio.

## Product Principles

- Explorar antes de iniciar sesión; asociar las compras confirmadas a la cuenta.
- Diferenciar selección actual, historial de compras e inventario adquirido.
- Mantener datos y servicios separados de las pantallas para facilitar la integración.
- Priorizar claridad, estados honestos y requisitos académicos sobre funciones adicionales.
