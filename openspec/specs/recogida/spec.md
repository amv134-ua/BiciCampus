# recogida Specification

## Purpose

TBD - created by archiving change us-9-recoger-fuera-de-estacion. Update Purpose after archive.

## Requirements

### Requirement: Recoger un vehículo fuera de estación
`POST /api/vehiculos/:id/recoger` con `{ estacionId }` SHALL, para un usuario `OPERARIO` y un vehículo `FUERA_DE_ESTACION`, dejarlo `DISPONIBLE` en esa estación y sin zona. La batería MUST NOT cambiar: un patinete con menos del 20 % sigue sin ser reservable y con la marca «batería baja».

#### Scenario: CA1 · Recogida hacia ST-02 (C7)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01 con batería 17 %
- **WHEN** u4 recoge P-017 con `POST /api/vehiculos/P-017/recoger` indicando ST-02
- **THEN** P-017 queda `DISPONIBLE` en ST-02
- **AND** P-017 sigue con `reservable` false y la marca «batería baja»

### Requirement: Solo el operario recoge
Solo un usuario `OPERARIO` SHALL poder recoger. Un usuario de otro rol, o una petición sin cabecera `X-Usuario-Id` o con un usuario desconocido, MUST recibir `ROL_NO_AUTORIZADO` con HTTP 422, y el vehículo MUST NOT cambiar.

#### Scenario: CA2 · Otro rol no puede recoger (C7)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01
- **WHEN** u1 (USUARIO) recoge P-017 indicando ST-02
- **THEN** recibe el error `ROL_NO_AUTORIZADO`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01

### Requirement: La estación de recogida debe estar operativa y con dock libre
La estación indicada SHALL existir, estar activa y tener al menos un dock libre. Si no existe o no está activa, recoger MUST responder `ESTACION_NO_OPERATIVA` con HTTP 409; si está llena, `ESTACION_LLENA` con HTTP 409. El vehículo MUST NOT cambiar.

#### Scenario: CA3 · Estación llena (C7; E2 R9)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que P-017 está `FUERA_DE_ESTACION` en la zona Z-01 y que ST-07 tiene 12 vehículos presentes
- **WHEN** u4 recoge P-017 indicando ST-07
- **THEN** recibe el error `ESTACION_LLENA`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01

#### Scenario: CA4 · Estación no operativa (C7; E2 R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que P-017 está `FUERA_DE_ESTACION` en la zona Z-01
- **WHEN** u4 recoge P-017 indicando ST-09
- **THEN** recibe el error `ESTACION_NO_OPERATIVA`
- **AND** P-017 sigue `FUERA_DE_ESTACION` en Z-01

### Requirement: Solo se recoge un vehículo fuera de estación
Recoger un vehículo que no está `FUERA_DE_ESTACION` SHALL responder `VEHICULO_NO_DISPONIBLE` con HTTP 409, y el vehículo MUST NOT cambiar. Un vehículo que no existe SHALL responder `VEHICULO_NO_ENCONTRADO` con HTTP 404 y un cuerpo sin `estacionId` de tipo texto `PETICION_INVALIDA` con HTTP 422.

#### Scenario: CA5 · Recoger un vehículo que no está fuera de estación (C7, decisión 7)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que B-001 está `DISPONIBLE` en ST-01
- **WHEN** u4 recoge B-001 indicando ST-02
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
- **AND** B-001 sigue `DISPONIBLE` en ST-01

### Requirement: Orden de validación al recoger
Si al recoger fallan varias reglas a la vez, SHALL responder con el error de la primera según este orden: `ROL_NO_AUTORIZADO`, petición válida, `VEHICULO_NO_ENCONTRADO`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`. La validación y la escritura MUST ocurrir en una sola transacción.

#### Scenario: El rol se valida antes que el vehículo
- **GIVEN** el estado semilla de E1 y que B-001 está `DISPONIBLE` en ST-01
- **WHEN** u1 (USUARIO) recoge B-001 indicando ST-09
- **THEN** recibe el error `ROL_NO_AUTORIZADO`

#### Scenario: El estado del vehículo se valida antes que la estación
- **GIVEN** el estado semilla de E1 y que B-001 está `DISPONIBLE` en ST-01
- **WHEN** u4 recoge B-001 indicando ST-09
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE`
