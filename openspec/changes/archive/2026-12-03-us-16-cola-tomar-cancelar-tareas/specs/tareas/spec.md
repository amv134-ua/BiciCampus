# Spec Delta

## MODIFIED Requirements

### Requirement: Ejecutar el proceso de rebalanceo
`POST /api/rebalanceo/ejecutar` SHALL evaluar con el reloj inyectado cada estación activa y los vehículos fuera de estación, crear las tareas `REPONER`, `RETIRAR`, `RECOGER` y `RECARGAR` que correspondan y responder 200 con `{ tareasCreadas, tareasCanceladas }` (enteros; `tareasCreadas` cuenta todas las tareas nuevas de la ejecución y `tareasCanceladas` las tareas `PENDIENTE` que la ejecución pasa a `CANCELADA`, según el requisito de cancelación de tareas obsoletas). Solo un usuario `OPERARIO` o `GESTOR` identificado por `X-Usuario-Id` puede ejecutarlo: cualquier otro rol, la ausencia de la cabecera o un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422 y MUST NOT crear ninguna tarea. Las estaciones inactivas MUST NOT evaluarse. El proceso SHALL ejecutarse solo en horario de servicio, de 07:00 a 22:00 en `Europe/Madrid` con el intervalo `[07:00, 22:00)` (las 07:00 dentro, las 22:00 fuera); fuera de ese horario MUST responder 200 con `{ tareasCreadas: 0, tareasCanceladas: 0 }` sin evaluar ninguna estación y sin error. El rol se comprueba antes que el horario.

#### Scenario: [US-12] CA5 · Un USUARIO no puede ejecutar el proceso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO`
- **WHEN** u1 (USUARIO) ejecuta el proceso de rebalanceo
- **THEN** recibe el error `ROL_NO_AUTORIZADO` y no existe ninguna tarea

#### Scenario: [US-12] CA6 · La respuesta cuenta las tareas creadas
- **GIVEN** el reloj y el estado de la regla anterior
- **WHEN** u4 (OPERARIO) ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 3 y `tareasCanceladas` 0: la `REPONER` de ST-07 del escenario CA1 y las `RECARGAR` de P-019 y P-020 (P-018 está `EN_USO` y no genera recarga)

#### Scenario: [US-14] CA9 · Un GESTOR puede ejecutar el proceso y recibe el recuento
- **GIVEN** el reloj y el estado de la regla anterior
- **WHEN** u5 (GESTOR) ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 3 y `tareasCanceladas` 0 (`REPONER` de ST-07 y `RECARGAR` de P-019 y P-020)

