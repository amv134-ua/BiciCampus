## MODIFIED Requirements

### Requirement: Búsqueda de vehículos con filtros combinables
`GET /api/vehiculos` SHALL responder 200 con los vehículos que cumplan todos los filtros indicados, combinados con Y: `tipo` (`BICI` o `PATINETE`), `estacionId`, `soloDisponibles=true` (solo estado `DISPONIBLE`), `bateriaMin` y `estado` (`DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO` o `FUERA_DE_ESTACION`). Con `bateriaMin` SHALL devolverse solo patinetes con `bateria` mayor o igual; las bicis MUST NOT aparecer aunque no se indique `tipo`. Sin filtros SHALL devolverse todos los vehículos, incluidos los `EN_USO` y los `FUERA_DE_ESTACION`. Con `estacionId` solo los presentes en esa estación; un vehículo `FUERA_DE_ESTACION` no está en ninguna.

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
