# estaciones Specification

## Purpose

Permite consultar las estaciones activas del campus con su disponibilidad de bicis y patinetes, sus docks libres y un semáforo de ocupación.

## Requirements

### Requirement: Listar solo estaciones activas
`GET /api/estaciones` SHALL responder 200 con las estaciones con `activa = true`. Una estación inactiva (p. ej. `ST-09`) MUST NOT aparecer.

#### Scenario: CA1 · Lista de estaciones
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** la respuesta es 200 con 8 estaciones y ninguna es `ST-09`
- **AND** `ST-01` tiene 10 bicis disponibles, 4 patinetes disponibles, 2 docks libres y semáforo `NORMAL`

### Requirement: Estaciones ordenadas por nombre
La lista SHALL ordenarse por `nombre` con colación española: la tilde no altera la letra base.

#### Scenario: CA2 · Orden por nombre
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** el orden es: Acceso Camino de Vera, Ágora, Área Deportiva, Biblioteca General, CPI, ETSA, ETSID, ETSINF

### Requirement: Docks libres
`docksLibres` SHALL ser `capacidad` menos los vehículos presentes en la estación. Están presentes los vehículos `DISPONIBLE`, `RESERVADO` y `AVERIADO`; `EN_USO` y `FUERA_DE_ESTACION` MUST NOT contarse.

#### Scenario: CA3 · Un vehículo en uso no ocupa dock
- **GIVEN** P-001 `EN_USO` con `estacionId` null
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-01` tiene 3 patinetes disponibles y 3 docks libres

#### Scenario: CA4 · Un vehículo reservado ocupa dock pero no es disponible
- **GIVEN** B-001 `RESERVADO`
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-01` tiene 9 bicis disponibles y 2 docks libres

#### Scenario: CA8 (CR1) · Un patinete fuera de estación no ocupa dock ni es disponible
- **GIVEN** P-017 `FUERA_DE_ESTACION` en la zona `Z-01`
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-06` tiene 2 patinetes disponibles y 4 docks libres

### Requirement: Disponibles por tipo
`bicisDisponibles` y `patinetesDisponibles` SHALL contar solo vehículos en estado `DISPONIBLE` de la estación.

#### Scenario: CA9 · Una bici averiada no cuenta
- **GIVEN** el estado semilla (B-060 `AVERIADO` en `ST-08`)
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-08` tiene 4 bicis disponibles y 2 patinetes disponibles

### Requirement: Semáforo de estación
El semáforo SHALL ser `LLENA` si `docksLibres = 0`; si no, `VACIA` si no hay ningún vehículo `DISPONIBLE`; en otro caso `NORMAL`. Si se cumplen ambas condiciones, `LLENA`.

#### Scenario: CA5 · Estación sin vehículos disponibles
- **GIVEN** B-051 a B-055 y P-018 `AVERIADO`
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-07` tiene semáforo `VACIA`

#### Scenario: CA6 · Estación sin docks libres
- **GIVEN** la capacidad de `ST-07` es 6
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-07` tiene 0 docks libres y semáforo `LLENA`

#### Scenario: CA7 · Vacía y llena a la vez
- **GIVEN** la capacidad de `ST-07` es 6 y B-051 a B-055 y P-018 `AVERIADO`
- **WHEN** se consulta `GET /api/estaciones`
- **THEN** `ST-07` tiene semáforo `LLENA`

### Requirement: Datos semilla de E1 y CR1
La semilla SHALL crear 9 estaciones (8 activas y `ST-09` inactiva, capacidad 8), 60 bicis y 20 patinetes con la distribución, estados y baterías de la épica E1, y las 3 zonas de CR1 (`Z-01` Explanada del Ágora `LIBRE`, `Z-02` Paseo peatonal del Rectorado `PROHIBIDA`, `Z-03` Aparcamiento ETSID `LIBRE`). MUST ser repetible con `npm run seed`. Los tests MAY preparar estados distintos en su "Dado" sin alterar la semilla.

#### Scenario: CA10 · Totales de la semilla
- **WHEN** se ejecuta la semilla
- **THEN** hay 80 vehículos, 112 docks en estaciones activas y solo B-060 está `AVERIADO`
- **AND** existen las zonas `Z-01` (`LIBRE`), `Z-02` (`PROHIBIDA`) y `Z-03` (`LIBRE`)

### Requirement: Ficha de una estación activa
`GET /api/estaciones/:id` SHALL responder 200 con la estación activa y sus vehículos presentes. La respuesta MUST incluir `id`, `nombre`, `capacidad`, `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y `semaforo` con las mismas reglas que el listado, y `vehiculos`. Un id inexistente o de una estación inactiva (p. ej. `ST-09`) SHALL responder 404 con `{ code: "ESTACION_NO_ENCONTRADA", message }`.

#### Scenario: CA1 · Estación con una bici averiada
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/estaciones/ST-08`
- **THEN** la respuesta es 200 y `ST-08` tiene 4 bicis disponibles y 2 patinetes disponibles
- **AND** tiene 9 docks libres

#### Scenario: CA2 · Estación inactiva
- **WHEN** se consulta `GET /api/estaciones/ST-09`
- **THEN** la respuesta es 404 con `code` `ESTACION_NO_ENCONTRADA`

### Requirement: Vehículos de la ficha
`vehiculos` SHALL contener solo los vehículos presentes en la estación (`DISPONIBLE`, `RESERVADO`, `AVERIADO`) ordenados por id. Un vehículo `EN_USO` o `FUERA_DE_ESTACION` MUST NOT aparecer. Cada vehículo SHALL incluir `id`, `tipo`, `estado`, `bateria` (null en bicis), `reservable` y `marca`.

#### Scenario: CA3 · Vehículos de la ficha ordenados por id
- **WHEN** se consulta `GET /api/estaciones/ST-08`
- **THEN** los vehículos aparecen en este orden: B-056, B-057, B-058, B-059, B-060, P-019, P-020

### Requirement: Batería baja en la ficha
Un patinete con batería menor que 20 SHALL mostrarse con `reservable = false` y `marca = "batería baja"`. Un vehículo que no está `DISPONIBLE` SHALL tener `reservable = false`. En cualquier otro caso `reservable = true` y `marca = null`.

#### Scenario: CA4 · Patinete con batería baja en la ficha
- **WHEN** se consulta `GET /api/estaciones/ST-07`
- **THEN** P-018 aparece con `reservable = false` y la marca "batería baja"
