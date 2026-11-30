# Horizonte Viajes – Pruebas unitarias con Jest, React Testing Library y MSW

- **Curso:** Desarrollo Frontend II (PFY2202) · Duoc UC
- **Actividad:** Semana 6 (formativa) – "Desarrollando y ejecutando pruebas unitarias"
- **Alumno:** Tomás Zúñiga
- **Repositorio:** `pruebas-unitarias-tomas-zuniga-PFY2202`

Se agregan pruebas automatizadas a la aplicación de agencia de viajes de la actividad anterior (React + React Router + Tailwind, con datos desde una API REST y una API GraphQL mock). Todas las llamadas al backend se simulan con **MSW**, así que las pruebas no dependen de ningún servidor.

## Resultado

| | |
|---|---|
| Suites de prueba | 11 |
| Pruebas | **162, todas pasan** |
| Cobertura de sentencias (Statements) | **99,46 %** |
| Cobertura de funciones (Functions) | **99,34 %** |
| Cobertura de líneas (Lines) | **100 %** |
| Cobertura de ramas (Branches) | 96,9 % |
| Umbral exigido (`coverageThreshold`) | 50 % en Statements, Functions y Lines |

La tabla completa por archivo está en [`docs/cobertura.txt`](docs/cobertura.txt). Si la cobertura baja del 50 % en alguna de las tres métricas, `npm run test:coverage` falla.

## Cómo ejecutarlo

```bash
npm install
npm test                 # corre todas las pruebas
npm run test:coverage    # pruebas + reporte de cobertura (carpeta coverage/)
npm run test:watch       # modo interactivo mientras se desarrolla
npm run dev              # la aplicación (con las APIs mock en el navegador)
```

> En PowerShell de Windows, si `npm` está bloqueado, usar `npm.cmd install`, `npm.cmd test`, etc.

Después de `npm run test:coverage` se puede abrir `coverage/index.html` para ver el reporte navegable.

## Herramientas

| Herramienta | Para qué se usa |
|---|---|
| **Jest 30** | Ejecutar las pruebas, `describe/test/expect`, mocks (`jest.spyOn`, `jest.mock`), temporizadores falsos y cobertura. |
| **React Testing Library** + `user-event` + `jest-dom` | Renderizar componentes y páginas y probarlos como los usa una persona: por rol, etiqueta o texto, haciendo clic y escribiendo. |
| **MSW 2** (`msw/node`) | Servidor falso que intercepta `fetch`: responde la API REST de destinos y la API GraphQL de vuelos y hoteles. |
| **Babel** (`babel-jest`) | Transforma JSX y módulos ES para Jest. |
| `jest-fixed-jsdom` | Entorno jsdom con `fetch`, `Response` y `AbortController` completos, que MSW necesita. |

## Cómo se simula el backend (MSW)

- `src/test/servidor.js` crea el servidor con los handlers base: `GET /api/destinos`, `GET /api/destinos/:id` y `POST /graphql` (se ejecuta un esquema GraphQL real con los datos de prueba de `src/test/fixtures.js`).
- `src/test/setupTests.js` lo enciende antes de todas las pruebas con `onUnhandledRequest: 'error'` (una llamada sin mock hace fallar la prueba), y después de cada una reinicia los handlers, vacía el caché de la API y el `localStorage`.
- Cada prueba puede cambiar la respuesta con `servidor.use(...)` para probar casos especiales: error 500, error de GraphQL, sin conexión, lista vacía, respuesta lenta, etc.
- La aplicación en el navegador usa el mismo enfoque con el worker de MSW (`src/mocks/`), por lo que los datos y modos de falla son los mismos.

## Qué se prueba

| Archivo | Qué cubre |
|---|---|
| `src/utils.test.js` | Formato de precios, fechas, horas y duración de vuelos; recarga de página. |
| `src/servicios/__tests__/api.test.js` | Cliente HTTP: caché de 5 min, deduplicación de peticiones en curso, timeout de 8 s, clasificación de errores (red, tiempo, 404, servidor, GraphQL, respuesta inválida) y respaldo en `localStorage`. |
| `src/servicios/__tests__/estadoCarga.test.js` | Contador global de peticiones activas. |
| `src/mocks/__tests__/` | Esquema GraphQL, handlers REST/GraphQL y los modos de prueba (lento, error 500, error GraphQL, sin conexión, colgado). |
| `src/context/__tests__/ViajeContext.test.jsx` | Estado del viaje: elegir/quitar vuelo y hotel, noches, persistencia y reemplazo al cambiar de destino. |
| `src/hooks/__tests__/hooks.test.jsx` | `useConsulta`, `useApi`, `useGraphQL`, `useViaje`, `useCargaGlobal` con `renderHook`. |
| `src/components/__tests__/componentesSimples.test.jsx` | Tarjetas, estrellas, filtros, mensajes de error por tipo, estados de carga y vacío, control de cantidad. |
| `src/components/__tests__/layout.test.jsx` | Menú con insignia, panel de pruebas (cambiar de modo, borrar datos) y título de pestaña por página. |
| `src/pages/__tests__/paginas.test.jsx` | Las 6 páginas con datos de MSW: filtros y búsqueda, rutas anidadas, 404 de destino, errores con "Reintentar", respaldo, estados vacíos, Mi viaje (total, noches, confirmar) y un **flujo completo** destino → vuelo → hotel → resumen → confirmar. |

## Estructura

```
src/
├── components/ hooks/ context/ pages/ servicios/ mocks/   (código de la app)
│   └── __tests__/                                          (pruebas junto al código)
├── test/                                                   (configuración de pruebas)
│   ├── servidor.js  setupTests.js  utilidades.jsx  fixtures.js
│   └── config.js    archivoVacio.js
jest.config.cjs   babel.config.cjs
docs/cobertura.txt
```

## Decisiones técnicas

- **MSW 2 y no 3:** la versión 3 es solo ESM y no se carga bien en Jest sin una configuración frágil; la 2 funciona de forma estable.
- **`import.meta.env`:** Jest no lo soporta, así que se aisló en `src/config.js` y en las pruebas se reemplaza por `src/test/config.js` (con `moduleNameMapper`). `config.js` queda fuera de la cobertura por ser una sola línea.
- **jsdom y `scrollTo`:** jsdom no lo implementa, se define vacío en `setupTests.js`.
- El archivo `src/main.jsx` y `src/mocks/browser.js` (solo arrancan la app en el navegador) no se incluyen en la cobertura; se comprobaron manualmente con `npm run dev`.

Todos los datos de la aplicación (aerolíneas, hoteles, precios, fechas) son **ficticios**.
