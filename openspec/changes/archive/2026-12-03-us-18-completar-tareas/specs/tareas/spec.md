# Spec Delta

## ADDED Requirements

### Requirement: Completar una tarea: reglas comunes
`POST /api/tareas/:id/completar` SHALL pasar una tarea `ASIGNADA` a `HECHA` con `hechaEn` igual al instante del reloj y responder 200 con la tarea. Orden de validación: rol `OPERARIO` (`ROL_NO_AUTORIZADO`, 422) → tarea existente (`TAREA_NO_ENCONTRADA`, 404) → tarea `ASIGNADA` (`TAREA_NO_ASIGNADA`, 409) → titular, el operario al que está asignada (`NO_ES_TITULAR`, 422) → petición, vehículos y docks según el tipo. Un rechazo MUST dejar la tarea y los vehículos intactos. Comprobación y cambio MUST hacerse en una sola transacción. Completar no depende del horario.

#### Scenario: [US-18] CA10 · Completar una tarea que no está ASIGNADA
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con una tarea `REPONER` `PENDIENTE` para ST-07
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001
- **THEN** recibe el error `TAREA_NO_ASIGNADA` y la tarea sigue `PENDIENTE` y B-001 sigue en ST-01

#### Scenario: [US-18] CA11 · Otro operario no puede completar una tarea ajena
- **GIVEN** un segundo `OPERARIO` distinto de u4, con una tarea `REPONER` de ST-07 `ASIGNADA` (la semilla solo tiene a u4: el test crea al segundo)
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001
- **THEN** recibe el error `NO_ES_TITULAR` y la tarea sigue `ASIGNADA` al otro operario y B-001 sigue en ST-01

#### Scenario: [US-18] CA12 · Un USUARIO no puede completar tareas
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u1 (USUARIO) completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001
- **THEN** recibe el error `ROL_NO_AUTORIZADO` y la tarea sigue `ASIGNADA` a u4

#### Scenario: [US-18] CA13 · Una tarea que no existe
- **WHEN** u4 completa una tarea que no existe
- **THEN** recibe el error `TAREA_NO_ENCONTRADA`

#### Scenario: [US-18] CA14 · Cuerpo sin vehiculoIds
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-01 y sin `vehiculoIds`
- **THEN** recibe el error `PETICION_INVALIDA` y la tarea sigue `ASIGNADA`

#### Scenario: [US-18] CA15 · La tarea hecha guarda cuándo se hizo
- **GIVEN** el reloj y el estado de `[US-18] CA1`
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001 a B-004
- **THEN** la respuesta es 200 con la tarea `HECHA` y `hechaEn` igual a las 09:00 del reloj

### Requirement: Completar una tarea REPONER
Al completar una tarea `REPONER` el cuerpo SHALL ser `{ origenId, vehiculoIds }`. `PETICION_INVALIDA` si el cuerpo no tiene esa forma, si `vehiculoIds` repite un id o si `origenId` es la estación de la tarea. Con `vehiculoIds` vacío, `VEHICULOS_INSUFICIENTES` (422). Cada vehículo MUST existir, estar `DISPONIBLE` y en `origenId`; si no, `VEHICULO_NO_DISPONIBLE` (409). Si la estación de la tarea no tiene docks para todos (`presentes + n > capacidad`), `ESTACION_LLENA` (409). Si todo es válido, los vehículos pasan a ser presentes de la estación de la tarea, `DISPONIBLE`. Puede moverse menos o más vehículos que `cantidad`.

#### Scenario: [US-18] CA1 · Reponer ST-07 con 4 bicis de ST-01
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con B-053, B-054, B-055 y P-018 `EN_USO` y u4 con `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001, B-002, B-003 y B-004
- **THEN** la tarea queda `HECHA`, B-001 a B-004 quedan `DISPONIBLE` en ST-07 y ST-07 tiene 6 vehículos y ST-01 tiene 6 bicis

#### Scenario: [US-18] CA2 · La estación de destino no tiene docks para todos
- **GIVEN** que ST-07 tiene 11 vehículos presentes (B-051 a B-055, P-018 y B-001 a B-005) y u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-006 y B-007
- **THEN** recibe el error `ESTACION_LLENA` y la tarea sigue `ASIGNADA` y B-006 y B-007 siguen en ST-01

#### Scenario: [US-18] CA3 · Reponer con 2 vehículos aunque la cantidad sea 4
- **GIVEN** el reloj y el estado de `[US-18] CA1`
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001 y B-002
- **THEN** la tarea queda `HECHA` y ST-07 tiene 4 vehículos

#### Scenario: [US-18] CA4 · Sin ningún vehículo
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` vacío
- **THEN** recibe el error `VEHICULOS_INSUFICIENTES` y la tarea sigue `ASIGNADA`

