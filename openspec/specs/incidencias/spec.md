# incidencias Specification

## Purpose

TBD - created by archiving change us-40-reportar-incidencias. Update Purpose after archive.

## Requirements

### Requirement: Reportar una incidencia sobre un vehículo
`POST /api/vehiculos/:id/incidencias` con `{ tipo, descripcion }` SHALL, para un usuario identificado (cualquier rol) y un vehículo existente, crear una incidencia y responder 201 con `{ id, vehiculoId, usuarioId, tipo, gravedad, descripcion, estado, creadaEn, resueltaEn }`. `tipo` SHALL ser uno de `FRENOS`, `PINCHAZO`, `BATERIA`, `LUCES`, `CADENA`, `OTRO`. La incidencia SHALL quedar `ABIERTA`, con `creadaEn` igual a la hora del reloj y `resueltaEn` nulo. La `gravedad` SHALL derivarse del tipo: `GRAVE` para `FRENOS` y `PINCHAZO`; `LEVE` para `BATERIA`, `LUCES`, `CADENA` y `OTRO`. La `descripcion` se guarda recortada. El id tiene la forma `INC-NNNN`.

#### Scenario: [US-40] CA2 · Batería en patinete (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 reporta `BATERIA` en P-002 con la descripción «La batería se agota rápido»
- **THEN** la respuesta es 201 con tipo `BATERIA`, gravedad `LEVE` y estado `ABIERTA`

#### Scenario: [US-40] CA3 · La gravedad se deriva del tipo
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `<tipo>` en `<vehiculo>` con la descripción «Descripción válida»
- **THEN** la respuesta es 201 con tipo `<tipo>` y gravedad `<gravedad>`
- **AND** se cumple para `FRENOS` en B-007 (`GRAVE`), `PINCHAZO` en B-008 (`GRAVE`), `LUCES` en B-009 (`LEVE`), `CADENA` en B-010 (`LEVE`) y `OTRO` en B-011 (`LEVE`)

#### Scenario: [US-40] CA4 · La incidencia queda registrada
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `LUCES` en B-004 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201 con `vehiculoId` B-004, `usuarioId` u1, estado `ABIERTA`, `creadaEn` 2026-12-01 09:10 (Europe/Madrid) y `resueltaEn` nulo

#### Scenario: [US-40] CA9 · Cualquier usuario identificado puede reportar
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 (OPERARIO) o u5 (GESTOR) reportan `LUCES` en B-004 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201 con estado `ABIERTA`

### Requirement: Vehículo y usuario de la incidencia
Reportar SHALL exigir un usuario identificado por `X-Usuario-Id`; sin cabecera o con un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422. Un vehículo inexistente (o un `:id` mal formado) MUST responder `VEHICULO_NO_ENCONTRADO` con HTTP 404. Un rechazo MUST NOT crear ninguna incidencia.

#### Scenario: [US-40] CA5 · Vehículo inexistente
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta `LUCES` en B-999 con la descripción «Luz trasera no enciende»
- **THEN** recibe el error `VEHICULO_NO_ENCONTRADO` con HTTP 404

#### Scenario: [US-40] CA6 · Sin usuario identificado
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** se reporta `LUCES` en B-004 con la descripción «Luz trasera no enciende» sin cabecera `X-Usuario-Id`
- **THEN** recibe el error `ROL_NO_AUTORIZADO` con HTTP 422

### Requirement: Batería solo en patinetes
Reportar `BATERIA` sobre una bici MUST responder `TIPO_NO_APLICABLE` con HTTP 422 y MUST NOT crear la incidencia.

#### Scenario: [US-40] CA1 · Batería en bici (R2)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta `BATERIA` en B-005 con la descripción «Indicador sin carga»
- **THEN** recibe el error `TIPO_NO_APLICABLE`
- **AND** B-005 no tiene ninguna incidencia

### Requirement: Tipo y cuerpo de la petición
Un `tipo` ausente o que no sea uno de los seis valores, o un cuerpo ausente o JSON mal formado, MUST responder `PETICION_INVALIDA` con HTTP 422 (código de diseño de E4, sin código de épica) y MUST NOT crear la incidencia. Se comprueba antes que la descripción.

