# bonos Specification

## Purpose

Permite al usuario contratar un bono de 30 días con ventajas de tarifa, con un único bono vigente o solapado a la vez y solo para sí mismo.

## Requirements

### Requirement: Contratar un bono
`POST /api/usuarios/:id/bonos` con `{ tipo, desde }` SHALL crear un bono del usuario y responder 201 con `{ id, usuarioId, tipo, desde, hasta }`, donde `hasta` es `desde` más 29 días (30 días en total) y `desde` tiene formato `YYYY-MM-DD`. `tipo` acepta `BONO_BASICO` y `BONO_PLUS` y también `BASICO` y `PLUS`; se guarda y se devuelve como `BASICO` o `PLUS`. `desde` MUST NOT ser anterior al día de hoy en `Europe/Madrid`; si lo es, responde `FECHA_NO_PERMITIDA` con HTTP 422.

#### Scenario: CA2 · Bono pasado (US-37, R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 contrata un `BONO_PLUS` desde el 30-nov con `POST /api/usuarios/u1/bonos`
- **THEN** recibe el error `FECHA_NO_PERMITIDA` y u1 no tiene ningún bono

#### Scenario: CA3 · Bono ok (US-37, R6)
- **GIVEN** el mismo contexto
- **WHEN** u1 contrata un `BONO_PLUS` desde el 1-dic
- **THEN** la respuesta es 201 con `tipo` `PLUS`, `desde` 2026-12-01 y `hasta` 2026-12-30

#### Scenario: CA8 · El tipo también se acepta como BASICO o PLUS (US-37, R6)
- **GIVEN** el mismo contexto
- **WHEN** u1 contrata un `PLUS` desde el 1-dic
- **THEN** la respuesta es 201 con `tipo` `PLUS`, `desde` 2026-12-01 y `hasta` 2026-12-30

#### Scenario: CA7 · Con el bono caducado se puede contratar uno nuevo (US-37, R6, R7)
- **GIVEN** el mismo contexto (el `BASICO` de u3 acabó el 30-nov)
- **WHEN** u3 contrata un `BONO_BASICO` desde el 1-dic
- **THEN** la respuesta es 201 con `tipo` `BASICO`, `desde` 2026-12-01 y `hasta` 2026-12-30

### Requirement: Un solo bono vigente o solapado
No se SHALL poder contratar un bono si el usuario ya tiene otro vigente hoy o cuyo periodo se solapa con el nuevo: responde `BONO_YA_ACTIVO` con HTTP 409 y no se guarda nada. Un bono vigente hoy impide contratar otro aunque el nuevo empiece cuando acabe el actual.

#### Scenario: CA1 · Bono solapado (US-37, R7)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1 (`PLUS` de u2 del 15-nov al 14-dic)
- **WHEN** u2 contrata un `BONO_BASICO` desde el 10-dic
- **THEN** recibe el error `BONO_YA_ACTIVO`

#### Scenario: CA4 · Bono ya vigente (US-37, R7)
- **GIVEN** el mismo contexto
- **WHEN** u2 contrata un `BONO_PLUS` desde el 1-dic
- **THEN** recibe el error `BONO_YA_ACTIVO`

#### Scenario: CA5 · Aunque empiece cuando acabe el actual (US-37, R7)
- **GIVEN** el mismo contexto
- **WHEN** u2 contrata un `BONO_PLUS` desde el 15-dic
- **THEN** recibe el error `BONO_YA_ACTIVO`

### Requirement: Solo el titular contrata su bono
Solo el usuario `:id` SHALL poder contratar su bono; otro usuario MUST recibir `NO_ES_TITULAR` con HTTP 422 y no se guarda nada. Sin cabecera `X-Usuario-Id` o con un usuario desconocido responde `ROL_NO_AUTORIZADO` (422).

#### Scenario: CA6 · Contratar el bono de otro usuario (US-37, R8)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 contrata un `BONO_PLUS` desde el 1-dic con `POST /api/usuarios/u2/bonos`
- **THEN** recibe el error `NO_ES_TITULAR` y u2 no tiene ningún bono nuevo

### Requirement: Cuerpo del bono y orden de validación
Un cuerpo con `tipo` fuera de `BONO_BASICO`/`BONO_PLUS`/`BASICO`/`PLUS`, o con `desde` ausente, de otro formato o que no sea una fecha real, SHALL responder `PETICION_INVALIDA` con HTTP 422 y no guardar nada. El orden de validación SHALL ser `NO_ES_TITULAR`, `PETICION_INVALIDA`, `FECHA_NO_PERMITIDA`, `BONO_YA_ACTIVO`.

#### Scenario: CA9 · Tipo inválido (US-37)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10
- **WHEN** u1 contrata un bono de tipo `TRIMESTRAL` desde el 1-dic
- **THEN** recibe el error `PETICION_INVALIDA`

#### Scenario: CA10 · Fecha ausente o con otro formato (US-37)
- **GIVEN** el mismo contexto
- **WHEN** u1 contrata un `BONO_PLUS` sin `desde`
- **THEN** recibe el error `PETICION_INVALIDA`

#### Scenario: CA11 · El titular se comprueba antes que la fecha (US-37, R8, R6)
- **GIVEN** el mismo contexto
- **WHEN** u1 contrata un `BONO_PLUS` desde el 30-nov con `POST /api/usuarios/u2/bonos`
- **THEN** recibe el error `NO_ES_TITULAR`
