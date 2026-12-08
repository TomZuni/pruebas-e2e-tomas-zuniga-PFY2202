# Horizonte Viajes – Pruebas unitarias y E2E (Jest, React Testing Library, MSW y Cypress)

- **Curso:** Desarrollo Frontend II (PFY2202) · Duoc UC
- **Actividad:** Semana 7 (formativa) – "Garantizando la calidad en componentes frontend"
- **Alumno:** Tomás Zúñiga
- **Repositorio:** `pruebas-e2e-tomas-zuniga-PFY2202`

Aplicación de agencia de viajes (React + React Router + Tailwind) con datos desde una API REST (destinos) y una API GraphQL (vuelos y hoteles), ambas simuladas con **MSW**. Este repositorio agrega la calidad del código en tres niveles:

| Nivel | Herramientas | Cantidad |
|---|---|---|
| Pruebas unitarias y de integración | Jest + React Testing Library + MSW | **162 pruebas**, cobertura 99 % |
| Pruebas end-to-end (E2E) | Cypress | **6 archivos, 21 pruebas** |
| Análisis estático (linting) | ESLint | 0 errores |

## Cobertura de las pruebas unitarias

| Métrica | Resultado | Exigido |
|---|---|---|
| Statements | **99,46 %** | 60 % |
| Functions | **99,34 %** | 60 % |
| Lines | **100 %** | 60 % |
| Branches | 96,9 % | – |

El umbral en `jest.config.cjs` está en **90 %**: si la cobertura baja de eso, `npm run test:coverage` falla. Detalle por archivo en [`docs/cobertura.txt`](docs/cobertura.txt).

## Cómo ejecutarlo

```bash
npm install

# Pruebas unitarias (Jest + RTL + MSW)
npm test
npm run test:coverage      # con reporte de cobertura (coverage/index.html)

# Pruebas E2E (Cypress)
npm run e2e                # levanta la app y ejecuta todas las pruebas en consola (modo headless)
npm run e2e:abrir          # levanta la app y abre la interfaz de Cypress para verlas paso a paso

# Calidad de código
npm run lint

# La aplicación
npm run dev
```

> En PowerShell de Windows, si `npm` está bloqueado, usar `npm.cmd` (por ejemplo `npm.cmd run e2e`).
>
> La primera vez que se instala, Cypress descarga su navegador de pruebas (~200 MB); luego queda guardado en el equipo.

`npm run e2e` usa `start-server-and-test`: enciende `npm run dev` (puerto 5173), espera a que responda y ejecuta `cypress run`; al terminar apaga el servidor. Las respuestas del backend las entrega el mock de MSW que ya viene dentro de la aplicación, por lo que **no se necesita ningún servidor externo**.

## Pruebas E2E con Cypress

![Resultado Cypress](docs/e2e-resultado.png)

Configuración en [`cypress.config.js`](cypress.config.js); pruebas en `cypress/e2e/`; comandos reutilizables en `cypress/support/comandos.js` (`cy.abrir`, `cy.elegirVuelo`, `cy.elegirHotel`).

| Archivo | Flujo de usuario que simula |
|---|---|
| `01-navegacion.cy.js` | Del inicio a Destinos desde el botón principal, menú con página activa, título de la pestaña, destinos destacados y página 404. |
| `02-destinos-filtros.cy.js` | Lista de 6 destinos desde la API REST, filtro por continente (Europa → Todos) y buscador (por país y sin resultados). |
| `03-armar-viaje.cy.js` | **Flujo principal:** elegir Cusco → elegir vuelo → elegir hotel → ver resumen con total ($254.990 + 5 × $89.990 = $704.940) → confirmar. Además, el viaje se conserva al recargar. |
| `04-resumen-del-viaje.cy.js` | Estado vacío, cambiar noches y recalcular el total, botón Confirmar deshabilitado sin hotel, "Empezar de nuevo". |
| `05-vuelos-y-hoteles.cy.js` | Vuelos y hoteles desde GraphQL, "agotado" no se puede elegir, filtro "solo disponibles", cambiar de destino reemplaza el viaje. |
| `06-errores-del-servidor.cy.js` | Error 500, falla solo de GraphQL (el destino igual se ve), sin conexión, destino inexistente (404) y el Panel de pruebas de la interfaz. |

Las pruebas son independientes entre sí (Cypress limpia `localStorage` antes de cada una), esperan los datos con aserciones que reintentan automáticamente (sin `cy.wait` fijos) y buscan los elementos por texto, rol o atributos `data-*` de la propia aplicación.

## Pruebas unitarias (Jest + React Testing Library + MSW)

- **Jest 30** corre las pruebas; **React Testing Library** prueba componentes y páginas como las usa una persona (por rol, etiqueta y texto, con `user-event`); **MSW** intercepta `fetch` y responde la API REST y la GraphQL (`src/test/servidor.js`).
- Cada prueba puede cambiar la respuesta del servidor con `servidor.use(...)` para probar errores 500, errores GraphQL, listas vacías, sin conexión y respuestas lentas.
- `onUnhandledRequest: 'error'`: una llamada al backend sin mock hace fallar la prueba.

| Ubicación | Qué cubre |
|---|---|
| `src/utils.test.js` | Formato de precios, fechas, horas y duración. |
| `src/servicios/__tests__/` | Cliente de la API: caché, deduplicación, timeout, clasificación de errores, respaldo en `localStorage`, contador de carga. |
| `src/mocks/__tests__/` | Esquema GraphQL, handlers REST/GraphQL y modos de falla. |
| `src/context/__tests__/`, `src/hooks/__tests__/` | Estado del viaje y los hooks (`renderHook`). |
| `src/components/__tests__/` | Tarjetas, filtros, mensajes de error por tipo, menú, panel de pruebas y Layout. |
| `src/pages/__tests__/` | Las 6 páginas con datos de MSW y el flujo completo destino → vuelo → hotel → resumen → confirmar. |

## Linting

`npm run lint` ejecuta ESLint (reglas recomendadas de JavaScript, React y hooks de React) sobre la aplicación, las pruebas unitarias y las pruebas Cypress, con 0 errores. Configuración en `eslint.config.js`.

## Estructura

```
src/                         aplicación + pruebas unitarias (__tests__ junto al código)
├── test/                    configuración de Jest/MSW (servidor, fixtures, utilidades)
cypress/
├── e2e/                     6 archivos de pruebas E2E
└── support/                 comandos propios
cypress.config.js  jest.config.cjs  babel.config.cjs  eslint.config.js
docs/cobertura.txt
```

## Decisiones técnicas

- **MSW 2:** la versión 3 es solo ESM y no se carga bien en Jest.
- **`import.meta.env`:** Jest no lo soporta; se aisló en `src/config.js` y en las pruebas se reemplaza por `src/test/config.js`.
- **Cypress y MSW:** en E2E no se simula nada desde Cypress; se usa el mismo mock de MSW (service worker) con que corre la aplicación, de modo que se prueba el sistema completo tal como lo ve el usuario. Los fallos se provocan con los modos del mock (`viajes:modo-mock`).

Todos los datos (aerolíneas, hoteles, precios y fechas) son **ficticios**.
