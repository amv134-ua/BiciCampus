# Spec Delta

## ADDED Requirements

### Requirement: Sección de tareas en la «Cola del operario»
La vista «Cola del operario» SHALL incluir, antes de la cola de incidencias, una sección «Tareas» que pide `GET /api/tareas` al abrirse y muestra las tareas abiertas en el orden recibido, sin cambiar el comportamiento de la cola de incidencias, que sigue visible. Cada fila SHALL mostrar la prioridad, el tipo en castellano («Reponer», «Retirar», «Recoger», «Recargar»), el destino (la estación o el vehículo de la tarea), la cantidad si la hay y el estado; las `ASIGNADA` muestran a quién. Sin tareas abiertas, la sección dice «No hay tareas abiertas». Los errores usan `AvisoError`.

#### Scenario: [US-16] UI Pantalla de la cola con tareas
- **GIVEN** que la API responde las tareas `PENDIENTE` `REPONER` de ST-07 (`ALTA`) y `RECARGAR` de P-018 (`BAJA`) y una incidencia abierta
- **WHEN** u4 abre «Cola del operario»
- **THEN** ve la sección «Tareas» con Reponer de ST-07 antes que Recargar de P-018 y la cola de incidencias sigue visible

#### Scenario: [US-16] UI Sin tareas abiertas
- **GIVEN** que la API responde una lista de tareas vacía
- **WHEN** u4 abre «Cola del operario»
- **THEN** la sección de tareas dice «No hay tareas abiertas»

#### Scenario: [US-16] UI Error al pedir las tareas
- **GIVEN** que la API responde `ROL_NO_AUTORIZADO` a `GET /api/tareas`
- **WHEN** se abre «Cola del operario»
- **THEN** el aviso de error muestra el código y un mensaje en castellano, a la vista

### Requirement: Tomar una tarea desde la cola
Cada tarea `PENDIENTE` de la sección «Tareas» SHALL tener un botón «Tomar» que llama a `POST /api/tareas/:id/tomar` y, si responde bien, actualiza la fila a `ASIGNADA` sin recargar la página y sin mostrar el botón. Las `ASIGNADA` no tienen botón. Si la API rechaza la petición, se muestra el error con `AvisoError` y la fila no cambia. El catálogo de mensajes SHALL incluir `TAREA_NO_PENDIENTE`, `CUPO_OPERARIO` y `TAREA_NO_ENCONTRADA`, cada uno con texto propio en castellano.

#### Scenario: [US-17] UI Tomar una tarea
- **GIVEN** la sección «Tareas» con una `REPONER` `PENDIENTE` de ST-07 y la API responde la tarea `ASIGNADA` a u4
- **WHEN** u4 pulsa «Tomar»
- **THEN** la fila pasa a `ASIGNADA` y el botón «Tomar» desaparece

#### Scenario: [US-17] UI Cupo completo
- **GIVEN** que la API responde `CUPO_OPERARIO` al tomar
- **WHEN** u4 pulsa «Tomar»
- **THEN** el aviso muestra `CUPO_OPERARIO` con un mensaje que explica el máximo de 3 tareas asignadas y la fila sigue `PENDIENTE` con su botón

#### Scenario: [US-17] UI Cada código de tareas tiene mensaje propio
- **GIVEN** los códigos `TAREA_NO_PENDIENTE`, `CUPO_OPERARIO` y `TAREA_NO_ENCONTRADA`
- **WHEN** se busca su mensaje en el catálogo
- **THEN** cada uno tiene un texto distinto y en castellano