#### Scenario: [US-14] CA3 · Ejecución después de las 22:00
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 23:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO`
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 0 y `tareasCanceladas` 0 y no existe ninguna tarea

#### Scenario: [US-14] CA4 · Ejecución antes de las 07:00
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 06:59 y el estado de la regla anterior
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 0 y `tareasCanceladas` 0 y no existe ninguna tarea

#### Scenario: [US-14] CA6 · A las 07:00 en punto el proceso se ejecuta
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 07:00 y el estado de la regla anterior
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** existe una tarea `REPONER` `PENDIENTE` para ST-07

#### Scenario: [US-14] CA7 · A las 22:00 en punto el proceso no se ejecuta
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 22:00 y el estado de la regla anterior
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 0 y `tareasCanceladas` 0 y no existe ninguna tarea

## ADDED Requirements

### Requirement: Cancelar las tareas pendientes que ya no hacen falta
Al ejecutarse en horario, antes de crear tareas, el proceso SHALL pasar a `CANCELADA` cada tarea `PENDIENTE` de una estación activa o de un vehículo cuya condición de creación ya no se cumple: `REPONER` si `4 × reservables ≥ capacidad`; `RETIRAR` si `10 × docksLibres ≥ capacidad`; `RECOGER` si el vehículo ya no está `FUERA_DE_ESTACION`; `RECARGAR` si el vehículo ya no es un patinete `DISPONIBLE` en estación con batería inferior a 20 %. MUST NOT tocar las `ASIGNADA`, `HECHA` ni `CANCELADA`, ni actualizar `cantidad` o `prioridad` de una `PENDIENTE` que sigue vigente. La respuesta cuenta las canceladas en `tareasCanceladas`.

#### Scenario: [US-21] CA1 · Los reservables superan el 25 %
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con una tarea `REPONER` `PENDIENTE` para ST-07 creada con B-051 y B-052 reservables, y B-053 y B-054 devueltas en ST-07
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `REPONER` de ST-07 pasa a `CANCELADA` (4 reservables, `4 × 4 ≥ 12`; con exactamente 3 tampoco se cumple la condición)

#### Scenario: [US-21] CA2 · Las tareas ASIGNADA no se tocan
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 y B-053 y B-054 han sido devueltas en ST-07 (4 reservables)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `REPONER` de ST-07 sigue `ASIGNADA` a u4

#### Scenario: [US-21] CA3 · Tarea RECOGER cuyo vehículo ya fue recogido
- **GIVEN** una tarea `RECOGER` `PENDIENTE` para P-017 y que u4 ha recogido P-017 hacia ST-02 con `POST /api/vehiculos/P-017/recoger`
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `RECOGER` de P-017 pasa a `CANCELADA`

#### Scenario: [US-21] CA4 · Tarea RETIRAR cuando vuelven a quedar docks libres
- **GIVEN** una tarea `RETIRAR` `PENDIENTE` para ST-02 creada con 13 vehículos presentes y que ahora ST-02 tiene 11 (`docksLibres` 3, `10 × 3 ≥ 14`)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `RETIRAR` de ST-02 pasa a `CANCELADA`

#### Scenario: [US-21] CA5 · Si la condición sigue cumpliéndose, la PENDIENTE no se actualiza
- **GIVEN** una tarea `REPONER` `PENDIENTE` para ST-07 con `cantidad` 6 y prioridad `ALTA`, creada con 0 reservables, y que B-051 y B-052 han sido devueltas en ST-07 (2 reservables, `4 × 2 < 12`)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `REPONER` de ST-07 sigue `PENDIENTE` con `cantidad` 6 y prioridad `ALTA`

#### Scenario: [US-21] CA6 · Fuera de horario no se cancela nada
- **GIVEN** una tarea `REPONER` `PENDIENTE` para ST-07 creada con B-051 y B-052 reservables, el reloj fijado en el martes 1-dic-2026 a las 23:00 y B-053 y B-054 devueltas en ST-07
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la respuesta indica 0 tareas creadas y 0 canceladas y la tarea `REPONER` de ST-07 sigue `PENDIENTE`

#### Scenario: [US-21] CA7 · Tarea RECARGAR cuyo patinete ya no tiene batería baja
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00, una tarea `RECARGAR` `PENDIENTE` para P-018 y que P-018 tiene ahora batería 100 % (dato preparado, como tras recargarlo)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `RECARGAR` de P-018 pasa a `CANCELADA`

#### Scenario: [US-21] CA8 · La respuesta cuenta las tareas canceladas
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00, el estado semilla de E1 y las zonas semilla de CR1 y una tarea `REPONER` `PENDIENTE` para ST-07 (la semilla tiene 5 reservables en ST-07)
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCanceladas` 1 y `tareasCreadas` 3 (las `RECARGAR` de P-018, P-019 y P-020) y la tarea `REPONER` de ST-07 está `CANCELADA`

#### Scenario: [US-21] CA9 · Una estación inactiva no se evalúa, tampoco para cancelar
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y una tarea `REPONER` `PENDIENTE` para ST-09 (inactiva)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea `REPONER` de ST-09 sigue `PENDIENTE`

