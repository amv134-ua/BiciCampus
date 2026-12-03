# Tasks

## 1. Bloqueo y semilla de u3 (US-36)

- [x] 1.1 Añadir `finBloqueo` y `contarExcesos30Dias` en `apps/api/src/domain/bloqueo.ts` (coherentes con `usuarioBloqueado`) y tests de dominio `[US-36] CA1` a `CA6` y de recuento de 30 días, con 30 días exactos incluidos; verificar con `npx vitest run apps/api/test/bloqueo.domain.test.ts`.
- [x] 1.2 Sembrar en `db/seed.ts` los dos préstamos excedidos de u3 (ids `PR-S001`/`PR-S002`, `fin` el 2-nov y el 20-nov a las 10:00 Europe/Madrid, `inicio` a las 21:00 de la noche anterior, 780 minutos, `importeCent` 600, `recargoCent` 500, bono `BASICO`) y ampliar `seed.test.ts`; verificar con `npx vitest run apps/api/test/seed.test.ts` y que el resto de tests siguen en verde.
- [x] 1.3 Test de API `apps/api/test/bloqueo.api.test.ts` con los escenarios `[US-36] CA1` a `CA6` de la spec `prestamos` (desbloquear con el reloj inyectado); verificar que pasan.

## 2. Contratar bono (US-37)

- [x] 2.1 Crear `apps/api/src/domain/bonos.ts` (`normalizarTipo`, `hastaDeBono`, `validarContratacion` con R7 «vigente o solapado») y su test de dominio `[US-37] …`; verificar con `npx vitest run apps/api/test/bonos.domain.test.ts`.
- [x] 2.2 Añadir en `repositorio.ts` el alta de bono (validación y alta en una transacción, id `BN-NNN`) y la ruta `POST /api/usuarios/:id/bonos` en `app.ts` con `zod` y el orden `NO_ES_TITULAR` → `PETICION_INVALIDA` → `FECHA_NO_PERMITIDA` → `BONO_YA_ACTIVO`; verificar con `apps/api/test/bonos.api.test.ts` (`[US-37] CA1` a `CA11`, 422/409 exactos y que un rechazo no guarda nada).

## 3. Mi cuenta en la API (US-38, US-39)

- [x] 3.1 Añadir en `repositorio.ts` la composición de la cuenta (bono vigente, préstamo en curso, `pagadoHoyCent`, `recargosHoyCent`, `bloqueadoHasta`, `excesos30Dias`, historial de 20) y la ruta `GET /api/usuarios/:id/cuenta` (solo el titular); verificar con `apps/api/test/cuenta.api.test.ts` (`[US-38] CA1` a `CA7`, `[US-39] CA1` a `CA8`).
- [x] 3.2 Comprobar que la cuenta de otro usuario y la petición sin usuario devuelven `NO_ES_TITULAR` y `ROL_NO_AUTORIZADO` (422) y no filtran datos; verificar con tests `[US-38] CA5`.

## 4. Interfaz (US-37, US-38, US-39)

- [x] 4.1 Crear `apps/web/src/MiCuenta.tsx` con el acceso desde la cabecera, total pagado, recargos, aviso de excesos o bloqueo, bono, viaje en curso e historial según la spec `interfaz-web`; verificar con tests de componente `[US-38] UI …` y `[US-39] UI …`.
- [x] 4.2 Añadir el formulario «Contratar bono» (etiquetas «Tipo de bono» y «Fecha de inicio», esta rellenada con la fecha de hoy), los mensajes `FECHA_NO_PERMITIDA` y `BONO_YA_ACTIVO` en `errores.ts` y el aviso de error a la vista; verificar con tests `[US-37] UI …`.
- [ ] 4.3 Comprobar a mano en `npm run dev` «Mi cuenta» con u1, u2 y u3 y contratar un bono (dentro del horario si procede) a 360 px sin desbordamiento; anotar el resultado en la PR (la hizo una persona el 2026-12-03, salvo los tres puntos de la enmienda 4.4 a 4.6).

## 4 bis. Enmienda tras la revisión v1 (Puerta 2, enmienda del 2026-12-03)

- [x] 4.4 Mostrar todas las fechas de la pantalla (bono, bloqueo, historial) en dd/mm/aaaa; verificar con tests `[US-38] UI …` y `[US-39] UI …` que fallan antes y pasan después.
- [x] 4.5 Añadir «Al segundo: 7 días bloqueada.» al aviso de un exceso (US-38 CA4); verificar con el test `[US-38] UI Aviso de un exceso`.
- [x] 4.6 Mostrar «Aún no has hecho ningún viaje» con el historial vacío; verificar con el test `[US-39] UI Historial vacío`.

## 5. Cierre del change

- [x] 5.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde.
