## ADDED Requirements

### Requirement: Reportar una incidencia desde un vehículo
Cada vehículo mostrado (en la ficha o en la búsqueda) SHALL tener un botón «Reportar incidencia» que abre un formulario con un desplegable etiquetado «Tipo de incidencia» (`FRENOS`, `PINCHAZO`, `BATERIA`, `LUCES`, `CADENA`, `OTRO`), un campo etiquetado «Descripción» y un botón «Guardar incidencia», que llama a `POST /api/vehiculos/:id/incidencias`. Con 201 la interfaz SHALL mostrar «Incidencia registrada: queda ABIERTA», cerrar el formulario y recargar los datos visibles. Con un error SHALL mostrar su `code` y un mensaje en castellano junto al formulario, a la vista con scroll y foco. El formulario MUST NOT validar en el cliente la longitud de la descripción, para mostrar el `DESCRIPCION_INVALIDA` real de la API.

#### Scenario: [US-40] UI Formulario de la ficha
- **GIVEN** que u1 ve la ficha de ST-01 y la API responde 201 con estado `ABIERTA`
- **WHEN** u1 pulsa «Reportar incidencia» en B-004, elige `LUCES`, escribe «Luz trasera no enciende» y pulsa «Guardar incidencia»
- **THEN** se muestra «Incidencia registrada: queda ABIERTA»

#### Scenario: [US-40] UI Tipo no aplicable
- **GIVEN** que la API responde `TIPO_NO_APLICABLE`
- **WHEN** u1 guarda `BATERIA` en una bici
- **THEN** se muestra el código `TIPO_NO_APLICABLE` y un mensaje en castellano

#### Scenario: [US-41] UI Descripción inválida
- **GIVEN** que la API responde `DESCRIPCION_INVALIDA`
- **WHEN** u1 envía el formulario de B-005 con «mal»
- **THEN** se muestra `DESCRIPCION_INVALIDA` con un mensaje en castellano
- **AND** el aviso queda a la vista con el foco

#### Scenario: [US-44] UI Incidencia duplicada
- **GIVEN** que la API responde `INCIDENCIA_DUPLICADA`
- **WHEN** u1 guarda de nuevo `LUCES` en B-004
- **THEN** se muestra `INCIDENCIA_DUPLICADA` con un mensaje en castellano

#### Scenario: [US-45] UI Límite de incidencias
- **GIVEN** que la API responde `LIMITE_INCIDENCIAS`
- **WHEN** u1 guarda una sexta incidencia del día
- **THEN** se muestra `LIMITE_INCIDENCIAS` con un mensaje en castellano

### Requirement: Un vehículo averiado no se reserva ni se desbloquea desde la interfaz
Un vehículo con estado `AVERIADO` SHALL mostrar «Reservar (10 min)» y «Desbloquear» deshabilitados. Los demás estados MUST conservar «Desbloquear» habilitado (el titular de una reserva lo necesita).

#### Scenario: [US-42] UI Vehículo averiado
- **GIVEN** que la ficha de ST-01 muestra B-003 `AVERIADO`
- **WHEN** se muestra la ficha
- **THEN** «Reservar (10 min)» y «Desbloquear» de B-003 están deshabilitados
- **AND** «Desbloquear» de un vehículo `DISPONIBLE` sigue habilitado

### Requirement: Catálogo de mensajes de E4
La interfaz SHALL tener un mensaje en castellano, distinto del código, para cada código de error de reportar: `DESCRIPCION_INVALIDA`, `TIPO_NO_APLICABLE`, `INCIDENCIA_DUPLICADA` y `LIMITE_INCIDENCIAS`.

#### Scenario: [US-40] UI Cada código de reportar tiene mensaje propio
- **GIVEN** cada uno de los cuatro códigos de este requisito
- **WHEN** la interfaz traduce el error
- **THEN** el mensaje es en castellano y distinto del código

### Requirement: Reportar una incidencia desde el panel «Tu préstamo»
El panel «Tu préstamo» SHALL ofrecer un botón «Reportar incidencia» que abre el mismo formulario del requisito «Reportar una incidencia desde un vehículo», aplicado al vehículo del préstamo en curso (`vehiculoId`), con la misma confirmación, los mismos errores a la vista y la recarga de datos al guardar. Es la vía para avisar de una avería mientras el vehículo está `EN_USO`, cuando ya no aparece en la ficha de ninguna estación.

#### Scenario: [US-40] UI Reportar desde el panel Tu préstamo
- **GIVEN** que u1 tiene un préstamo en curso sobre B-006 y la API responde 201 con estado `ABIERTA`
- **WHEN** u1 pulsa «Reportar incidencia» en el panel «Tu préstamo», elige `FRENOS`, escribe «Freno trasero sin respuesta» y pulsa «Guardar incidencia»
- **THEN** la interfaz llama a `POST /api/vehiculos/B-006/incidencias` y muestra «Incidencia registrada: queda ABIERTA»

#### Scenario: [US-41] UI Error al reportar desde el panel Tu préstamo
- **GIVEN** que u1 tiene un préstamo en curso y la API responde `DESCRIPCION_INVALIDA`
- **WHEN** u1 envía el formulario del panel con «mal»
- **THEN** se muestra `DESCRIPCION_INVALIDA` con un mensaje en castellano, a la vista con el foco

### Requirement: Espacio entre el recuento de patinetes y «disponibles» en la ficha
El resumen de la ficha de estación SHALL separar con un espacio el recuento de patinetes del texto «disponibles» (p. ej. «3 patinetes disponibles», nunca «3 patinetesdisponibles»).

#### Scenario: [US-2] UI Espacio entre patinetes y disponibles
- **GIVEN** que la ficha de una estación tiene 3 patinetes disponibles
- **WHEN** se muestra la ficha
- **THEN** el texto contiene «patinetes disponibles» y no contiene «patinetesdisponibles»

