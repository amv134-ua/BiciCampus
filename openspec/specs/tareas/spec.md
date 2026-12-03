# tareas Specification

## Purpose

TBD - created by archiving change us-12-generar-tareas-reposicion. Update Purpose after archive.

## Requirements

### Requirement: Ejecutar el proceso de rebalanceo
`POST /api/rebalanceo/ejecutar` SHALL evaluar con el reloj inyectado cada estación activa y responder 200 con `{ tareasCreadas, tareasCanceladas }` (enteros; `tareasCanceladas` es 0 mientras no exista la cancelación). Solo un usuario `OPERARIO` o `GESTOR` identificado por `X-Usuario-Id` puede ejecutarlo: cualquier otro rol, la ausencia de la cabecera o un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422 y MUST NOT crear ninguna tarea. Las estaciones inactivas MUST NOT evaluarse. El proceso SHALL ejecutarse solo en horario de servicio, de 07:00 a 22:00 en `Europe/Madrid` con el intervalo `[07:00, 22:00)` (las 07:00 dentro, las 22:00 fuera); fuera de ese horario MUST responder 200 con `{ tareasCreadas: 0, tareasCanceladas: 0 }` sin evaluar ninguna estación y sin error. El rol se comprueba antes que el horario.

#### Scenario: [US-12] CA5 · Un USUARIO no puede ejecutar el proceso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO`
- **WHEN** u1 (USUARIO) ejecuta el proceso de rebalanceo
- **THEN** recibe el error `ROL_NO_AUTORIZADO` y no existe ninguna tarea

#### Scenario: [US-12] CA6 · La respuesta cuenta las tareas creadas
- **GIVEN** el reloj y el estado de la regla anterior
- **WHEN** u4 (OPERARIO) ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 1 y `tareasCanceladas` 0, y esa tarea es la `REPONER` de ST-07 del escenario CA1

#### Scenario: [US-14] CA9 · Un GESTOR puede ejecutar el proceso y recibe el recuento
- **GIVEN** el reloj y el estado de la regla anterior
- **WHEN** u5 (GESTOR) ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 1 y `tareasCanceladas` 0 (hoy solo existe `REPONER`; con US-15 serán 3 al sumar `RECARGAR` de P-019 y P-020)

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

### Requirement: Crear tarea REPONER por pocos reservables
Por cada estación activa, el proceso SHALL crear una tarea `REPONER` `PENDIENTE` cuando `4 × reservables < capacidad` (equivale a «menos del 25 %» con el valor exacto, sin redondear), donde `reservables` es el número de vehículos `DISPONIBLE` presentes en la estación con `reservable = true` (un patinete con batería inferior a 20 % no cuenta; los `RESERVADO`, `EN_USO` y `AVERIADO` tampoco). La tarea SHALL llevar `estacionId` de la estación, `cantidad = ⌈capacidad ÷ 2⌉ − reservables` (entero positivo), `creadaEn` con el instante del reloj, `asignadaA` y `hechaEn` nulos, y prioridad `ALTA` si `reservables` es 0 y `MEDIA` en caso contrario. Con exactamente el 25 % (`4 × reservables = capacidad`) o más, MUST NOT crearse.

#### Scenario: [US-12] CA1 · Estación con 2 reservables
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO`
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** existe una tarea `REPONER` `PENDIENTE` para ST-07 con `cantidad` 4 y prioridad `MEDIA`

#### Scenario: [US-12] CA2 · Estación sin ningún reservable
- **GIVEN** el reloj y el estado semilla de la regla anterior, con B-051 a B-055 `EN_USO` (P-018, con 19 %, sigue en ST-07 pero no es reservable)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** existe una tarea `REPONER` `PENDIENTE` para ST-07 con `cantidad` 6 y prioridad `ALTA`

#### Scenario: [US-12] CA3 · El umbral se compara con el valor exacto
- **GIVEN** el reloj y el estado semilla de la regla anterior, con solo B-011, B-012 y B-013 presentes en ST-02 y el resto de vehículos de ST-02 `EN_USO` (capacidad 14, 25 % × 14 = 3,5)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** existe una tarea `REPONER` `PENDIENTE` para ST-02 con `cantidad` 4 y prioridad `MEDIA`

#### Scenario: [US-12] CA4 · Con exactamente el 25 % no se crea la tarea
- **GIVEN** el reloj y el estado semilla de la regla anterior, sin cambios
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no existe ninguna tarea `REPONER` (ST-08: capacidad 16, 4 reservables, `4 × 4 < 16` es falso; ST-09 está inactiva y no se evalúa)

### Requirement: Idempotencia del proceso de rebalanceo
El proceso MUST NOT crear una tarea si ya existe otra abierta (`PENDIENTE` o `ASIGNADA`) del mismo tipo para la misma estación (o para el mismo vehículo, en las tareas por vehículo). Las tareas `HECHA` y `CANCELADA` MUST NOT bloquear la creación de otra si la condición persiste.

#### Scenario: [US-14] CA1 · Dos ejecuciones seguidas no duplican tareas
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO`
- **WHEN** u4 ejecuta dos veces seguidas el proceso de rebalanceo
- **THEN** hay una sola tarea `REPONER` para ST-07 y sigue `PENDIENTE`

#### Scenario: [US-14] CA2 · Una tarea ASIGNADA también impide crear otra
- **GIVEN** el reloj y el estado de la regla anterior y que u4 tiene `ASIGNADA` una tarea `REPONER` para ST-07
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** no se crea una segunda tarea `REPONER` para ST-07 (la respuesta cuenta 0 tareas creadas)

#### Scenario: [US-14] CA5 · Una estación inactiva no genera tareas
- **GIVEN** el reloj y el estado semilla de la regla anterior, sin cambios
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** no existe ninguna tarea para ST-09 (inactiva, capacidad 8, 0 vehículos)

#### Scenario: [US-14] CA10 · Una tarea HECHA no impide crear otra
- **GIVEN** el reloj y el estado de la regla anterior, con B-053, B-054, B-055 y P-018 `EN_USO` y una tarea `REPONER` `HECHA` para ST-07
- **WHEN** u4 ejecuta el proceso de rebalanceo
- **THEN** existe una tarea `REPONER` `PENDIENTE` para ST-07
