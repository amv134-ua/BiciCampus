## ADDED Requirements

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
