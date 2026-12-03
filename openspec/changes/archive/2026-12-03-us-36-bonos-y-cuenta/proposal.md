# Proposal

## Why

El change A (`us-31-tarifas`) ya calcula el importe de cada préstamo y aplica el bono, pero un usuario no puede contratar un bono ni ver su bloqueo, sus cargos del día o su historial. E3 pide contratar un bono, penalizar los excesos reiterados y una vista «Mi cuenta». Es el segundo y último bloque de E3 (US-36 a US-39, issues #47 a #50).

## What Changes

- `POST /api/usuarios/:id/bonos` con `{ tipo, desde }`: contrata un bono de 30 días (`hasta` = `desde` + 29 días), solo el titular, con `FECHA_NO_PERMITIDA`, `BONO_YA_ACTIVO` y `NO_ES_TITULAR`. `tipo` acepta `BONO_BASICO`/`BONO_PLUS` y `BASICO`/`PLUS`; se guarda y devuelve como `BASICO`/`PLUS`.
- `GET /api/usuarios/:id/cuenta` («Mi cuenta», solo el titular): bono vigente, préstamo en curso, `pagadoHoyCent`, `topeDiarioCent`, `recargosHoyCent`, `bloqueadoHasta`, excesos de los últimos 30 días e historial (finalizados, el más reciente primero, máximo 20).
- Bloqueo (US-36): se fija con tests cuándo empieza y termina el bloqueo por 2 excesos en 30 días (ya calculado por E2/US-24) y se expone su fecha de fin. La semilla incluye los dos préstamos excedidos de u3 (2-nov y 20-nov, a las 10:00) que E0 describe y que faltaban.
- Interfaz: pantalla «Mi cuenta» con aviso de excesos o bloqueo, total pagado hoy, recargos, bono con botón «Contratar bono» (tipo y fecha de inicio), viaje en curso e historial.

## Capabilities

### New Capabilities
- `bonos`: contratar un bono (tipo, fecha de inicio, vigencia de 30 días, un solo bono vigente o solapado, solo el titular).
- `cuenta`: consulta de «Mi cuenta» (bono, préstamo en curso, cargos del día, bloqueo, excesos e historial).

### Modified Capabilities
- `prestamos`: requisito ADDED con el fin del bloqueo y los excesos sembrados de u3 (el cálculo ya existe en «Cálculo del bloqueo»; no cambia).
- `interfaz-web`: requisito ADDED con la pantalla «Mi cuenta» y el formulario de contratar bono.

## Impact

- `apps/api/src/domain/` (función pura de fin de bloqueo y reglas de contratación en un módulo nuevo `bonos.ts`; `bloqueo.ts` se amplía), `repositorio.ts`, `app.ts` (dos rutas), `db/seed.ts` (dos préstamos de u3).
- `apps/web`: pantalla «Mi cuenta», acceso desde la cabecera, catálogo de mensajes (`FECHA_NO_PERMITIDA`, `BONO_YA_ACTIVO`).
- Sin dependencias nuevas. Fuera de alcance: pagos reales, devolución libre (US-7), editar tarifas.
