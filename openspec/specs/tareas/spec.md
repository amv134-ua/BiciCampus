# tareas Specification

## Purpose

TBD - created by archiving change us-12-generar-tareas-reposicion. Update Purpose after archive.

## Requirements

### Requirement: Ejecutar el proceso de rebalanceo
`POST /api/rebalanceo/ejecutar` SHALL evaluar con el reloj inyectado cada estación activa y responder 200 con `{ tareasCreadas, tareasCanceladas }` (enteros; `tareasCanceladas` es 0 mientras no exista la cancelación). Solo un usuario `OPERARIO` o `GESTOR` identificado por `X-Usuario-Id` puede ejecutarlo: cualquier otro rol, la ausencia de la cabecera o un usuario desconocido MUST responder `ROL_NO_AUTORIZADO` con HTTP 422 y MUST NOT crear ninguna tarea. Las estaciones inactivas MUST NOT evaluarse.

#### Scenario: [US-12] CA5 · Un USUARIO no puede ejecutar el proceso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO`
- **WHEN** u1 (USUARIO) ejecuta el proceso de rebalanceo
- **THEN** recibe el error `ROL_NO_AUTORIZADO` y no existe ninguna tarea

#### Scenario: [US-12] CA6 · La respuesta cuenta las tareas creadas
- **GIVEN** el reloj y el estado de la regla anterior
- **WHEN** u4 (OPERARIO) ejecuta el proceso de rebalanceo
- **THEN** la respuesta es 200 con `tareasCreadas` 1 y `tareasCanceladas` 0, y esa tarea es la `REPONER` de ST-07 del escenario CA1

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
