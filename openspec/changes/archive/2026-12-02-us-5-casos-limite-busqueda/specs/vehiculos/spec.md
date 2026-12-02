## ADDED Requirements

### Requirement: Filtros inválidos rechazados
`GET /api/vehiculos` SHALL responder 422 con `{ code: "FILTRO_INVALIDO", message }` si `tipo` no es `BICI` ni `PATINETE`, o si `bateriaMin` no es numérico o está fuera de 0 a 100. El mensaje MUST NOT incluir datos internos.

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