#### Scenario: [US-40] CA8 · Tipo inválido o ausente
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta el tipo «ROTO» en B-004 con la descripción «Luz trasera no enciende»
- **THEN** recibe el error `PETICION_INVALIDA`
- **AND** B-004 no tiene ninguna incidencia
- **AND** lo mismo ocurre si falta el campo `tipo` o el cuerpo está mal formado

### Requirement: Descripción de 5 a 200 caracteres
La `descripcion` SHALL ser obligatoria y tener de 5 a 200 caracteres **después de recortar** los espacios de los extremos. Una descripción ausente, no textual, de menos de 5 o de más de 200 caracteres MUST responder `DESCRIPCION_INVALIDA` con HTTP 422 y MUST NOT crear la incidencia.

#### Scenario: [US-41] CA1 · Descripción corta (R1)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta `OTRO` en B-005 con la descripción «mal»
- **THEN** recibe el error `DESCRIPCION_INVALIDA`
- **AND** B-005 no tiene ninguna incidencia

#### Scenario: [US-41] CA2 · Cuatro caracteres no bastan
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `OTRO` en B-005 con la descripción «Rota»
- **THEN** recibe el error `DESCRIPCION_INVALIDA`

#### Scenario: [US-41] CA3 · Cinco caracteres es el mínimo
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `OTRO` en B-005 con la descripción «Ruido»
- **THEN** la respuesta es 201 con estado `ABIERTA`

#### Scenario: [US-41] CA4 · Doscientos caracteres es el máximo
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `OTRO` en B-005 con una descripción de 200 caracteres
- **THEN** la respuesta es 201 con estado `ABIERTA`

#### Scenario: [US-41] CA5 · Doscientos un caracteres no se admite
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `OTRO` en B-005 con una descripción de 201 caracteres
- **THEN** recibe el error `DESCRIPCION_INVALIDA`

#### Scenario: [US-41] CA6 · Sin descripción
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `OTRO` en B-005 sin el campo `descripcion`
- **THEN** recibe el error `DESCRIPCION_INVALIDA`

#### Scenario: [US-41] CA7 · Descripción de solo espacios
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `OTRO` en B-005 con la descripción de 5 espacios
- **THEN** recibe el error `DESCRIPCION_INVALIDA`, porque recortada tiene 0 caracteres

### Requirement: Avería grave saca el vehículo de circulación
Una incidencia `GRAVE` SHALL pasar el vehículo a `AVERIADO` en la misma transacción que crea la incidencia, manteniendo su estación (un vehículo `AVERIADO` sigue ocupando dock). Si el vehículo estaba `RESERVADO`, la reserva `ACTIVA` sobre él SHALL pasar a `CANCELADA`. Si estaba `EN_USO`, el vehículo y el préstamo SHALL seguir como estaban. Si ya estaba `AVERIADO`, SHALL seguir `AVERIADO`. Si estaba `FUERA_DE_ESTACION`, SHALL pasar a `AVERIADO` conservando su `zonaId` (opción más simple de R5, decisión de la Puerta 2).

#### Scenario: [US-42] CA1 · Avería grave (R5)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta `PINCHAZO` en B-003 con la descripción «Rueda delantera pinchada»
- **THEN** la respuesta es 201 y B-003 pasa a `AVERIADO`
- **AND** B-003 permanece en ST-01

#### Scenario: [US-42] CA3 · Una avería grave anula la reserva (R5)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u2 tiene una reserva `ACTIVA` sobre B-020
- **WHEN** u1 reporta `FRENOS` en B-020 con la descripción «Freno suelto sin fuerza»
- **THEN** B-020 pasa a `AVERIADO` y la reserva de u2 pasa a `CANCELADA`
- **AND** u2 al desbloquear B-020 recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** u2 al reservar B-021 recibe 201

#### Scenario: [US-42] CA4 · Una avería grave en un vehículo en uso no corta el viaje (R5)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 tiene B-006 `EN_USO` con un préstamo `EN_CURSO`
- **WHEN** u2 reporta `FRENOS` en B-006 con la descripción «Freno trasero sin respuesta»
- **THEN** la respuesta es 201 y B-006 sigue `EN_USO`
- **AND** el préstamo de u1 sigue `EN_CURSO`

