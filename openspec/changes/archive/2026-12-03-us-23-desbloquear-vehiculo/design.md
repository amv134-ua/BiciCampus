# Design

## Context

US-22 dejó en `apps/api` las tablas `reserva` y `prestamo`, el reloj inyectable (`createApp(db, { ahora })`), `usuarioActual(req)` para `X-Usuario-Id` y las reglas R2, R4 y R5 como funciones puras en `src/domain/reservas.ts`. Aún no se puede crear un préstamo. Motivación y alcance: ver `proposal.md`; requisitos: ver `specs/prestamos/spec.md`. Decisiones aplicadas: Puerta 1 · E2 (4, 7, 8 y 14), Puerta 2 · US-6 y Puerta 2 · US-22.

## Goals / Non-Goals

**Goals:**
- Desbloquear un vehículo `DISPONIBLE` creando el préstamo `EN_CURSO` con las reglas R2, R4 y R5.
- Dejar el préstamo listo para devolver (US-27 a US-30) y para el límite de devoluciones libres (CR1).

**Non-Goals:**
- Desbloquear un vehículo reservado por el mismo usuario y consumir su reserva (US-26).
- R1 y R3 (US-24), orden global de validación (US-25), devolver y minutos (US-27 a US-30) y UI.

## Decisions

- **Reglas compartidas**: el desbloqueo reutiliza la lista de reglas de `reservas.ts` (R2 → R4 → R5) mediante una función `validarDesbloqueo`, de modo que US-24 inserte R1 y R3 en un solo sitio y US-25 verifique el orden en ambas operaciones. Orden en la ruta: usuario identificado → vehículo existe → R2 → R4 → R5.
- **R2 estricta por ahora**: solo `DISPONIBLE` pasa. Un vehículo `RESERVADO` por el propio usuario devuelve `VEHICULO_NO_DISPONIBLE` hasta que US-26 modifique este requisito (R2 «mismo usuario»); se anota aquí para que esa historia lo cambie con un `MODIFIED` sobre la capacidad `prestamos`.
- **Préstamo**: `src/domain/prestamos.ts` con `nuevoPrestamo(vehiculo, usuarioId, ahora, codigo)` puro: `inicio` = `ahora` en ISO UTC, `estacionOrigenId` = estación del vehículo, `estado` `EN_CURSO`, `excedido` false, `estacionDestinoId`, `fin` y `minutos` nulos.
- **Código `BC-XXXX`**: se genera en el repositorio con `crypto.randomInt` sobre el alfabeto `A-Z0-9` (4 caracteres) y se reintenta si choca con la restricción `UNIQUE` (un número acotado de intentos); un generador inyectable en las pruebas permite fijar valores. No se usa `Math.random` ni el reloj.
- **Id del préstamo**: `PR-` más un contador de cuatro cifras (`PR-0001`), calculado en la misma transacción, como el id de reserva (Puerta 2 · US-22, decisión 3).
- **Atomicidad**: crear el préstamo y pasar el vehículo a `EN_USO` con `estacion_id` nulo ocurre en una transacción; un rechazo no escribe nada (decisión 7). Se valida y se inserta dentro de la misma transacción para evitar el hueco M2 que quedó anotado en US-22.
- **Estación**: un vehículo `EN_USO` no tiene estación (E1); la estación de origen queda solo en el préstamo.
- **Respuesta**: 201 con el préstamo; `VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO` y `BATERIA_INSUFICIENTE` → 409; `VEHICULO_NO_ENCONTRADO` → 404; `ROL_NO_AUTORIZADO` → 422 (decisiones 4 y 6). Ruta con prefijo `/api`; sin cuerpo.
- **Validación de `:id`**: se valida el formato con `zod` en esta ruta, cerrando el hallazgo menor M1 de US-22 también para `/reservar` si se reutiliza el mismo esquema.

## Risks / Trade-offs

- [R2 estricta deja sin cubrir el desbloqueo de la propia reserva hasta US-26] → Es una dependencia declarada; los criterios de US-23 no lo piden y la épica lo asigna a US-26 en el reparto de reglas.
- [Colisión del código `BC-XXXX`] → 36⁴ ≈ 1,7 millones de valores con reintento ante `UNIQUE`; para 80 vehículos el riesgo es despreciable.
- [El préstamo creado aquí no tiene `zona_destino_id`] → CR1 (US-7) lo añade al devolver en zona; no afecta al desbloqueo.
