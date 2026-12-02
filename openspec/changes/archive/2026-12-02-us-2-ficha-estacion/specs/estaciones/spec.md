## ADDED Requirements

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