#### Scenario: [US-42] CA7 · Una avería grave sobre un vehículo ya averiado (R5)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 reporta `PINCHAZO` en B-060 con la descripción «Rueda trasera pinchada»
- **THEN** la respuesta es 201 y B-060 sigue `AVERIADO`

#### Scenario: [US-42] CA9 · Una avería grave sobre un vehículo fuera de estación
- **GIVEN** el reloj y el estado semilla de la regla anterior y que B-012 está `FUERA_DE_ESTACION` en la zona `Z-01`
- **WHEN** u1 reporta `PINCHAZO` en B-012 con la descripción «Rueda trasera pinchada»
- **THEN** B-012 pasa a `AVERIADO` y conserva `zonaId` `Z-01` y `estacionId` nulo

### Requirement: Avería leve no cambia el estado
Una incidencia `LEVE` MUST NOT cambiar el estado del vehículo ni de su reserva ni de su préstamo.

#### Scenario: [US-42] CA2 · Avería leve (R6)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta `LUCES` en B-004 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201 y B-004 sigue `DISPONIBLE`

#### Scenario: [US-42] CA5 · Una avería leve no anula la reserva (R6)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u2 tiene una reserva `ACTIVA` sobre B-020
- **WHEN** u1 reporta `LUCES` en B-020 con la descripción «Luz delantera floja»
- **THEN** B-020 sigue `RESERVADO` y la reserva de u2 sigue `ACTIVA`

#### Scenario: [US-42] CA6 · Una avería leve no cambia un vehículo en uso (R6)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 tiene B-006 `EN_USO` con un préstamo `EN_CURSO`
- **WHEN** u2 reporta `LUCES` en B-006 con la descripción «Luz delantera floja»
- **THEN** B-006 sigue `EN_USO`

### Requirement: La ficha muestra el vehículo averiado
La ficha de la estación (`GET /api/estaciones/:id`) SHALL mostrar un vehículo con avería grave como `AVERIADO` y `reservable` false.

#### Scenario: [US-42] CA8 · La ficha muestra el vehículo averiado (R5)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 reportó `PINCHAZO` en B-003
- **WHEN** u2 consulta la ficha de ST-01
- **THEN** B-003 aparece `AVERIADO` con `reservable` false

### Requirement: Sin incidencias duplicadas
Un usuario MUST NOT reportar el mismo `tipo` sobre el mismo vehículo si ya tiene una incidencia suya `ABIERTA` o `EN_REPARACION` sobre él: se responde `INCIDENCIA_DUPLICADA` con HTTP 409 y no se crea nada. Otro vehículo, otro tipo, otro usuario o una incidencia anterior `RESUELTA` no son duplicada.

#### Scenario: [US-44] CA1 · Duplicada (R3)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 reportó `LUCES` en B-004 con la descripción «Luz trasera no enciende» y sigue `ABIERTA`
- **WHEN** u1 repite `LUCES` en B-004 con la descripción «Sigue sin encender»
- **THEN** recibe el error `INCIDENCIA_DUPLICADA`

#### Scenario: [US-44] CA2 · El mismo tipo en otro vehículo se admite
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004 y sigue `ABIERTA`
- **WHEN** u1 reporta `LUCES` en B-005 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201

#### Scenario: [US-44] CA3 · Otro tipo en el mismo vehículo se admite
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004 y sigue `ABIERTA`
- **WHEN** u1 reporta `CADENA` en B-004 con la descripción «Cadena suelta al pedalear»
- **THEN** la respuesta es 201

#### Scenario: [US-44] CA4 · Otro usuario puede reportar lo mismo
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004 y sigue `ABIERTA`
- **WHEN** u2 reporta `LUCES` en B-004 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201

#### Scenario: [US-44] CA5 · Una incidencia en reparación sigue sin resolver
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004 y está `EN_REPARACION`
- **WHEN** u1 repite `LUCES` en B-004 con la descripción «Sigue sin encender»
- **THEN** recibe el error `INCIDENCIA_DUPLICADA`

