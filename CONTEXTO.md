# PokeTienda — Contexto del proyecto

## 1. Objetivo y contexto académico

Proyecto final de la asignatura **Desarrollo de Aplicaciones Web**, basado en la alternativa **Proyecto 2: Tienda virtual de catálogo y pedidos**.

Construir una tienda de Pokémon con una experiencia de exploración similar a una Pokédex. El cliente podrá explorar Pokémon, agregarlos al carrito y comprarlos con créditos virtuales. Los Pokémon adquiridos quedarán registrados en su inventario personal.

Es una aplicación académica de alcance acotado: debe ser coherente, funcional y técnicamente sustentable, no un producto comercial completo. No se utilizará dinero real ni se requiere una pasarela de pago.

## 2. Decisiones confirmadas por el estudiante

- Dominio: tienda virtual de Pokémon.
- Catálogo visual inspirado en una Pokédex.
- Compras mediante créditos virtuales.
- Carrito de compras.
- Registro de pedidos y compras.
- Inventario personal con los Pokémon adquiridos.
- Primero se trabajará en el frontend y después se integrará el backend.
- Frontend en Angular, con componentes de pantallas directamente dentro de `Frontend/src/app`, interfaces en `interfaces` y servicios en `servicios`.
- Respetar los nombres y la distribución de carpetas creados por el estudiante; no introducir otra arquitectura sin acordarlo.
- La interfaz tendrá el título **PokeTienda**, barra de navegación, listado de Pokémon y acceso para iniciar sesión o registrarse.
- La cuenta del usuario permitirá asociar sus compras, consultar su historial y conservar su inventario.
- Usar la herramienta **Impeccable** para diseñar y revisar la interfaz. Está instalada para este proyecto en `.opencode/skills/impeccable`.
- Primer alcance de implementación confirmado: **catálogo público** con título, navegación, buscador, filtros y Pokémon de prueba. Los accesos de sesión y carrito estarán previstos, pero sus flujos se implementarán después.
- Elegir la identidad visual comparando bocetos antes de fijar los colores de la aplicación. Las paletas propuestas inicialmente en el chat no son decisiones aprobadas.
- Identidad elegida: **Ruta verde**, tonalidad **Oliva**, confirmada en el selector después de comparar Bosque, Menta y Oliva. Su configuración de colores está en `.impeccable/paletas/ruta-verde.json`; los colores aplicados se definen como variables CSS en `Frontend/src/styles.css`.

## 3. Tecnologías permitidas y decisiones pendientes

| Capa | Opciones permitidas | Elección |
| --- | --- | --- |
| Frontend | Angular, React, Next.js o VueJS | Angular 22 con TypeScript |
| Backend | NestJS, Spring Boot o Laravel | **FastAPI (Python 3.13)**, elegido por el estudiante. No está en la lista del enunciado, pero el docente lo aprobó. |
| Persistencia | PostgreSQL | Obligatoria |

El frontend y el backend deben estar en proyectos o módulos claramente identificables. La solución final debe consumir una API REST propia; una API externa no reemplaza el backend ni la persistencia en PostgreSQL.

Queda por definir con el estudiante:

- Detalles del diseño visual y rutas de navegación; la composición general ya está definida.
- Nombre y saldo inicial de los créditos virtuales.
- Cómo se obtienen créditos adicionales, o si se usará únicamente un saldo inicial de prueba.
- Si se permite comprar varias unidades de una misma especie.
- Categorías del catálogo y relación con los tipos Pokémon.
- Ampliación del catálogo y uso futuro de datos de PokéAPI. Para las imágenes de los seis Pokémon actuales ya se confirmó usar el arte oficial disponible en PokéAPI, conservado localmente con su procedencia.
- Estados de los pedidos y momento en que se acredita la compra al inventario.
- Si habrá cancelaciones; no forman parte del alcance confirmado.

## 4. Perfiles y funcionalidades

### Cliente

- Explorar el catálogo con imágenes, categorías, precio en créditos y disponibilidad.
- Buscar por nombre y filtrar por categoría y rango de precio.
- Consultar el detalle de un Pokémon.
- Agregar productos al carrito, modificar cantidades y eliminarlos.
- Consultar su saldo de créditos virtuales.
- Completar el formulario de datos de entrega y revisar el resumen del pedido.
- Confirmar compras con créditos virtuales.
- Consultar su historial de pedidos.
- Consultar su inventario personal de Pokémon adquiridos.

El enunciado exige un formulario de datos de entrega. Aunque los Pokémon son virtuales, este requisito no debe eliminarse sin acordar con el docente una adaptación equivalente.

### Administrador de catálogo

- Crear, consultar, editar y eliminar productos y categorías, respetando las relaciones e historial existentes.
- Administrar precios y existencias.
- Consultar pedidos en una vista administrativa.
- Acceder a funciones protegidas según su perfil.

