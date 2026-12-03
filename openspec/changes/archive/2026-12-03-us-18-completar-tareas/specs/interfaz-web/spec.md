# Spec Delta

## ADDED Requirements

### Requirement: Completar una tarea desde la cola
Cada tarea `ASIGNADA` al usuario elegido en la sección «Tareas» SHALL tener un botón «Completar»; las `PENDIENTE` y las asignadas a otro no lo tienen. Para `RECARGAR` el botón completa directamente; para `RECOGER` pide una «Estación de destino» (selector con las estaciones); para `REPONER` pide la «Estación de origen» (selector sin la estación de la tarea) y los «Vehículos» (ids separados por comas); para `RETIRAR` pide la «Estación de destino» y los «Vehículos». Todos los campos tienen etiqueta. Si la API responde bien, la fila pasa a `HECHA` y desaparece de la sección de tareas abiertas; si rechaza, se muestra el error con `AvisoError` y la fila no cambia.

#### Scenario: [US-18] UI Completar una reposición
- **GIVEN** la sección «Tareas» con una `REPONER` de ST-07 `ASIGNADA` a u4 y la API responde la tarea `HECHA`
- **WHEN** u4 pulsa «Completar», elige la estación de origen ST-01, escribe «B-001, B-002» y envía
- **THEN** la API recibe `POST /api/tareas/:id/completar` con `origenId` ST-01 y `vehiculoIds` B-001 y B-002 y la tarea desaparece de las abiertas

#### Scenario: [US-19] UI Completar una retirada
- **GIVEN** la sección «Tareas» con una `RETIRAR` de ST-02 `ASIGNADA` a u4
- **WHEN** u4 pulsa «Completar», elige la estación de destino ST-05, escribe «B-001» y envía
- **THEN** la API recibe `destinoId` ST-05 y `vehiculoIds` B-001

#### Scenario: [US-20] UI Completar una recogida
- **GIVEN** la sección «Tareas» con una `RECOGER` de P-017 `ASIGNADA` a u4
- **WHEN** u4 pulsa «Completar», elige la estación de destino ST-02 y envía
- **THEN** la API recibe `estacionId` ST-02

#### Scenario: [US-20] UI Completar una recarga
- **GIVEN** la sección «Tareas» con una `RECARGAR` de P-018 `ASIGNADA` a u4
- **WHEN** u4 pulsa «Completar»
- **THEN** la API recibe la petición sin cuerpo y la tarea desaparece de las abiertas

#### Scenario: [US-18] UI Solo el titular ve «Completar»
- **GIVEN** la sección «Tareas» con una tarea `PENDIENTE` y una `ASIGNADA` a otro usuario
- **WHEN** u4 abre «Cola del operario»
- **THEN** ninguna de las dos tiene botón «Completar»

#### Scenario: [US-18] UI Estación llena a la vista
- **GIVEN** que la API responde `ESTACION_LLENA` al completar
- **WHEN** u4 envía el formulario
- **THEN** el aviso muestra `ESTACION_LLENA` con un mensaje en castellano y la fila sigue `ASIGNADA` con su botón

#### Scenario: [US-18] UI Cada código de completar tiene mensaje propio
- **GIVEN** los códigos `TAREA_NO_ASIGNADA`, `NO_ES_TITULAR`, `VEHICULOS_INSUFICIENTES`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA` y `PETICION_INVALIDA`
- **WHEN** se busca su mensaje en el catálogo
- **THEN** cada uno tiene un texto propio y en castellano