#### Scenario: [US-44] CA6 · Una incidencia resuelta permite reportar de nuevo
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004 y está `RESUELTA`
- **WHEN** u1 reporta `LUCES` en B-004 con la descripción «Vuelve a fallar la luz»
- **THEN** la respuesta es 201 con estado `ABIERTA`

### Requirement: Máximo de 5 incidencias por usuario y día
Un usuario SHALL poder crear como máximo 5 incidencias por día natural en `Europe/Madrid`. Cuentan todas las incidencias creadas ese día por el usuario, también las `RESUELTAS`; las rechazadas no se crean y no cuentan. La sexta MUST responder `LIMITE_INCIDENCIAS` con HTTP 409 y no crear nada. Si coinciden duplicada y límite, MUST responder `INCIDENCIA_DUPLICADA`.

#### Scenario: [US-45] CA1 · La quinta incidencia del día se admite (R4)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 ya reportó 4 incidencias hoy en B-004, B-005, B-007 y B-008
- **WHEN** u1 reporta `LUCES` en B-009 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201

#### Scenario: [US-45] CA2 · La sexta incidencia del día se rechaza (R4)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 ya reportó 5 incidencias hoy en B-004, B-005, B-007, B-008 y B-009
- **WHEN** u1 reporta `LUCES` en B-010 con la descripción «Luz trasera no enciende»
- **THEN** recibe el error `LIMITE_INCIDENCIAS`
- **AND** B-010 no tiene ninguna incidencia

#### Scenario: [US-45] CA3 · Al día siguiente se puede volver a reportar
- **GIVEN** que u1 reportó 5 incidencias el martes 1-dic-2026 y que el reloj está fijado en el miércoles 2-dic-2026 a las 09:10
- **WHEN** u1 reporta `LUCES` en B-010 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201

#### Scenario: [US-45] CA4 · El límite es por usuario
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y que u1 ya reportó 5 incidencias hoy
- **WHEN** u2 reporta `LUCES` en B-010 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201

#### Scenario: [US-45] CA5 · Las incidencias ya resueltas también cuentan
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 ya reportó 5 incidencias hoy y las 5 están `RESUELTAS`
- **WHEN** u1 reporta `LUCES` en B-010 con la descripción «Luz trasera no enciende»
- **THEN** recibe el error `LIMITE_INCIDENCIAS`

#### Scenario: [US-45] CA6 · Una incidencia rechazada no cuenta
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 ya reportó 4 incidencias hoy y un reporte suyo fue rechazado por `DESCRIPCION_INVALIDA`
- **WHEN** u1 reporta `LUCES` en B-009 con la descripción «Luz trasera no enciende»
- **THEN** la respuesta es 201

#### Scenario: [US-45] CA7 · Duplicada y límite a la vez: primero la duplicada
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 ya reportó 5 incidencias hoy, una de ellas `LUCES` en B-004 sin resolver
- **WHEN** u1 repite `LUCES` en B-004 con la descripción «Sigue sin encender»
- **THEN** recibe el error `INCIDENCIA_DUPLICADA`

### Requirement: Orden de validación al reportar
Reportar SHALL validar en este orden y responder el primer fallo: usuario identificado (`ROL_NO_AUTORIZADO`) → vehículo existente (`VEHICULO_NO_ENCONTRADO`) → petición (`PETICION_INVALIDA`) → descripción (`DESCRIPCION_INVALIDA`) → tipo aplicable (`TIPO_NO_APLICABLE`) → duplicada (`INCIDENCIA_DUPLICADA`) → límite (`LIMITE_INCIDENCIAS`). La validación y el alta SHALL ejecutarse en una sola transacción.

#### Scenario: [US-40] CA10 · Descripción inválida antes que tipo no aplicable
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 reporta `BATERIA` en B-005 con la descripción «mal»
- **THEN** recibe el error `DESCRIPCION_INVALIDA`