## 5. Primera entrega — Frontend funcional

**Fecha:** jueves 3 de diciembre de 2026, de 9:00 a 11:00 a. m., salón 334.

No requiere backend ni persistencia real. Se permiten datos estáticos, JSON local o servicios simulados.

### Requisitos

- Configuración y organización del framework elegido.
- Interfaz navegable y diseño consistente, adaptable a escritorio y móvil.
- Componentes reutilizables y separación razonable de responsabilidades.
- Catálogo, búsqueda y filtros funcionales sobre datos de prueba.
- Detalle de producto y carrito con modificación de cantidades.
- Formulario de datos de entrega con validaciones y resumen de pedido.
- Historial de pedidos del cliente y vista administrativa de pedidos.
- Saldo de créditos e inventario personal simulados para demostrar la idea.
- Estados de carga, ausencia de resultados, éxito, confirmación y error.
- Datos suficientes para demostrar diferentes situaciones, incluyendo falta de stock y saldo insuficiente.
- Contratos de datos coherentes con el modelo previsto para facilitar la integración posterior.

### Evidencias

- Repositorio del frontend e instrucciones de ejecución.
- Descripción del proyecto, perfiles y funcionalidades implementadas.
- Listado de datos simulados y supuestos utilizados.
- Demostración de navegación, formularios, filtros y validaciones.
- Breve explicación de las decisiones de diseño.

## 6. Segunda entrega — Solución Full Stack

**Fecha:** jueves 10 de diciembre de 2026, de 9:00 a 11:00 a. m., salón 334.

### Requisitos

- API REST propia, organizada por recursos, con métodos HTTP y códigos de estado apropiados.
- PostgreSQL para almacenar los datos principales de la aplicación.
- Modelo relacional con claves primarias, foráneas, restricciones e índices pertinentes.
- CRUD de productos y categorías.
- Endpoints para catálogo, detalle de producto y creación y consulta de pedidos.
- Persistencia del carrito solo si se decide incluirla; el enunciado la considera opcional.
- Autenticación para consultar historial e inventario y proteger funciones administrativas.
- Autorización por perfil y propiedad de los recursos.
- Sustitución de los servicios simulados por peticiones HTTP al backend.
- Validación del lado del servidor y manejo consistente de errores.
- Registro de los detalles del pedido y del precio unitario vigente al comprar.
- Actualización consistente del stock, saldo de créditos e inventario personal.
- Documentación de endpoints mediante OpenAPI/Swagger o equivalente.
- Migraciones o script SQL y datos iniciales de prueba.

### Reglas de negocio

Requisitos del enunciado:

- Calcular el total del pedido en el servidor; no confiar en precios ni totales enviados por el navegador.
- Validar existencias y cantidades antes de confirmar una compra.
- Impedir comprar cantidades superiores al stock disponible.
- Conservar el precio unitario de cada detalle del pedido aunque el precio del catálogo cambie después.

Reglas derivadas de la adaptación a créditos e inventario:

- Validar el saldo del usuario en el servidor y rechazar compras con créditos insuficientes.
- Aceptar únicamente cantidades enteras positivas.
- Registrar el pedido, descontar créditos y stock y acreditar los Pokémon al inventario como una operación transaccional: si falla una parte, no debe quedar una compra incompleta.
- Controlar compras concurrentes para evitar stock o saldo negativos.
- Evitar que un cliente consulte pedidos o inventarios ajenos o modifique su saldo desde el navegador.
- Evitar que una misma confirmación de compra se procese dos veces.
- No permitir que el cliente se asigne permisos administrativos.

### Evidencias

- Repositorio actualizado con frontend y backend claramente identificados.
- Script SQL o migraciones de PostgreSQL y datos iniciales.
- Documentación de la API.
- README con requisitos, variables de entorno y pasos de instalación y ejecución.
- Cuentas de prueba documentadas, sin publicar contraseñas reales ni secretos.
- Demostración de flujos completos desde la interfaz hasta la base de datos.

## 7. Modelo de datos preliminar

Este es un punto de partida, no un esquema aprobado ni implementado.

| Entidad | Responsabilidad |
| --- | --- |
| `users` | Usuarios y perfiles de acceso. |
| `categories` | Categorías del catálogo. |
| `products` | Pokémon comercializados, precio y stock. |
| `orders` | Pedidos, comprador, estado y total. |
| `order_items` | Productos, cantidades y precios unitarios registrados al comprar. |
| `user_pokemon` | Pokémon adquiridos por cada usuario; nombre y estructura por definir. |

El saldo de créditos podrá representarse en el usuario o en una entidad de billetera. Un historial de movimientos de créditos es una posibilidad por evaluar, no un requisito confirmado. Los movimientos de inventario también son opcionales en el enunciado.

