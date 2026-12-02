## MODIFIED Requirements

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