### Requirement: Incidencia sembrada de E4
La semilla SHALL crear una incidencia `INC-0001` de tipo `FRENOS`, gravedad `GRAVE`, estado `ABIERTA`, sobre B-060, de u2, con `creadaEn` el 29-nov-2026, `resueltaEn` nulo y la descripción «Freno trasero sin respuesta». MUST ser repetible con `npm run seed` sin duplicarla.

#### Scenario: [US-40] CA11 · La semilla incluye la incidencia de B-060
- **WHEN** se ejecuta la semilla (dos veces)
- **THEN** existe exactamente una incidencia, `INC-0001`, con los datos indicados

### Requirement: Solo el operario consulta la cola
`GET /api/incidencias` SHALL responder 200 solo a un usuario `OPERARIO`. Cualquier otro rol, la ausencia de la cabecera `X-Usuario-Id` o un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422 y MUST NOT devolver ninguna incidencia. La respuesta es un array de incidencias con los campos `{ id, vehiculoId, usuarioId, tipo, gravedad, descripcion, estado, creadaEn, resueltaEn }`.

#### Scenario: [US-46] CA1 · Permisos (R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 (USUARIO) consulta `GET /api/incidencias`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-46] CA2 · El gestor tampoco ve la cola (R8)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u5 (GESTOR) consulta `GET /api/incidencias`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-46] CA10 · Sin usuario identificado
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** se consulta `GET /api/incidencias` sin cabecera `X-Usuario-Id`
- **THEN** recibe el error `ROL_NO_AUTORIZADO` con HTTP 422

#### Scenario: [US-46] CA3 · Cola de la semilla (R8)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 (OPERARIO) consulta `GET /api/incidencias?estado=ABIERTA`
- **THEN** recibe una sola incidencia: B-060, `FRENOS`, `GRAVE`, `ABIERTA`, «Freno trasero sin respuesta», reportada por u2 el 29-nov-2026

### Requirement: Orden de la cola
La cola SHALL ordenarse por gravedad (`GRAVE` antes que `LEVE`), después por antigüedad (`creadaEn` menor primero) y, en empate, por id ascendente.

#### Scenario: [US-46] CA4 · La gravedad va antes que la antigüedad (R10)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que existe una incidencia `LEVE` de `LUCES` sobre B-004 creada el 28-nov-2026
- **WHEN** u4 consulta `GET /api/incidencias?estado=ABIERTA`
- **THEN** la lista es B-060 y después B-004

#### Scenario: [US-46] CA5 · Con la misma gravedad, por antigüedad (R10)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que existen dos incidencias `LEVE` `ABIERTA`: B-004 creada el 28-nov-2026 y B-005 creada el 30-nov-2026
- **WHEN** u4 consulta `GET /api/incidencias?estado=ABIERTA`
- **THEN** la lista es B-060, B-004 y B-005

#### Scenario: [US-46] CA11 · Misma gravedad y misma fecha: por id
- **GIVEN** el reloj y el estado semilla de la regla anterior y dos incidencias `LEVE` con el mismo `creadaEn`
- **WHEN** u4 consulta `GET /api/incidencias?estado=ABIERTA`
- **THEN** la de id menor sale antes

### Requirement: Filtro por estado de la cola
`GET /api/incidencias?estado=<estado>` SHALL devolver solo las incidencias de ese estado. Sin `estado`, SHALL devolver todas (también las `RESUELTAS`) con el mismo orden. Un `estado` que no sea `ABIERTA`, `EN_REPARACION` o `RESUELTA` (incluido vacío) MUST responder `FILTRO_INVALIDO` con HTTP 422. El rol se comprueba antes que el filtro.

#### Scenario: [US-46] CA6 · Filtro por estado (R8)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que la incidencia de B-060 está `EN_REPARACION` y la de B-004 está `ABIERTA`
- **WHEN** u4 consulta `GET /api/incidencias?estado=EN_REPARACION`
- **THEN** la lista contiene solo la de B-060

#### Scenario: [US-46] CA7 · Estado de filtro inválido (R8)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 consulta `GET /api/incidencias?estado=PENDIENTE`
- **THEN** recibe el error `FILTRO_INVALIDO`