Antes de comenzar el backend se debe presentar un diagrama entidad-relación sencillo y una lista de endpoints. Aún no están definidos.

## 8. Evaluación

Cada entrega representa el **50 % de la nota global del proyecto**.

| Criterio | Entrega 1 | Entrega 2 |
| --- | --- | --- |
| Diseño, usabilidad y adaptabilidad | 20 % | 10 % |
| Componentes, estructura y calidad del código | 20 % | 10 % |
| Formularios, validaciones e interacción | 20 % | 10 % |
| API REST y reglas de negocio | — | 20 % |
| PostgreSQL y persistencia | — | 10 % |
| Integración, seguridad y manejo de errores | — | 10 % |
| Documentación y demostración | 20 % | 10 % |
| Sustentación oral | 20 % | 20 % |

La sustentación debe mostrar casos normales y casos límite: datos inválidos, recursos inexistentes, falta de permisos y conflictos de negocio.

## 9. Criterios para desarrollar el proyecto

- Priorizar los requisitos obligatorios antes de agregar funciones opcionales.
- Mantener el alcance académico: no incorporar pagos reales ni sistemas complejos ajenos al objetivo.
- Mantener secretos y credenciales sensibles fuera del repositorio.
- Documentar las decisiones tecnológicas y justificar brevemente su elección.
- Favorecer una integración consistente de extremo a extremo sobre la cantidad de pantallas o endpoints.
- Respetar la estructura que proponga el estudiante y no dar por confirmadas las decisiones pendientes.

## 10. Distribución actual del proyecto

La estructura creada por el estudiante es la base de trabajo. Los componentes se mantienen directamente dentro de `app`, sin moverlos a carpetas adicionales como `pages`, `features` o `core`.

```text
PokeTienda/
├── CONTEXTO.md
├── Backend/                         # Carpeta creada, todavía vacía
└── Frontend/                        # Proyecto Angular
    ├── public/
    ├── package.json
    ├── angular.json
    └── src/
        ├── main.ts
        ├── index.html
        ├── styles.css
        └── app/
            ├── app.ts
            ├── app.html
            ├── app.css
            ├── app.config.ts
            ├── app.routes.ts
            ├── barra-navegacion/
            ├── lista-pokemons/
            ├── informacion-pokemons/
            ├── inicio-sesion/
            ├── registro-sesion/
            ├── resumen-compra/
            ├── interfaces/
            │   ├── pokemon.ts
            │   ├── usuarios.ts
            │   ├── compras.ts
            │   └── carrito.ts
            └── servicios/
                ├── traer-pokemons.ts
                ├── validar-usuario.ts
                ├── traer-compras.ts
                └── traer-carrito.ts
```

Cada componente existente tiene sus archivos `.ts`, `.html`, `.css` y `.spec.ts`. Los servicios también tienen archivos de prueba. Se omiten esos detalles repetidos en el árbol para facilitar la lectura.

### Responsabilidad de los componentes

| Ubicación | Responsabilidad prevista |
| --- | --- |
| `app.ts`, `app.html`, `app.css` | Composición general: título PokeTienda, barra de navegación y área de contenido de las pantallas. |
| `barra-navegacion/` | Navegar entre las secciones y mostrar accesos de sesión y carrito; reflejar el usuario y saldo cuando corresponda. |
| `lista-pokemons/` | Catálogo principal tipo Pokédex, búsqueda, filtros y acceso al detalle de cada Pokémon. |
| `informacion-pokemons/` | Detalle del Pokémon, precio, disponibilidad y acción de agregar al carrito. |
| `inicio-sesion/` | Formulario de inicio de sesión, validaciones y mensajes de error. |
| `registro-sesion/` | Formulario para crear una cuenta. |
| `resumen-compra/` | Resumen de los productos seleccionados, cantidades, total en créditos y confirmación de compra. |
| `app.routes.ts` | Definición de las rutas que conectarán las pantallas. |

La ubicación definitiva de las vistas de carrito, historial, inventario personal y administración queda por acordar. No asumir que ya existen componentes para ellas ni mezclar el historial con el carrito actual.

### Interfaces: contratos de los objetos

Los archivos de interfaces ya existen. `Pokemon` ya tiene campos y el tipo `TipoPokemon`; `Usuarios`, `Compras` y `Carrito` siguen pendientes de concretar. Las interfaces tipan los datos que utilizan los componentes y servicios; no almacenan información por sí mismas ni reemplazan la base de datos.

