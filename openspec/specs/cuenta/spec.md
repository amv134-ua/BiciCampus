# cuenta Specification

## Purpose

Da al usuario una vista de su cuenta: bono vigente, viaje en curso, cargos del día, bloqueo por excesos e historial de viajes.

## Requirements

### Requirement: Consultar Mi cuenta
`GET /api/usuarios/:id/cuenta` SHALL responder 200 solo al propio usuario con: `bono` (el bono vigente hoy, `{ id, tipo, desde, hasta }`, o `null`), `prestamoEnCurso` (el préstamo `EN_CURSO` o `null`), `pagadoHoyCent`, `topeDiarioCent` (600), `recargosHoyCent`, `bloqueadoHasta` (instante ISO o `null`), `excesos30Dias` (número) e `historial`. Otro usuario MUST recibir `NO_ES_TITULAR` (422); sin usuario identificado, `ROL_NO_AUTORIZADO` (422).

#### Scenario: CA5 · Consultar la cuenta de otro usuario (US-38, R8)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 consulta `GET /api/usuarios/u2/cuenta`
- **THEN** recibe el error `NO_ES_TITULAR`

### Requirement: Total pagado hoy y recargos
`pagadoHoyCent` SHALL ser la suma de `importeCent` (tarifas) de los préstamos del usuario devueltos hoy en `Europe/Madrid`, que es lo que cuenta para el tope; `recargosHoyCent` la suma de `recargoCent` de esos préstamos. El precio de un bono MUST NOT sumarse.

#### Scenario: CA1 · Total pagado hoy sin bloqueo (US-38, R9)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y que u1 ya pagó 500 céntimos hoy en tarifas
- **WHEN** u1 consulta su cuenta
- **THEN** la cuenta indica `pagadoHoyCent` 500, `topeDiarioCent` 600, `recargosHoyCent` 0 y `bloqueadoHasta` nulo

#### Scenario: CA3 · Sin cargos hoy (US-38, R9)
- **GIVEN** que u1 no tiene cargos hoy
- **WHEN** u1 consulta su cuenta
- **THEN** la cuenta indica `pagadoHoyCent` 0, `recargosHoyCent` 0 y `bloqueadoHasta` nulo

#### Scenario: CA6 · Los recargos van aparte (US-38, R9)
- **GIVEN** que hoy u1 devolvió un préstamo excedido con `importeCent` 600 y `recargoCent` 500
- **WHEN** u1 consulta su cuenta
- **THEN** la cuenta indica `pagadoHoyCent` 600 y `recargosHoyCent` 500

#### Scenario: CA7 · El precio del bono no cuenta (US-38, R9)
- **GIVEN** que u2 no tiene viajes devueltos hoy
- **WHEN** u2 consulta su cuenta
- **THEN** la cuenta indica `pagadoHoyCent` 0

### Requirement: Bloqueo y excesos en la cuenta
`bloqueadoHasta` SHALL ser el instante en que termina el bloqueo activo (segundo exceso más 7 días) o `null` si no hay bloqueo, y `excesos30Dias` el número de préstamos excedidos con instante de exceso en los 30 días anteriores a ahora, hasta ahora, incluidos los 30 días exactos.

#### Scenario: CA2 · Bloqueo con su fecha de fin (US-38, R9, R5)
- **GIVEN** el reloj fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid) y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov, el segundo a las 10:00
- **WHEN** u3 consulta su cuenta
- **THEN** `bloqueadoHasta` es el 27-nov-2026 a las 10:00 (Europe/Madrid) y `excesos30Dias` es 2

#### Scenario: CA4 · Un exceso en los últimos 30 días (US-38, R5)
- **GIVEN** el reloj fijado en el miércoles 25-nov-2026 a las 09:10 y que u1 tiene un único préstamo excedido el 20-nov
- **WHEN** u1 consulta su cuenta
- **THEN** `excesos30Dias` es 1 y `bloqueadoHasta` es nulo

### Requirement: Bono, préstamo en curso e historial
`bono` SHALL ser el bono vigente hoy o `null` si no hay o está caducado. `prestamoEnCurso` SHALL ser el préstamo `EN_CURSO` o `null`. `historial` SHALL listar solo préstamos `FINALIZADO`, el más reciente primero por `fin`, con un máximo de 20, cada uno con `id`, `codigo`, `vehiculoId`, estaciones de origen y destino, `minutos`, `fin`, `importeCent`, `recargoCent` y `totalCent`; el préstamo en curso MUST NOT aparecer.

#### Scenario: CA1 · Bono vigente (US-39, R8)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u2 consulta su cuenta
- **THEN** `bono` es el `PLUS` del 2026-11-15 al 2026-12-14

#### Scenario: CA2 · Sin bono (US-39, R8)
- **GIVEN** el mismo contexto
- **WHEN** u1 consulta su cuenta
- **THEN** `bono` es nulo

#### Scenario: CA3 · Bono caducado (US-39, R8)
- **GIVEN** el mismo contexto (el `BASICO` de u3 acabó el 30-nov)
- **WHEN** u3 consulta su cuenta
- **THEN** `bono` es nulo

#### Scenario: CA4 · Viaje en curso (US-39, R8)
- **GIVEN** que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u1 consulta su cuenta
- **THEN** `prestamoEnCurso` es el préstamo de B-001 con su código `BC-XXXX`

#### Scenario: CA5 · Sin viaje en curso (US-39, R8)
- **GIVEN** que u1 no tiene ningún préstamo en curso
- **WHEN** u1 consulta su cuenta
- **THEN** `prestamoEnCurso` es nulo

#### Scenario: CA6 · Historial con el total, el más reciente primero (US-39, R8)
- **GIVEN** que u1 tiene dos préstamos finalizados: B-014 el 23-nov con 46 minutos y total 100 céntimos, y P-003 el 20-nov con 10 minutos y total 200 céntimos
- **WHEN** u1 consulta su cuenta
- **THEN** `historial` lista primero B-014 y después P-003, con código, vehículo, minutos y `totalCent`

#### Scenario: CA7 · El historial se limita a 20 viajes (US-39, R8)
- **GIVEN** que u1 tiene 21 préstamos finalizados en fechas distintas
- **WHEN** u1 consulta su cuenta
- **THEN** `historial` tiene 20 préstamos y no incluye el más antiguo

#### Scenario: CA8 · El préstamo en curso no está en el historial (US-39, R8)
- **GIVEN** que u1 tiene B-001 en curso desde las 09:10 y un préstamo finalizado de P-003
- **WHEN** u1 consulta su cuenta
- **THEN** `prestamoEnCurso` es B-001 y `historial` lista solo P-003
