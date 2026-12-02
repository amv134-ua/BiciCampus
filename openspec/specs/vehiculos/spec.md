# vehiculos Specification

## Purpose

TBD - created by archiving change us-3-buscar-vehiculos. Update Purpose after archive.

## Requirements

### Requirement: Búsqueda de vehículos con filtros combinables
`GET /api/vehiculos` SHALL responder 200 con los vehículos que cumplan todos los filtros, combinados con Y: `tipo`, `estacionId`, `soloDisponibles=true` (solo `DISPONIBLE`), `bateriaMin` y `estado` (`DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO` o `FUERA_DE_ESTACION`). `bateriaMin` SHALL devolver solo patinetes. Sin filtros SHALL devolverse todos los vehículos. Con `estacionId` solo los presentes en esa estación; un `FUERA_DE_ESTACION` no está en ninguna.

#### Scenario: CA1 · Patinetes con batería mínima
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/vehiculos?tipo=PATINETE&bateriaMin=20`
- **THEN** la respuesta es 200 y se devuelven P-001 a P-017 (17 patinetes)
- **AND** P-018, P-019 y P-020 no aparecen

#### Scenario: CA2 · Bicis con filtro de batería
- **WHEN** se consulta `GET /api/vehiculos?tipo=BICI&bateriaMin=50`
- **THEN** la lista devuelta está vacía

#### Scenario: CA3 · Solo disponibles
- **WHEN** se consulta `GET /api/vehiculos?soloDisponibles=true`
- **THEN** se devuelven 79 vehículos y B-060 no aparece

#### Scenario: CA4 · Estación y solo disponibles combinados con Y
- **WHEN** se consulta `GET /api/vehiculos?estacionId=ST-08&soloDisponibles=true`
- **THEN** se devuelven B-056, B-057, B-058, B-059, P-019 y P-020

#### Scenario: CA5 · Batería mínima sin tipo solo devuelve patinetes
- **WHEN** se consulta `GET /api/vehiculos?bateriaMin=50`
- **THEN** se devuelven P-001 a P-013 (13 patinetes) y ninguna bici

#### Scenario: CA7 (CR1) · Filtrar por estado FUERA_DE_ESTACION
- **GIVEN** P-017 `FUERA_DE_ESTACION` en la zona `Z-01`
- **WHEN** se consulta `GET /api/vehiculos?estado=FUERA_DE_ESTACION`
- **THEN** la respuesta es 200 y se devuelve solo P-017
- **AND** P-017 aparece con `estado` `FUERA_DE_ESTACION`, `zonaId` `Z-01` y `estacionId` null
- **AND** P-017 aparece con `zonaNombre` "Explanada del Ágora"

#### Scenario: CA8 (CR1) · Solo disponibles excluye al vehículo fuera de estación
- **GIVEN** P-017 `FUERA_DE_ESTACION` en la zona `Z-01`
- **WHEN** se consulta `GET /api/vehiculos?soloDisponibles=true`
- **THEN** se devuelven 78 vehículos y ni B-060 ni P-017 aparecen

#### Scenario: CA9 (CR1) · Filtrar por otro estado
- **WHEN** se consulta `GET /api/vehiculos?estado=AVERIADO`
- **THEN** la respuesta es 200 y se devuelve solo B-060

### Requirement: Vehículos de la búsqueda ordenados por id
La lista SHALL ordenarse por id. Cada vehículo SHALL tener la misma representación que en la ficha de estación (`id`, `tipo`, `estado`, `bateria`, `reservable`, `marca`) y además `estacionId` (null si no está en una estación), `zonaId` y `zonaNombre`. `zonaId` y `zonaNombre` SHALL ser null si el vehículo no está `FUERA_DE_ESTACION`.

#### Scenario: CA6 · Vehículos ordenados por id
- **WHEN** se consulta `GET /api/vehiculos?estacionId=ST-07`
- **THEN** los vehículos aparecen en este orden: B-051, B-052, B-053, B-054, B-055, P-018

#### Scenario: CA10 (CR1) · Un vehículo en estación no tiene zona
- **WHEN** se consulta `GET /api/vehiculos?tipo=BICI&estacionId=ST-01`
- **THEN** la respuesta es 200 y B-001 aparece con `zonaId` null y `zonaNombre` null

### Requirement: Batería baja en el catálogo
En `GET /api/vehiculos`, un patinete con `bateria` menor que 20 SHALL mostrarse con `reservable = false` y `marca = "batería baja"`. Un patinete con 20 o más SHALL tener `reservable = true` y `marca = null` si está `DISPONIBLE`.

#### Scenario: CA1 · Patinete con 19 % de batería
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/vehiculos?tipo=PATINETE&estacionId=ST-07`
- **THEN** P-018 aparece con `reservable = false` y la marca "batería baja"

#### Scenario: CA2 · Patinete con 20 % de batería
- **WHEN** se consulta `GET /api/vehiculos?tipo=PATINETE&estacionId=ST-06`
- **THEN** P-017 aparece con `reservable = true` y sin la marca "batería baja"

#### Scenario: CA3 · Patinete con batería suficiente
- **WHEN** se consulta `GET /api/vehiculos?tipo=PATINETE&estacionId=ST-01`
- **THEN** P-001 aparece con `reservable = true` y sin la marca "batería baja"

### Requirement: Filtros inválidos rechazados
`GET /api/vehiculos` SHALL responder 422 con `{ code: "FILTRO_INVALIDO", message }` si `tipo` no es `BICI` ni `PATINETE`, si `bateriaMin` no es numérico o está fuera de 0 a 100, o si `estado` no es `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO` ni `FUERA_DE_ESTACION`. El mensaje MUST NOT incluir datos internos.

#### Scenario: CA4 · Batería mínima por encima de 100
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/vehiculos?bateriaMin=101`
- **THEN** la respuesta es 422 con `code` `FILTRO_INVALIDO`

#### Scenario: CA5 · Batería mínima no numérica
- **WHEN** se consulta `GET /api/vehiculos?bateriaMin=abc`
- **THEN** la respuesta es 422 con `code` `FILTRO_INVALIDO`

#### Scenario: CA6 · Tipo inválido
- **WHEN** se consulta `GET /api/vehiculos?tipo=MOTO`
- **THEN** la respuesta es 422 con `code` `FILTRO_INVALIDO`

#### Scenario: CA7 (CR1) · Estado inválido
- **WHEN** se consulta `GET /api/vehiculos?estado=ROTO`
- **THEN** la respuesta es 422 con `code` `FILTRO_INVALIDO`

### Requirement: Casos límite por estación y vehículos en uso
Con `estacionId` de una estación inactiva (p. ej. `ST-09`) SHALL responderse 200 con la lista vacía. Un vehículo `EN_USO` (`estacionId` null) MUST NOT aparecer al filtrar por estación y SHALL aparecer en la lista general con `estacionId` null.

#### Scenario: CA1 · Estación inactiva
- **WHEN** se consulta `GET /api/vehiculos?estacionId=ST-09`
- **THEN** la respuesta es 200 y la lista devuelta está vacía

#### Scenario: CA2 · Vehículo en uso no aparece al filtrar por estación
- **GIVEN** P-001 `EN_USO` con `estacionId` null
- **WHEN** se consulta `GET /api/vehiculos?estacionId=ST-01`
- **THEN** P-001 no aparece en la lista

#### Scenario: CA3 · Vehículo en uso aparece en la lista general
- **GIVEN** P-001 `EN_USO` con `estacionId` null
- **WHEN** se consulta `GET /api/vehiculos`
- **THEN** P-001 aparece en la lista con `estacionId` null