#### Scenario: [US-18] CA5 · Un vehículo que no está en la estación de origen
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-020
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE` y B-020 sigue en ST-03

#### Scenario: [US-18] CA6 · Un vehículo que no está DISPONIBLE
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-08 y `vehiculoIds` B-060
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE` y B-060 sigue `AVERIADO` en ST-08

#### Scenario: [US-18] CA7 · Reponer con más vehículos que la cantidad
- **GIVEN** el reloj y el estado de `[US-18] CA1`
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001, B-002, B-003, B-004 y B-005
- **THEN** la tarea queda `HECHA` y ST-07 tiene 7 vehículos

#### Scenario: [US-18] CA8 · Ids de vehículo repetidos
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-01 y `vehiculoIds` B-001 y B-001
- **THEN** recibe el error `PETICION_INVALIDA` y la tarea sigue `ASIGNADA` y B-001 sigue en ST-01

#### Scenario: [US-18] CA9 · El origen es la misma estación de la tarea
- **GIVEN** que u4 tiene `ASIGNADA` una tarea `REPONER` de ST-07 con `cantidad` 4
- **WHEN** u4 completa la tarea con `origenId` ST-07 y `vehiculoIds` B-051
- **THEN** recibe el error `PETICION_INVALIDA` y la tarea sigue `ASIGNADA` y B-051 sigue en ST-07

### Requirement: Completar una tarea RETIRAR
Al completar una tarea `RETIRAR` el cuerpo SHALL ser `{ destinoId, vehiculoIds }` con las mismas reglas de petición y vehículos que `REPONER`, cambiando el sentido: los vehículos MUST existir, estar `DISPONIBLE` y en la estación de la tarea, y `destinoId` MUST ser distinto de ella. Un destino inexistente o inactivo da `ESTACION_NO_OPERATIVA` (409) y uno sin docks para todos, `ESTACION_LLENA` (409). Si todo es válido, los vehículos pasan a ser presentes de `destinoId`, `DISPONIBLE`.

#### Scenario: [US-19] CA1 · Retirar 3 vehículos de ST-02 hacia ST-05
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:00 y el estado semilla de E1 y las zonas semilla de CR1, con ST-02 con 13 vehículos presentes (B-011 a B-018, P-005 a P-007, B-001 y B-002) y u4 con `ASIGNADA` una tarea `RETIRAR` de ST-02 con `cantidad` 3
- **WHEN** u4 completa la tarea con `destinoId` ST-05 y `vehiculoIds` B-001, B-002 y B-011
- **THEN** la tarea queda `HECHA`, B-001, B-002 y B-011 quedan `DISPONIBLE` en ST-05 y ST-02 tiene 10 vehículos y ST-05 tiene 11

#### Scenario: [US-19] CA2 · La estación de destino no tiene docks para todos
- **GIVEN** el estado de `[US-19] CA1` y que ST-04 tiene 11 vehículos presentes (B-028 a B-034, P-011, P-012, B-003 y B-004)
- **WHEN** u4 completa la tarea con `destinoId` ST-04 y `vehiculoIds` B-001, B-002 y B-011
- **THEN** recibe el error `ESTACION_LLENA` y la tarea sigue `ASIGNADA` y B-001, B-002 y B-011 siguen en ST-02

#### Scenario: [US-19] CA3 · Sin ningún vehículo
- **GIVEN** el estado de `[US-19] CA1`
- **WHEN** u4 completa la tarea con `destinoId` ST-05 y `vehiculoIds` vacío
- **THEN** recibe el error `VEHICULOS_INSUFICIENTES` y la tarea sigue `ASIGNADA`

