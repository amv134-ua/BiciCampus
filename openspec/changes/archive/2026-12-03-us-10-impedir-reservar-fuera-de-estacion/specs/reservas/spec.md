# Spec Delta

## MODIFIED Requirements

### Requirement: Solo se reserva un vehículo disponible
El vehículo SHALL estar `DISPONIBLE`. En cualquier otro estado (`RESERVADO`, `EN_USO`, `AVERIADO`, `FUERA_DE_ESTACION`) reservar MUST responder `VEHICULO_NO_DISPONIBLE` con HTTP 409 y el vehículo MUST NOT cambiar.

#### Scenario: CA3 · Reservar un vehículo ya reservado por otro usuario (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 tiene reservado P-003
- **WHEN** u2 reserva P-003
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-003 sigue `RESERVADO` por u1

#### Scenario: CA4 · Reservar un vehículo averiado (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u2 reserva B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** B-060 sigue `AVERIADO`

#### Scenario: US-10 CA1 · Reservar un vehículo fuera de estación (C4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:55 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01
- **WHEN** u2 reserva P-017
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01 y no se crea ninguna reserva
