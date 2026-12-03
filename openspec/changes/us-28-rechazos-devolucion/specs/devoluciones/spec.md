# Spec Delta

## ADDED Requirements

### Requirement: Solo el titular devuelve
Solo el usuario titular del préstamo SHALL poder devolverlo. Otro usuario MUST recibir `NO_ES_TITULAR` con HTTP 422, y el préstamo y el vehículo MUST NOT cambiar.

#### Scenario: CA1 · Otro titular intenta devolver (R7)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u2 devuelve el préstamo de u1 en ST-05
- **THEN** recibe el error `NO_ES_TITULAR`
- **AND** el préstamo de u1 sigue en curso y B-001 sigue `EN_USO`

### Requirement: La estación debe existir y estar activa
La estación de devolución SHALL existir y estar activa. Si no, devolver MUST responder `ESTACION_NO_OPERATIVA` con HTTP 409, también cuando la estación no existe, y el préstamo y el vehículo MUST NOT cambiar.

#### Scenario: CA3 · Estación en obras (R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u1 devuelve el préstamo en ST-09
- **THEN** recibe el error `ESTACION_NO_OPERATIVA`
- **AND** el préstamo sigue en curso y B-001 sigue `EN_USO`

#### Scenario: CA4 · Estación inexistente (R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u1 devuelve el préstamo en ST-99
- **THEN** recibe el error `ESTACION_NO_OPERATIVA`
- **AND** el préstamo sigue en curso y B-001 sigue `EN_USO`

### Requirement: La estación debe tener un dock libre
La estación de devolución SHALL tener al menos un dock libre (capacidad menos vehículos presentes; un vehículo `FUERA_DE_ESTACION` no ocupa dock). Si no, devolver MUST responder `ESTACION_LLENA` con HTTP 409, y el préstamo y el vehículo MUST NOT cambiar.

#### Scenario: CA2 · Estación llena (R9)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u1 tiene B-001 en curso desde las 09:10 y que ST-07 tiene 12 vehículos presentes
- **WHEN** u1 devuelve el préstamo en ST-07
- **THEN** recibe el error `ESTACION_LLENA`
- **AND** el préstamo sigue en curso y B-001 sigue `EN_USO`

### Requirement: Solo se devuelve un préstamo en curso
Devolver un préstamo que no está `EN_CURSO` SHALL responder `PRESTAMO_NO_EN_CURSO` con HTTP 409, y el préstamo y el vehículo MUST NOT cambiar.

#### Scenario: CA6 · Devolver un préstamo ya finalizado (R10)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 devolvió B-001 en ST-05 a las 09:30 y su préstamo está `FINALIZADO`
- **WHEN** u1 vuelve a devolver ese préstamo en ST-05
- **THEN** recibe el error `PRESTAMO_NO_EN_CURSO`
- **AND** el préstamo sigue `FINALIZADO` con sus minutos y B-001 sigue `DISPONIBLE` en ST-05

### Requirement: Orden de validación al devolver
Si al devolver fallan varias reglas a la vez, SHALL responder con el error de la primera según este orden: petición válida, `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`. La validación y la finalización MUST ocurrir en una sola transacción.

#### Scenario: CA5 · El titular se valida antes que la estación (R7 antes que R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u2 devuelve el préstamo de u1 en ST-09
- **THEN** recibe el error `NO_ES_TITULAR`
