## ADDED Requirements

### Requirement: Viaje sin cobro tras una avería grave del titular
Si el titular reportó una incidencia `GRAVE` sobre el vehículo de su préstamo mientras este estaba `EN_CURSO` (incidencia creada en o después de `inicio`), al devolver el préstamo SHALL registrarse con `importeCent` 0 y `recargoCent` 0 (`totalCent` 0). El campo `excedido` MUST seguir la regla de E2 sin excepciones, y un viaje excedido sigue contando para el bloqueo. Una incidencia `LEVE`, una `GRAVE` de otro usuario, una `GRAVE` sobre otro vehículo o una reportada después de devolver MUST NOT eximir del cobro. El bono vigente se registra en `bonoAplicado` como siempre.

#### Scenario: [US-43] CA1 · En marcha (R5, R7)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1, que u1 no tiene bono ni otros cargos hoy y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` a las 09:15
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:22
- **THEN** el viaje queda con `minutos` 12, `importeCent` 0 y `recargoCent` 0

#### Scenario: [US-43] CA2 · Un viaje que costaría dinero sale gratis (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46, `importeCent` 0, `recargoCent` 0 y `totalCent` 0

#### Scenario: [US-43] CA3 · Un viaje excedido sin cobro ni recargo conserva la marca de exceso (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `PINCHAZO` a las 11:00
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:30
- **THEN** el viaje queda con `minutos` 260, `importeCent` 0, `recargoCent` 0 y `totalCent` 0
- **AND** el viaje queda con `excedido` verdadero

#### Scenario: [US-43] CA4 · Una avería leve no exime del cobro (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `LUCES` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46 e `importeCent` 100

#### Scenario: [US-43] CA5 · Una avería grave de otro usuario no exime del cobro (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y u2 reportó `FRENOS` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46 e `importeCent` 100

#### Scenario: [US-43] CA8 · Una avería grave del titular sobre otro vehículo no exime del cobro (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` en B-007 a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46 e `importeCent` 100