#### Scenario: [US-46] CA9 · Sin filtro se devuelven todas (R8, R10)
- **GIVEN** el reloj y el estado semilla de la regla anterior, que la incidencia de B-060 está `EN_REPARACION` y que existen una `LEVE` `ABIERTA` sobre B-004 creada el 28-nov-2026 y una `LEVE` `RESUELTA` sobre B-005 creada el 27-nov-2026
- **WHEN** u4 consulta `GET /api/incidencias`
- **THEN** la lista es B-060, B-005 y B-004

### Requirement: Cambiar el estado de una incidencia
`PATCH /api/incidencias/:id` con `{ estado }` SHALL poder hacerlo solo un `OPERARIO` y responder 200 con la incidencia actualizada. El ciclo de vida SHALL ser `ABIERTA` → `EN_REPARACION` → `RESUELTA`: cualquier otro cambio (saltar un paso, volver atrás, reabrir una resuelta o repetir el estado actual) MUST responder `TRANSICION_INVALIDA` con HTTP 409 y MUST NOT cambiar la incidencia ni el vehículo. Al pasar a `RESUELTA`, `resueltaEn` SHALL ser la hora del reloj. Validaciones en este orden: rol (`ROL_NO_AUTORIZADO` 422) → incidencia existente (`INCIDENCIA_NO_ENCONTRADA` 404; un `:id` mal formado cuenta como inexistente) → cuerpo (`estado` ausente o distinto de los tres valores, o cuerpo mal formado: `PETICION_INVALIDA` 422) → transición.

#### Scenario: [US-47] CA1 · Salto (R9)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u4 pasa la incidencia de B-060 de `ABIERTA` a `RESUELTA`
- **THEN** recibe el error `TRANSICION_INVALIDA`
- **AND** la incidencia sigue `ABIERTA` y B-060 sigue `AVERIADO`

#### Scenario: [US-47] CA2 · Tomar la incidencia (R9)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 pasa la incidencia de B-060 de `ABIERTA` a `EN_REPARACION`
- **THEN** la respuesta es 200, la incidencia queda `EN_REPARACION` y B-060 sigue `AVERIADO`

#### Scenario: [US-47] CA3 · Vuelta atrás (R9)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que la incidencia de B-060 está `EN_REPARACION`
- **WHEN** u4 la pasa a `ABIERTA`
- **THEN** recibe el error `TRANSICION_INVALIDA` y sigue `EN_REPARACION`

#### Scenario: [US-47] CA4 · Una incidencia resuelta no se reabre (R9)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que la incidencia de B-060 está `RESUELTA`
- **WHEN** u4 la pasa a `EN_REPARACION`
- **THEN** recibe el error `TRANSICION_INVALIDA` y sigue `RESUELTA`

#### Scenario: [US-47] CA5 · Mismo estado (R9)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 pasa la incidencia de B-060 de `ABIERTA` a `ABIERTA`
- **THEN** recibe el error `TRANSICION_INVALIDA`

#### Scenario: [US-47] CA6 · Solo el operario cambia el estado (R8)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u1 (o u5) pasa la incidencia de B-060 de `ABIERTA` a `EN_REPARACION`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`
- **AND** la incidencia sigue `ABIERTA`

#### Scenario: [US-47] CA7 · Incidencia inexistente (R8)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 cambia el estado de una incidencia que no existe
- **THEN** recibe el error `INCIDENCIA_NO_ENCONTRADA` con HTTP 404

#### Scenario: [US-47] CA9 · Estado inválido o ausente
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 envía `PATCH` a la incidencia de B-060 con el estado «CERRADA», o sin el campo `estado`
- **THEN** recibe el error `PETICION_INVALIDA` y la incidencia sigue `ABIERTA`

### Requirement: Resolver devuelve el vehículo a servicio
Al pasar una incidencia a `RESUELTA`, en la misma transacción: si el vehículo está `AVERIADO` y no quedan incidencias `GRAVE` sin resolver (`ABIERTA` o `EN_REPARACION`), SHALL volver a `DISPONIBLE` en su estación; si no tiene estación (estaba `FUERA_DE_ESTACION`) y conserva `zonaId`, SHALL volver a `FUERA_DE_ESTACION` en esa zona. Un vehículo que no esté `AVERIADO` (p. ej. `DISPONIBLE`, `RESERVADO` o `EN_USO`) MUST NOT cambiar de estado. Pasar a `EN_REPARACION` MUST NOT cambiar el vehículo.

