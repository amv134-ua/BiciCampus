# Spec Delta

## MODIFIED Requirements

### Requirement: Desbloquear un vehículo disponible
`POST /api/vehiculos/:id/desbloquear` SHALL, para un usuario identificado y un vehículo `DISPONIBLE` que cumpla las reglas, responder 201 con el préstamo `{ id, codigo, vehiculoId, usuarioId, estacionOrigenId, estacionDestinoId, zonaDestinoId, inicio, fin, minutos, estado, excedido }`. El préstamo SHALL quedar `EN_CURSO` y el vehículo SHALL pasar a `EN_USO` sin estación.

#### Scenario: CA1 · Desbloqueo directo feliz (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1
- **WHEN** u1 desbloquea B-001 con `POST /api/vehiculos/B-001/desbloquear`
- **THEN** la respuesta es 201 con un código de préstamo `BC-XXXX` y B-001 queda `EN_USO`
- **AND** el préstamo queda `EN_CURSO` con `inicio` 09:10, `estacionOrigenId` ST-01, `estacionDestinoId` nulo, `zonaDestinoId` nulo, `fin` nulo y `excedido` false

### Requirement: Datos del préstamo creado
El préstamo SHALL tener `inicio` igual a la hora del reloj, `estacionOrigenId` igual a la estación que tenía el vehículo, `estacionDestinoId`, `zonaDestinoId`, `fin` y `minutos` nulos y `excedido` false.

#### Scenario: Préstamo en curso de B-001
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u1 desbloquea B-001
- **THEN** el préstamo creado tiene `inicio` 09:10, `estacionOrigenId` ST-01, `estacionDestinoId` nulo, `zonaDestinoId` nulo, `fin` nulo, `minutos` nulo y `excedido` false
