# Spec Delta

## ADDED Requirements

### Requirement: La zona debe existir
Devolver indicando una zona que no existe SHALL responder `ZONA_NO_ENCONTRADA` con HTTP 404, y el préstamo y el vehículo MUST NOT cambiar.

#### Scenario: CA7 · Zona inexistente (decisión 3)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene P-017 `EN_USO` desde las 09:40
- **WHEN** u1 devuelve el préstamo indicando la zona Z-99
- **THEN** recibe el error `ZONA_NO_ENCONTRADA`
- **AND** el préstamo sigue en curso y P-017 sigue `EN_USO`

### Requirement: No se devuelve en una zona prohibida
Devolver indicando una zona `PROHIBIDA` SHALL responder `ZONA_PROHIBIDA` con HTTP 422. El préstamo MUST seguir en curso con `estacionDestinoId` y `zonaDestinoId` nulos, y el vehículo MUST NOT cambiar.

#### Scenario: CA1 · Zona prohibida (C3)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene P-017 `EN_USO` desde las 09:40
- **WHEN** u1 devuelve el préstamo indicando la zona Z-02
- **THEN** recibe el error `ZONA_PROHIBIDA`
- **AND** P-017 sigue `EN_USO` y el préstamo sigue en curso con `estacionDestinoId` nulo y `zonaDestinoId` nulo

## MODIFIED Requirements

### Requirement: Orden de validación al devolver
Si al devolver fallan varias reglas a la vez, SHALL responder con el error de la primera según este orden: petición válida, `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `DEVOLUCION_LIBRE_NO_PERMITIDA` (solo con zona), `ZONA_NO_ENCONTRADA` (solo con zona), `ZONA_PROHIBIDA` (solo con zona), `ESTACION_NO_OPERATIVA` (solo con estación), `ESTACION_LLENA` (solo con estación). La validación y la finalización MUST ocurrir en una sola transacción.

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
