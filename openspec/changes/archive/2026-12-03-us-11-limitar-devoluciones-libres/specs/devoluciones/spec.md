# Spec Delta

## MODIFIED Requirements

### Requirement: Orden de validación al devolver
Si al devolver fallan varias reglas a la vez, SHALL responder con el error de la primera según este orden: petición válida, `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `DEVOLUCION_LIBRE_NO_PERMITIDA` (solo con zona), `ZONA_NO_ENCONTRADA` (solo con zona), `ZONA_PROHIBIDA` (solo con zona), `DEVOLUCION_LIBRE_BLOQUEADA` (solo con zona), `ESTACION_NO_OPERATIVA` (solo con estación), `ESTACION_LLENA` (solo con estación). La validación y la finalización MUST ocurrir en una sola transacción.

#### Scenario: CA5 · El titular se valida antes que la estación (R7 antes que R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u2 devuelve el préstamo de u1 en ST-09
- **THEN** recibe el error `NO_ES_TITULAR`

#### Scenario: CA4 · Bici en zona prohibida: manda la restricción de tipo
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 `EN_USO`
- **WHEN** u1 devuelve el préstamo indicando la zona Z-02
- **THEN** recibe el error `DEVOLUCION_LIBRE_NO_PERMITIDA`
- **AND** el préstamo sigue en curso y B-001 sigue `EN_USO`

#### Scenario: CA6 · Otro titular en una devolución libre
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene P-017 `EN_USO` desde las 09:40
- **WHEN** u2 devuelve el préstamo de u1 indicando la zona Z-02
- **THEN** recibe el error `NO_ES_TITULAR`
- **AND** el préstamo de u1 sigue en curso y P-017 sigue `EN_USO`

#### Scenario: US-11 CA3 · Zona prohibida con el cupo agotado (orden de validación)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 ya hizo 3 devoluciones libres aceptadas dentro de las últimas 168 horas y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-02
- **THEN** recibe el error `ZONA_PROHIBIDA`
- **AND** el préstamo de u2 sigue en curso y el patinete sigue `EN_USO`

## ADDED Requirements

### Requirement: Límite de devoluciones libres en 168 horas
Un usuario SHALL poder hacer como máximo 3 devoluciones libres aceptadas en las últimas 168 horas hasta el reloj. Una devolución libre cuando ya tiene 3 en esa ventana MUST responder `DEVOLUCION_LIBRE_BLOQUEADA` con HTTP 409, y el préstamo y el vehículo MUST NOT cambiar. Una devolución anterior cuenta solo si su instante de finalización es estrictamente posterior a `ahora − 168 horas`. Solo cuentan las devoluciones libres aceptadas; las rechazadas no.

#### Scenario: US-11 CA1 · Cuarta devolución libre en las últimas 168 horas (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 26-nov 09:00) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** recibe el error `DEVOLUCION_LIBRE_BLOQUEADA`
- **AND** el préstamo de u2 sigue en curso y el patinete sigue `EN_USO`

#### Scenario: US-11 CA2 · Tercera devolución libre en las últimas 168 horas (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 2 devoluciones libres aceptadas (30-nov 10:00 y 28-nov 18:00) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03

#### Scenario: US-11 CA4 · Una devolución libre anterior fuera de las 168 h no cuenta (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 23-nov 09:00) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03

#### Scenario: US-11 CA5 · Una devolución libre anterior en el instante límite de 168 h no cuenta (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 24-nov 09:50) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03

#### Scenario: US-11 CA6 · Una devolución libre anterior un minuto dentro de las 168 h sí cuenta (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 24-nov 09:51) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** recibe el error `DEVOLUCION_LIBRE_BLOQUEADA`
- **AND** el préstamo sigue en curso y el patinete sigue `EN_USO`

#### Scenario: US-11 CA7 · Las devoluciones rechazadas no cuentan para el límite (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 2 devoluciones libres aceptadas dentro de las últimas 168 horas, que u2 intentó devolver en la zona Z-02 y fue rechazada con `ZONA_PROHIBIDA`, y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03