### Requirement: Consultar la cola de tareas por urgencia
`GET /api/tareas?estado` SHALL responder 200 con un array de tareas sin envoltorio, solo para un `OPERARIO` identificado por `X-Usuario-Id`; cualquier otro rol, la ausencia de la cabecera o un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` (422). Sin `estado` devuelve las abiertas (`PENDIENTE` y `ASIGNADA`); con `estado` (`PENDIENTE`, `ASIGNADA`, `HECHA` o `CANCELADA`) devuelve las de ese estado; cualquier otro valor, incluido el vacío, MUST responder `FILTRO_INVALIDO` (422). El orden SHALL ser prioridad (`ALTA`, `MEDIA`, `BAJA`), luego `creadaEn` ascendente y, en el empate, el id. El rol se comprueba antes que el filtro.

#### Scenario: [US-16] CA1 · Orden por prioridad
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con estas tareas `PENDIENTE`: `RECARGAR` de P-018 (`BAJA`, 08:00), `RETIRAR` de ST-02 (`MEDIA`, 08:30) y `REPONER` de ST-07 (`ALTA`, 08:45)
- **WHEN** u4 consulta `GET /api/tareas`
- **THEN** las tareas aparecen en este orden: `REPONER` de ST-07, `RETIRAR` de ST-02, `RECARGAR` de P-018

#### Scenario: [US-16] CA2 · Misma prioridad: la más antigua primero
- **GIVEN** dos tareas `PENDIENTE` de prioridad `MEDIA`: `RETIRAR` de ST-02 creada a las 08:30 y `REPONER` de ST-05 creada a las 08:10
- **WHEN** u4 consulta `GET /api/tareas`
- **THEN** aparece primero `REPONER` de ST-05 y después `RETIRAR` de ST-02

#### Scenario: [US-16] CA3 · Sin filtro solo salen las tareas abiertas
- **GIVEN** una tarea `PENDIENTE`, una `ASIGNADA`, una `HECHA` y una `CANCELADA`
- **WHEN** u4 consulta `GET /api/tareas`
- **THEN** aparecen solo la `PENDIENTE` y la `ASIGNADA`

#### Scenario: [US-16] CA4 · Filtrar por estado HECHA
- **GIVEN** una tarea `PENDIENTE` y una tarea `HECHA`
- **WHEN** u4 consulta `GET /api/tareas` con `estado` `HECHA`
- **THEN** aparece solo la tarea `HECHA`

#### Scenario: [US-16] CA5 · Un estado que no existe
- **WHEN** u4 consulta `GET /api/tareas` con `estado` `PAUSADA`
- **THEN** recibe el error `FILTRO_INVALIDO`

#### Scenario: [US-16] CA6 · Un USUARIO no ve la cola de tareas
- **WHEN** u1 (USUARIO) consulta `GET /api/tareas`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-16] CA7 · Un GESTOR tampoco la ve
- **WHEN** u5 (GESTOR) consulta `GET /api/tareas`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-16] CA8 · Misma prioridad y misma hora: desempata el id
- **GIVEN** dos tareas `PENDIENTE` de prioridad `MEDIA` creadas a las 08:30 exactas
- **WHEN** u4 consulta `GET /api/tareas`
- **THEN** aparece primero la tarea de menor id

#### Scenario: [US-16] CA10 · El rol se comprueba antes que el filtro
- **WHEN** u1 (USUARIO) consulta `GET /api/tareas` con `estado` `PAUSADA`
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: [US-16] CA11 · Estado vacío
- **WHEN** u4 consulta `GET /api/tareas` con `estado` vacío
- **THEN** recibe el error `FILTRO_INVALIDO`

### Requirement: Tomar una tarea
`POST /api/tareas/:id/tomar` SHALL pasar una tarea `PENDIENTE` a `ASIGNADA` con `asignadaA` el usuario identificado y responder 200 con la tarea actualizada. Solo un `OPERARIO` puede tomarla (otro rol o sin usuario: `ROL_NO_AUTORIZADO`, 422). Orden de validación: rol → tarea existente (`TAREA_NO_ENCONTRADA`, 404) → tarea `PENDIENTE` (`TAREA_NO_PENDIENTE`, 409) → cupo (`CUPO_OPERARIO`, 409: un operario con 3 tareas `ASIGNADA` no puede tomar otra; las `HECHA` y `CANCELADA` no cuentan). Un rechazo MUST dejar la tarea intacta. Comprobación y cambio MUST hacerse en una sola transacción.

#### Scenario: [US-17] CA1 · Cuarta tarea asignada
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con u4 con 3 tareas `ASIGNADA` y una tarea `REPONER` `PENDIENTE` para ST-07
- **WHEN** u4 toma la tarea `REPONER` de ST-07
- **THEN** recibe el error `CUPO_OPERARIO` y la tarea sigue `PENDIENTE`

#### Scenario: [US-17] CA2 · Un USUARIO no puede tomar tareas
- **GIVEN** una tarea `REPONER` `PENDIENTE` para ST-07
- **WHEN** u1 (USUARIO) toma la tarea `REPONER` de ST-07
- **THEN** recibe el error `ROL_NO_AUTORIZADO` y la tarea sigue `PENDIENTE`

#### Scenario: [US-17] CA3 · Un GESTOR tampoco puede tomar tareas
- **GIVEN** una tarea `REPONER` `PENDIENTE` para ST-07
- **WHEN** u5 (GESTOR) toma la tarea `REPONER` de ST-07
- **THEN** recibe el error `ROL_NO_AUTORIZADO` y la tarea sigue `PENDIENTE`

#### Scenario: [US-17] CA4 · Tomar una tarea pendiente
- **GIVEN** una tarea `REPONER` `PENDIENTE` para ST-07
- **WHEN** u4 toma la tarea `REPONER` de ST-07
- **THEN** la respuesta es 200 y la tarea queda `ASIGNADA` con `asignadaA` u4

#### Scenario: [US-17] CA5 · El cupo solo cuenta las tareas ASIGNADA
- **GIVEN** que u4 tiene 2 tareas `ASIGNADA` y 3 `HECHA` y una tarea `REPONER` `PENDIENTE` para ST-07
- **WHEN** u4 toma la tarea `REPONER` de ST-07
- **THEN** la tarea queda `ASIGNADA` con `asignadaA` u4

#### Scenario: [US-17] CA6 · Una tarea que no está PENDIENTE no se puede tomar
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` para ST-07
- **WHEN** u4 toma la tarea `REPONER` de ST-07
- **THEN** recibe el error `TAREA_NO_PENDIENTE` y la tarea sigue `ASIGNADA` a u4

#### Scenario: [US-17] CA7 · Una tarea que no existe
- **WHEN** u4 toma una tarea que no existe
- **THEN** recibe el error `TAREA_NO_ENCONTRADA`