#### Scenario: [US-19] CA4 · Un vehículo que no está en la estación de la tarea
- **GIVEN** el estado de `[US-19] CA1`
- **WHEN** u4 completa la tarea con `destinoId` ST-05 y `vehiculoIds` B-019
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE` y B-019 sigue en ST-03

#### Scenario: [US-19] CA5 · Ids de vehículo repetidos
- **GIVEN** el estado de `[US-19] CA1`
- **WHEN** u4 completa la tarea con `destinoId` ST-05 y `vehiculoIds` B-001 y B-001
- **THEN** recibe el error `PETICION_INVALIDA` y la tarea sigue `ASIGNADA` y B-001 sigue en ST-02

#### Scenario: [US-19] CA6 · El destino es la misma estación de la tarea
- **GIVEN** el estado de `[US-19] CA1`
- **WHEN** u4 completa la tarea con `destinoId` ST-02 y `vehiculoIds` B-001
- **THEN** recibe el error `PETICION_INVALIDA` y la tarea sigue `ASIGNADA` y B-001 sigue en ST-02

#### Scenario: [US-19] CA7 · Un destino no operativo
- **GIVEN** el estado de `[US-19] CA1`
- **WHEN** u4 completa la tarea con `destinoId` ST-09 y `vehiculoIds` B-001
- **THEN** recibe el error `ESTACION_NO_OPERATIVA` y la tarea sigue `ASIGNADA` y B-001 sigue en ST-02

### Requirement: Completar tareas RECOGER y RECARGAR
Al completar una tarea `RECOGER` el cuerpo SHALL ser `{ estacionId }` (si no, `PETICION_INVALIDA`) y se aplica la regla de recogida de CR1: el vehículo MUST estar `FUERA_DE_ESTACION` (si no, `VEHICULO_NO_DISPONIBLE`), `estacionId` MUST ser una estación activa (si no, `ESTACION_NO_OPERATIVA`) y con dock libre (si no, `ESTACION_LLENA`); el vehículo pasa a `DISPONIBLE` en esa estación sin zona y con su batería. Al completar una `RECARGAR` no hay cuerpo: el patinete MUST estar `DISPONIBLE` en una estación (si no, `VEHICULO_NO_DISPONIBLE`) y su batería pasa a 100.

#### Scenario: [US-20] CA1 · Hilo de P-017, paso 2: recoger hacia ST-02
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 10:10 y el estado semilla de E1 y las zonas semilla de CR1, con P-017 `FUERA_DE_ESTACION` en Z-01 con batería 17 % y u4 con `ASIGNADA` una tarea `RECOGER` para P-017
- **WHEN** u4 completa la tarea con `estacionId` ST-02
- **THEN** la tarea queda `HECHA` y P-017 queda `DISPONIBLE` en ST-02 con batería 17 %, `reservable` false y la marca «batería baja»

#### Scenario: [US-20] CA2 · Recoger hacia una estación llena
- **GIVEN** que P-017 está `FUERA_DE_ESTACION` en Z-01, ST-07 tiene 12 vehículos presentes (con B-001 a B-006) y u4 tiene `ASIGNADA` una tarea `RECOGER` para P-017
- **WHEN** u4 completa la tarea con `estacionId` ST-07
- **THEN** recibe el error `ESTACION_LLENA` y P-017 sigue `FUERA_DE_ESTACION` en Z-01 y la tarea sigue `ASIGNADA`

#### Scenario: [US-20] CA3 · Recoger hacia una estación no operativa
- **GIVEN** que P-017 está `FUERA_DE_ESTACION` en Z-01 y u4 tiene `ASIGNADA` una tarea `RECOGER` para P-017
- **WHEN** u4 completa la tarea con `estacionId` ST-09
- **THEN** recibe el error `ESTACION_NO_OPERATIVA` y P-017 sigue `FUERA_DE_ESTACION` en Z-01 y la tarea sigue `ASIGNADA`

#### Scenario: [US-20] CA4 · Hilo de P-017, paso 4: recargar al 100 %
- **GIVEN** que P-017 está `DISPONIBLE` en ST-02 con batería 17 % y u4 tiene `ASIGNADA` una tarea `RECARGAR` para P-017
- **WHEN** u4 completa la tarea
- **THEN** la tarea queda `HECHA` y P-017 tiene batería 100 %, `reservable` true y no tiene la marca «batería baja»

#### Scenario: [US-20] CA5 · Recargar un patinete que ya no está DISPONIBLE en estación
- **GIVEN** que P-019 está `EN_USO` con batería 10 % y u4 tiene `ASIGNADA` una tarea `RECARGAR` para P-019
- **WHEN** u4 completa la tarea
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE` y la tarea sigue `ASIGNADA` y P-019 sigue con batería 10 %

#### Scenario: [US-20] CA6 · Recoger un vehículo que ya no está FUERA_DE_ESTACION
- **GIVEN** que P-017 está `DISPONIBLE` en ST-02 con batería 17 % y u4 tiene `ASIGNADA` una tarea `RECOGER` para P-017
- **WHEN** u4 completa la tarea con `estacionId` ST-02
- **THEN** recibe el error `VEHICULO_NO_DISPONIBLE` y la tarea sigue `ASIGNADA`

#### Scenario: [US-20] CA7 · Recoger sin indicar la estación
- **GIVEN** que P-017 está `FUERA_DE_ESTACION` en Z-01 y u4 tiene `ASIGNADA` una tarea `RECOGER` para P-017
- **WHEN** u4 completa la tarea sin `estacionId`
- **THEN** recibe el error `PETICION_INVALIDA` y la tarea sigue `ASIGNADA`