| Archivo / interfaz existente | Objeto que representará |
| --- | --- |
| `interfaces/pokemon.ts` — `Pokemon` | Pokémon del catálogo: identidad, información visual, categorías o tipos, precio y stock. |
| `interfaces/usuarios.ts` — `Usuarios` | Usuario de la aplicación: identidad, datos de perfil, rol y créditos disponibles. No exponer contraseñas en los datos del perfil. |
| `interfaces/compras.ts` — `Compras` | Compras realizadas: referencia del pedido, usuario, fecha, detalles, precios registrados, total y estado del pago con créditos. |
| `interfaces/carrito.ts` — `Carrito` | Selección actual de Pokémon y sus cantidades antes de confirmar la compra. No equivale a una compra ya realizada. |

`Pokemon` utiliza `id`, `nombre`, `tipos`, `precio`, `stock`, `ilustracion` (identificador visual), `imagen` (ruta del arte oficial) y `descripcion`. Los campos del resto de contratos se concretarán al implementar sus flujos. El inventario personal necesitará su propio contrato o una respuesta adecuada del backend cuando se diseñe esa funcionalidad.

### Servicios: acceso a los datos

| Archivo / servicio existente | Responsabilidad prevista |
| --- | --- |
| `servicios/traer-pokemons.ts` — `TraerPokemons` | Obtener el catálogo y la información de un Pokémon. |
| `servicios/validar-usuario.ts` — `ValidarUsuario` | Gestionar el acceso del usuario y su sesión; definir también cómo se atenderá el registro. |
| `servicios/traer-compras.ts` — `TraerCompras` | Consultar el historial del usuario y gestionar la confirmación de compras según el contrato que se acuerde. |
| `servicios/traer-carrito.ts` — `TraerCarrito` | Gestionar la selección actual, agregar o quitar Pokémon y modificar cantidades; comunicarse con el backend si se decide persistir el carrito. |

Para la primera entrega, estos servicios podrán trabajar con datos simulados tipados mediante las interfaces. Para la segunda, se conectarán mediante HTTP a los endpoints propios del backend. Los componentes no deben contener las llamadas HTTP ni conocer los detalles de almacenamiento.

Las rutas exactas de los endpoints y la configuración de la URL de la API siguen pendientes. La autenticación real, los permisos, el saldo y la validación definitiva de compras corresponderán al servidor; una sesión simulada del frontend no proporciona seguridad real.

### Estado real al actualizar este contexto

- Proyecto Angular creado y dependencias declaradas en `Frontend/package.json`.
- Componentes, interfaces, servicios y pruebas base creados.
- Catálogo público implementado con seis Pokémon de prueba en `TraerPokemons`, interfaz `Pokemon` y consultas simuladas asíncronas.
- Navegación y catálogo conectados en `/catalogo`, con redirección desde la raíz.
- Búsqueda por nombre o número, filtros combinados por tipo, rango de precio y disponibilidad, ordenación y limpieza de filtros.
- Validación de precios enteros no negativos y rangos coherentes; estados de carga, error, recuperación y ausencia de resultados.
- Diseño Ruta verde / Oliva adaptado a escritorio y móvil, con filtros plegables en pantallas pequeñas.
- Imágenes oficiales de PokéAPI y fuente Nunito alojadas localmente. Las imágenes reemplazan los dibujos SVG iniciales; no se necesita consultar una API externa al mostrar el catálogo. Procedencia en `Frontend/public/images/pokemon/FUENTES.md`.
- Sesión, carrito, detalle y compras aún no implementados. Sus accesos futuros están deshabilitados y etiquetados como próximos; no simulan compras reales.
- Backend FastAPI + PostgreSQL implementado en `Backend/` (ver README): API REST con Swagger en `/api/docs`, JWT, compras transaccionales con bloqueo de filas e idempotencia, esquema y semilla SQL (102 Pokémon) en `Backend/db/`.
- Los servicios del frontend ya consumen la API por HTTP (`/api`); el `docker-compose.yml` levanta db, backend y frontend.

## 11. Siguiente etapa prevista

El catálogo público inicial ya está implementado sobre la estructura del estudiante. Las interfaces de usuario, compras y carrito se concretarán al abordar esos flujos.

Después desarrollar detalle, sesión, carrito y confirmación de compras, manteniendo presentes el historial, el inventario y las vistas administrativas exigidas.

### Contexto de diseño

- `PRODUCT.md` conserva el contexto de producto que utiliza Impeccable; `CONTEXTO.md` sigue siendo la referencia del alcance académico y la organización del proyecto.
- Los archivos en `.impeccable/mocks/decision/` son bocetos estáticos para comparar estilos, no pantallas terminadas ni funcionalidad Angular.
- No hay un hook automático de diseño activo en esta sesión de OpenCode. Al terminar los cambios reales de interfaz se ejecutará el detector de Impeccable manualmente.
- La identidad implementada y sus reglas están documentadas en `DESIGN.md` y `.impeccable/design.json`; conservar estos archivos con el código para mantener la consistencia de las siguientes pantallas.
