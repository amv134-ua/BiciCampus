## ADDED Requirements

### Requirement: Estado del vehículo al devolver según las averías graves
Al devolver en estación, el vehículo SHALL quedar `AVERIADO` en esa estación si tiene alguna incidencia `GRAVE` sin resolver (`ABIERTA` o `EN_REPARACION`), y `DISPONIBLE` en caso contrario. Es la única excepción a «el vehículo pasa a `DISPONIBLE`» de la devolución. Un rechazo MUST NOT cambiar el vehículo.

#### Scenario: [US-43] CA1 · Avería grave en marcha: el vehículo queda averiado (R5)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` a las 09:15
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:22
- **THEN** B-006 queda `AVERIADO` en ST-05

#### Scenario: [US-43] CA4 · Una avería leve no averia el vehículo (R6)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `LUCES` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** B-006 queda `DISPONIBLE` en ST-05

#### Scenario: [US-43] CA5 · Una avería grave de otro usuario también averia el vehículo (R5)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y u2 reportó `FRENOS` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** B-006 queda `AVERIADO` en ST-05

#### Scenario: [US-43] CA6 · Una avería reportada tras devolver no cambia el viaje
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y lo devolvió en ST-05 a las 09:56
- **WHEN** u1 reporta `FRENOS` en B-006 con la descripción «Freno trasero sin respuesta»
- **THEN** el préstamo `FINALIZADO` sigue con `importeCent` 100
- **AND** B-006 pasa de `DISPONIBLE` a `AVERIADO`

#### Scenario: [US-43] CA7 · El vehículo averiado devuelto no se puede reservar ni desbloquear (R7)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 devolvió B-006 en ST-05 tras reportar `FRENOS` en marcha
- **WHEN** u2 reserva B-006 y después lo desbloquea
- **THEN** recibe `VEHICULO_NO_DISPONIBLE` en ambos casos

#### Scenario: [US-43] CA8 · Una avería grave sobre otro vehículo no cambia el vehículo devuelto
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` en B-007 a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** B-006 queda `DISPONIBLE` en ST-05

#### Scenario: [US-43] CA9 · Resolver la última avería grave con el vehículo aún en uso
- **GIVEN** el reloj y el estado semilla de la regla anterior, que u1 tiene B-006 `EN_USO` y que su única incidencia `GRAVE` pasó a `RESUELTA` antes de devolver (se prepara en el «Dado»: el cambio de estado de la incidencia lo implementa el change B)
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** B-006 queda `DISPONIBLE` en ST-05, porque ya no hay avería grave sin resolver
