# Design

## Context

El change A dejó la tabla `bono`, `bonosDelUsuario`, `importePagadoEnElDia`, `diaMadrid`, `bonoVigente` y el cálculo de excesos (`instantesDeExceso`, `usuarioBloqueado` en `domain/bloqueo.ts`, intervalo `[segundo, segundo + 7 d)`, ventana de 30 días inclusive). Ya existen `GET /api/prestamos/en-curso` y `prestamoEnCursoDelUsuario`. Usuario por `X-Usuario-Id`; errores `409`/`422` con `{ code, message }` (Puerta 1 de E3). La semilla no tiene los dos excesos de u3 que describe E0. Ver `proposal.md` para el motivo.

## Goals / Non-Goals

**Goals:** contratar bono, «Mi cuenta» (API y pantalla), fin de bloqueo visible, semilla completa de u3, todo con reglas puras y reloj inyectable.

**Non-Goals:** pagos, devolución libre (US-7), cambiar el cálculo del bloqueo de US-24, endpoint `GET /api/usuarios` (el selector de la web sigue con su constante).

## Decisions

1. **Reglas puras en `domain/bonos.ts`:** `normalizarTipo` (`BONO_BASICO`/`BASICO` → `BASICO`, ídem `PLUS`; otro valor → inválido), `hastaDeBono(desde)` = `desde` + 29 días sobre fecha pura `YYYY-MM-DD` (aritmética UTC, sin horas), `validarContratacion({ desde, hoy, bonos })` con el orden `FECHA_NO_PERMITIDA` → `BONO_YA_ACTIVO`. «Hoy» es `diaMadrid(ahora)`. Alternativa descartada: aritmética con `Date` locales (errores por cambio horario).
2. **R7 «vigente o solapado»:** hay conflicto si algún bono del usuario está vigente hoy (`desde <= hoy <= hasta`) **o** su rango `[desde, hasta]` solapa con el nuevo. Así `CA5` (u2, desde 15-dic) falla porque u2 está vigente hoy, y un bono futuro sin solape permite contratar. Comparación de cadenas ISO.
3. **Contratar:** `POST /api/usuarios/:id/bonos`. Orden: usuario identificado (`ROL_NO_AUTORIZADO`) → `NO_ES_TITULAR` → cuerpo con `zod` (`PETICION_INVALIDA`: `desde` con regex `YYYY-MM-DD` y fecha real) → `FECHA_NO_PERMITIDA` (422) → `BONO_YA_ACTIVO` (409). La validación de R7 y el alta van en una transacción (como en US-23). Id `BN-NNN` siguiente al máximo. Respuesta 201 `{ id, usuarioId, tipo, desde, hasta }`. El `:id` se valida con `zod` como en US-23.
4. **Cuenta:** `GET /api/usuarios/:id/cuenta` compone en el repositorio: `bonoVigente` a `ahora`; `prestamoEnCurso`; `pagadoHoyCent` con `importePagadoEnElDia`; `recargosHoyCent` análogo sumando `recargo_cent`; `bloqueadoHasta` y `excesos30Dias` con funciones puras nuevas en `bloqueo.ts` (`finBloqueo(excesos, ahora): Date | null` con la misma regla que `usuarioBloqueado`, que queda coherente con ella; `contarExcesos30Dias(excesos, ahora)` cuenta los de `[ahora − 30 d, ahora]`); `historial` de `prestamo` `FINALIZADO` por `fin` descendente, `LIMIT 20`. `bloqueadoHasta` es ISO UTC; la web lo formatea en `Europe/Madrid`. El historial devuelve el préstamo con `totalCent` (ya serializado por el change A).
5. **Semilla de u3:** dos préstamos `FINALIZADO` excedidos con `fin` 2026-11-02 y 2026-11-20 a las 10:00 Europe/Madrid, 780 minutos de duración (inicio a las 21:00 de la noche anterior, el 1-nov y el 19-nov, para respetar el horario 07:00–22:00 de E2 R1), bici de la semilla no usada por los escenarios (p. ej. B-010) y estación ST-01 de origen y destino. Importes con el `BASICO` vigente de u3 en esas fechas: `importeCent` 600 (2400 limitado al tope), `recargoCent` 500, `totalCent` 1100, `bonoAplicado` `BASICO`. Ids `PR-S001` y `PR-S002` y códigos `BC-SE01`/`BC-SE02`, para no alterar la numeración `PR-NNNN` que usan los tests.
6. **Interfaz:** componente `MiCuenta` con botón «Mi cuenta» en la cabecera (vista alternativa a la de estaciones, sin router). Formulario de contratar con `label` en cada control; errores con `AvisoError` (scroll y foco, decisión «Interfaz» 4) y catálogo `MENSAJES` ampliado con `FECHA_NO_PERMITIDA` y `BONO_YA_ACTIVO`. Todas las fechas mostradas (bono, bloqueo, historial) en dd/mm/aaaa con `Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid' })`; el campo «Fecha de inicio» del formulario sigue en `AAAA-MM-DD`, que es lo que envía la API. El campo «Fecha de inicio» viene rellenado con la fecha de hoy (Europe/Madrid, `YYYY-MM-DD`), editable. Tras contratar con éxito se vuelve a pedir la cuenta. Los datos de la cuenta se recargan al cambiar de usuario.
7. **Forma de la respuesta de «Mi cuenta»** (Puerta 1 de E3, decisión 1 dejó el detalle a esta spec): campos de la spec `cuenta`; `excesos30Dias` es número y `historial` incluye estaciones de origen y destino por id (la web las traduce a nombre con la lista de estaciones).

## Risks / Trade-offs

- [Los préstamos sembrados de u3 pueden romper tests que asumen «sin préstamos» tras sembrar] → se corrigen solo esas expectativas; ids `PR-S…` evitan cambiar la numeración.
- [`finBloqueo` duplica la regla de `usuarioBloqueado`] → se escribe una sola vez y `usuarioBloqueado` se apoya en ella (o un test asegura que coinciden en los casos de US-36).
- [Fechas de la semilla fijas en 2026] → igual que el resto de la semilla y los bonos de u2 y u3; el reloj de los tests es inyectable.
- [Sin `GET /api/usuarios`] → el selector sigue con constante (limitación aceptada en la Puerta 2 de `ui-e1-e2`).
