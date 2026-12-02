## ADDED Requirements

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
