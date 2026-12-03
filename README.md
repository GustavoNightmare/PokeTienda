# PokeTienda

Tienda virtual de Pokémon desarrollada como proyecto académico con **Angular 22, TypeScript y Tailwind CSS 4**. Permite explorar el catálogo y simular compras con créditos virtuales, sin dinero real.

> **Estado actual:** la aplicación funciona con datos simulados en memoria. No necesitas backend, PostgreSQL, claves de API ni archivos `.env`. Al recargar la página se restablecen los datos iniciales, incluida la sesión.

## 1. Requisitos

- [Node.js](https://nodejs.org/): se recomienda **24.15.0 o superior de la rama 24**. Angular también admite **22.22.3 o superior de la rama 22**, o **26 o superior**.
- **npm**, incluido con Node.js. El proyecto declara `npm@12.0.2` en `Frontend/package.json` como versión de referencia.
- [Git](https://git-scm.com/downloads), si vas a clonar el repositorio.
- Un navegador actualizado y conexión a internet para instalar las dependencias.

Comprueba la instalación en una terminal:

```sh
node --version
npm --version
```

No hace falta instalar Angular CLI globalmente: los comandos usan la versión incluida en el proyecto.

## 2. Descargar e iniciar

Abre una terminal y ejecuta:

```sh
git clone https://github.com/GustavoNightmare/PokeTienda.git
cd PokeTienda/Frontend
npm ci
npm start
```

Si ya descargaste o clonaste el proyecto, abre una terminal en su carpeta raíz y ejecuta solamente:

```sh
cd Frontend
npm ci
npm start
```

`npm ci` instala las versiones registradas en `package-lock.json`. Espera a que termine antes de iniciar la aplicación.

Cuando el servidor esté listo, abre **[http://localhost:4200/catalogo](http://localhost:4200/catalogo)**.

- Mantén la terminal abierta mientras utilizas la aplicación.
- Los cambios en el código se reflejan automáticamente en el navegador.
- Para detener el servidor, pulsa **Ctrl + C**.
- En siguientes ocasiones basta con ejecutar `npm start` desde `Frontend/`; repite `npm ci` si cambian las dependencias.

## 3. Cuentas de demostración

En **Iniciar sesión**, utiliza el nombre de usuario, no el correo:

| Perfil | Usuario | Contraseña de prueba | Créditos iniciales |
| --- | --- | --- | ---: |
| Cliente | `ash` | `pikachu123` | 1500 |
| Administrador | `admin` | `admin123` | 5000 |

También puedes registrar una cuenta de prueba, que comienza con **1000 créditos**.

Estas credenciales son ficticias y están incluidas en el código para la demostración. **No uses contraseñas ni datos personales reales.** La autenticación y los permisos son simulaciones del frontend, no medidas de seguridad para producción.

### Recorrido sugerido

1. Explora `/catalogo`, busca un Pokémon y prueba los filtros.
2. Abre su detalle y agrega un Pokémon con stock al carrito.
3. Inicia sesión como `ash`.
4. Entra al carrito, revisa las cantidades y completa los datos de entrega ficticios para confirmar la compra.
5. Consulta `/pedidos` y `/inventario` para ver el resultado.
6. Cierra sesión e ingresa como `admin` para explorar `/admin`.

Los cambios de saldo, stock, pedidos, cuentas y carrito solo se conservan mientras la aplicación sigue abierta sin recargar.

## 4. Funcionalidades y rutas

| Ruta | Funcionalidad |
| --- | --- |
| `/catalogo` | Catálogo con búsqueda, filtros y ordenación. |
| `/catalogo/:id` | Detalle de un Pokémon. |
| `/carrito` | Carrito y confirmación de compra simulada. |
| `/iniciar-sesion` | Acceso con cuentas de demostración. |
| `/registro` | Registro simulado de usuarios. |
| `/inventario` | Pokémon del usuario; requiere iniciar sesión. |
| `/pedidos` | Historial del usuario; requiere iniciar sesión. |
| `/admin` | Panel administrativo; requiere el perfil administrador. |

La raíz `/` redirige al catálogo. Las imágenes y la tipografía se sirven desde archivos locales; el catálogo no necesita consultar PokéAPI al abrirse.

## 5. Comandos de desarrollo

Ejecuta estos comandos **dentro de `Frontend/`**:

| Comando | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor de desarrollo en el puerto 4200. |
| `npm run build` | Genera la compilación de producción. |
| `npm run watch` | Compila en modo desarrollo y observa cambios. |
| `npm test` | Ejecuta las pruebas con la configuración de Angular/Vitest. |
| `npm test -- --watch=false` | Ejecuta las pruebas una vez, sin modo de observación. |

La compilación se genera en `Frontend/dist/Frontend/`; los archivos web están en la subcarpeta `browser/`. Para desplegarla, configura el alojamiento para que las rutas de la aplicación se redirijan a `index.html`.

## 6. Estructura del proyecto

```text
PokeTienda/
├── README.md               # Instalación y ejecución
├── CONTEXTO.md             # Enunciado y alcance académico
├── PRODUCT.md              # Contexto de producto
├── DESIGN.md               # Identidad y reglas visuales
├── Backend/                # Reservado para el backend; actualmente vacío
└── Frontend/
    ├── angular.json        # Configuración de Angular
    ├── package.json        # Dependencias y comandos
    ├── package-lock.json   # Versiones de dependencias
    ├── public/             # Imágenes, fuentes y otros recursos locales
    └── src/
        ├── styles.css      # Estilos compartidos
        └── app/
            ├── app.routes.ts
            ├── interfaces/ # Contratos de datos
            ├── servicios/  # Datos y operaciones simuladas
            ├── guards/     # Restricciones de navegación de demostración
            └── ...         # Componentes de las pantallas
```

## 7. Problemas frecuentes

### No se reconoce `node` o `npm`

Instala una versión compatible de Node.js y vuelve a abrir la terminal. Si usas la terminal integrada de un editor, puede ser necesario reiniciar también el editor.

### PowerShell bloquea `npm.ps1`

Usa la terminal **Símbolo del sistema (CMD)** o ejecuta `npm.cmd` en lugar de `npm`:

```sh
npm.cmd ci
npm.cmd start
```

No es necesario cambiar la política de seguridad de PowerShell.

### Error de versión de Node.js o `EBADENGINE`

Comprueba `node --version` y actualiza a una de las versiones indicadas en los requisitos. Después vuelve a ejecutar `npm ci` desde `Frontend/`.

### No se encuentra `package.json` o estás fuera de un workspace de Angular

Comprueba que la terminal esté dentro de **`PokeTienda/Frontend`**, no en la raíz del repositorio ni en `Backend/`.

### El puerto 4200 está ocupado

Inicia el servidor en otro puerto:

```sh
npm start -- --port 4300
```

Abre entonces `http://localhost:4300/catalogo`.

### No aparecen mis compras o se cerró la sesión

Es el comportamiento esperado después de recargar: los datos son temporales y no hay base de datos. Inicia sesión otra vez con una cuenta de prueba.

### Advertencia de presupuesto de CSS al compilar

Angular puede advertir que los estilos de un componente superan el presupuesto preventivo de **4 kB**. Una advertencia no equivale a un error; el límite configurado como error es **8 kB** por componente.

## Créditos y alcance

Pokémon y sus imágenes pertenecen a sus respectivos titulares. La procedencia de las ilustraciones está en [FUENTES.md](Frontend/public/images/pokemon/FUENTES.md) y la licencia de Nunito en [OFL-Nunito.txt](Frontend/public/fonts/OFL-Nunito.txt).

La integración con una API REST propia, PostgreSQL y autenticación real corresponde a una etapa posterior. Consulta [CONTEXTO.md](CONTEXTO.md) para conocer el alcance académico; algunas descripciones de estado en la documentación anterior pueden corresponder a etapas previas.
