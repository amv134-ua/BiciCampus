# Tasks

## 1. Dominio del panel (US-49 a US-52)

- [x] 1.1 Crear `apps/api/src/domain/panel.ts` con las funciones puras `calcularDisponibilidad` (redondeo entero y 0 con denominador 0), `contarViajesHoy`, `ingresosHoyCent`, `desgloseIncidencias` y `topSalidas` (ventana estricta de 7 días, orden por salidas y luego id, máximo 3) y su test `apps/api/test/panel.domain.test.ts` (`[US-49] CA1`, `CA5`, `CA6`, `CA8`; `[US-50] CA1` a `CA7`; `[US-51] CA1` a `CA5`; `[US-52] CA1` a `CA6` y `CA8` con datos preparados); verificar con `npx vitest run apps/api/test/panel.domain.test.ts`.

## 2. API del panel (US-49 a US-52)

- [ ] 2.1 Añadir en `repositorio.ts` `datosDelPanel(db, ahora)` (una transacción de lectura que reúne vehículos, préstamos, incidencias y nombres de estaciones y delega en el dominio) y la ruta `GET /api/panel` en `app.ts` con la comprobación de rol `GESTOR` antes de calcular (`ROL_NO_AUTORIZADO` 422); verificar con `apps/api/test/panel.api.test.ts` (`[US-49] CA1` a `CA6`, `CA8`, `CA9`; `[US-50] CA1` a `CA7`; `[US-51] CA1` a `CA5`; `[US-52] CA1` a `CA6`, `CA8`) con el reloj inyectado, viajes hechos con las operaciones reales o con SQL directo, y que la respuesta tiene exactamente los campos de la spec.

## 3. Interfaz (US-49 a US-52)

- [ ] 3.1 En `apps/web/src/api.ts` añadir el tipo `Panel` y `api.panel()`; crear `apps/web/src/PanelFlota.tsx` con el título «Panel de flota · hoy dd/mm», los indicadores («Disponibilidad», «Viajes hoy», «Ingresos», «Incidencias n (m grave/graves)») y la línea «Top salidas (7 d): …» (o «sin salidas»), con `AvisoError` y «Cargando el panel…»; verificar con tests de componente `[US-49] UI …`, `[US-50] UI …`, `[US-51] UI …` y `[US-52] UI …` en `apps/web/src/PanelFlota.test.tsx` (o `App.test.tsx`).
- [ ] 3.2 Añadir el botón «Panel de flota» en `Cabecera.tsx` y la vista en `App.tsx`, visible solo si el usuario elegido es `GESTOR`, excluyente con «Mi cuenta», que se cierra al cambiar a un usuario no gestor; verificar con los tests `[US-49] UI El botón solo aparece para el gestor` y `[US-49] UI Título del panel`, y que los tests de «Mi cuenta» (`[US-38] UI`) siguen en verde.
- [ ] 3.3 Comprobar a mano en `npm run dev` con u5: el panel con los datos semilla (Disponibilidad 100,0 %, Viajes hoy 0, Ingresos 0,00 €, Incidencias 1 (1 grave), top sin salidas), tras desbloquear y devolver una bici con u1, con una incidencia nueva de u1, que u1 y u4 no ven el botón, y la vista a 360 px sin desbordamiento. La hace una persona; el implementador no marca esta casilla y el resultado se anota en la PR.

## 4. Cierre del change

- [ ] 4.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde.