#### Scenario: [US-48] CA1 · Resolver (R11)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u4 pasa la incidencia de B-060 a `EN_REPARACION` y luego a `RESUELTA`
- **THEN** B-060 vuelve a `DISPONIBLE` en ST-08
- **AND** la incidencia queda `RESUELTA` con `resueltaEn` 09:10

#### Scenario: [US-48] CA2 · Si quedan graves sin resolver sigue averiado (R11)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `PINCHAZO` en B-060 y sigue `ABIERTA`
- **WHEN** u4 resuelve la incidencia de `FRENOS` de B-060
- **THEN** B-060 sigue `AVERIADO`
- **AND** al resolver también la de `PINCHAZO`, B-060 vuelve a `DISPONIBLE` en ST-08

#### Scenario: [US-48] CA3 · Resolver una leve no libera el vehículo averiado (R11)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-060 y sigue `ABIERTA`
- **WHEN** u4 resuelve la incidencia de `LUCES` de B-060
- **THEN** B-060 sigue `AVERIADO` (la de `FRENOS`, `GRAVE`, sigue sin resolver)

#### Scenario: [US-48] CA4 · Resolver una leve en un vehículo disponible no lo cambia (R11)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 reportó `LUCES` en B-004
- **WHEN** u4 la resuelve
- **THEN** B-004 sigue `DISPONIBLE` en ST-01

#### Scenario: [US-48] CA8 · Resolver la última grave con el vehículo fuera de estación
- **GIVEN** el reloj y el estado semilla de la regla anterior y que B-012 está `AVERIADO` sin estación en la zona `Z-01` con una sola incidencia `GRAVE` `EN_REPARACION`
- **WHEN** u4 la resuelve
- **THEN** B-012 queda `FUERA_DE_ESTACION` en la zona `Z-01`

#### Scenario: [US-48] CA9 · Resolver la última grave con el vehículo en uso
- **GIVEN** el reloj y el estado semilla de la regla anterior, que u1 tiene B-006 `EN_USO` con un préstamo `EN_CURSO` y que existe una incidencia `GRAVE` `EN_REPARACION` sobre B-006
- **WHEN** u4 la resuelve
- **THEN** B-006 sigue `EN_USO` y el préstamo sigue `EN_CURSO`
- **AND** al devolver el préstamo en ST-05, B-006 queda `DISPONIBLE`

#### Scenario: [US-48] CA7 · La ficha muestra el vehículo disponible tras resolver (R11)
- **GIVEN** el reloj y el estado semilla de la regla anterior
- **WHEN** u4 resuelve la incidencia de B-060 y se consulta la ficha de ST-08
- **THEN** B-060 aparece `DISPONIBLE`

### Requirement: Resolver una incidencia de batería recarga el patinete
Al resolver una incidencia de tipo `BATERIA`, la batería del patinete SHALL pasar a 100, aunque el vehículo siga `AVERIADO`. Resolver otro tipo MUST NOT cambiar la batería.

#### Scenario: [US-48] CA5 · Resolver la batería deja el patinete al 100 % (R11)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 reportó `BATERIA` en P-018 (batería 19) y sigue `ABIERTA`
- **WHEN** u4 la pasa a `EN_REPARACION` y luego a `RESUELTA`
- **THEN** la batería de P-018 pasa de 19 a 100 y P-018 sigue `DISPONIBLE`
- **AND** P-018 aparece con `reservable` verdadero y sin la marca «batería baja»

#### Scenario: [US-48] CA6 · La batería se recarga aunque siga averiado (R11)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que P-002 (batería 96) tiene una incidencia `FRENOS` `GRAVE` `ABIERTA` y otra de `BATERIA`
- **WHEN** u4 resuelve la de `BATERIA`
- **THEN** la batería de P-002 pasa a 100 y P-002 sigue `AVERIADO`
