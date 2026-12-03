# Spec Delta

## MODIFIED Requirements

### Requirement: Solo se desbloquea un vehículo disponible
El vehículo SHALL estar `DISPONIBLE`, o `RESERVADO` por el propio usuario. En cualquier otro estado (reservado por otro usuario, en uso, averiado o `FUERA_DE_ESTACION`) desbloquear MUST responder `VEHICULO_NO_DISPONIBLE` con HTTP 409 y el vehículo MUST NOT cambiar.

#### Scenario: CA4 · Vehículo averiado (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y el estado semilla de E1
- **WHEN** u2 desbloquea B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** B-060 sigue `AVERIADO`

#### Scenario: CA5 · Vehículo reservado por otro usuario (R2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10, el estado semilla de E1 y que u1 reservó P-003 a las 09:10
- **WHEN** u2 desbloquea P-003
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-003 sigue `RESERVADO` por u1

#### Scenario: US-10 CA2 · Desbloquear un vehículo fuera de estación (C4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:55 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01
- **WHEN** u2 desbloquea P-017
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01 y u2 no tiene préstamo
