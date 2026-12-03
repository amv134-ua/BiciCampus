## ADDED Requirements

### Requirement: Vista «Cola del operario» solo para el OPERARIO
La cabecera SHALL mostrar un botón «Cola del operario» únicamente cuando el usuario elegido es `OPERARIO` (u4), que abre una vista propia (como «Mi cuenta» y «Panel de flota», sin router ni dependencias nuevas) excluyente con las demás vistas y con vuelta a estaciones. La vista SHALL pedir `GET /api/incidencias` al abrirse y al cambiar de usuario, mostrar solo las incidencias sin resolver (`ABIERTA` y `EN_REPARACION`) en el orden recibido, y cerrarse si el usuario elegido deja de ser OPERARIO. Cada fila SHALL mostrar la gravedad (`GRAVE`/`LEVE`), el vehículo, el tipo en castellano («Frenos», «Pinchazo», «Batería», «Luces», «Cadena», «Otro»), la descripción entre comillas, el estado y un botón: «Tomar» si está `ABIERTA` o «Resolver» si está `EN_REPARACION`. Sin incidencias sin resolver, la vista dice «No hay incidencias abiertas». Los errores usan `AvisoError` (código y mensaje, a la vista con scroll y foco).

#### Scenario: [US-46] UI El botón solo aparece para el operario
- **GIVEN** la interfaz con u1 elegido
- **WHEN** se elige u4 en el selector y después u5
- **THEN** «Cola del operario» aparece con u4 y no aparece con u1 ni con u5, y «Panel de flota» no aparece con u4

#### Scenario: [US-46] UI Pantalla de la cola (R10)
- **GIVEN** que la API responde la incidencia de B-060 (`GRAVE`, `FRENOS`, «Freno trasero sin respuesta», `ABIERTA`) y una `LEVE` `ABIERTA` de `LUCES` sobre B-004 con «Luz trasera no enciende»
- **WHEN** u4 abre «Cola del operario»
- **THEN** ve primero GRAVE B-060 Frenos «Freno trasero sin respuesta» ABIERTA con [Tomar] y después LEVE B-004 Luces «Luz trasera no enciende» ABIERTA con [Tomar]

#### Scenario: [US-46] UI Las resueltas no salen en la cola
- **GIVEN** que la API devuelve una incidencia `RESUELTA` junto a una `ABIERTA`
- **WHEN** u4 abre «Cola del operario»
- **THEN** solo ve la `ABIERTA`

#### Scenario: [US-46] UI Cola vacía
- **GIVEN** que la API devuelve una lista vacía
- **WHEN** u4 abre «Cola del operario»
- **THEN** ve «No hay incidencias abiertas»

#### Scenario: [US-46] UI Error al cargar la cola
- **GIVEN** que la API responde `ROL_NO_AUTORIZADO`
- **WHEN** se abre la cola
- **THEN** se muestra `ROL_NO_AUTORIZADO` con un mensaje en castellano

### Requirement: Tomar y resolver desde la cola
El botón «Tomar» SHALL llamar a `PATCH /api/incidencias/:id` con `{ estado: "EN_REPARACION" }` y, con 200, la fila SHALL pasar a `EN_REPARACION` y mostrar «Resolver». «Resolver» SHALL llamar con `{ estado: "RESUELTA" }` y, con 200, la fila SHALL salir de la cola y la interfaz volver a pedir la cola. Con un error la pantalla SHALL mostrar su `code` y un mensaje en castellano, a la vista con scroll y foco, y la fila no cambia.

#### Scenario: [US-47] UI Botones de la cola (R9)
- **GIVEN** que u4 ve la cola con la incidencia de B-060 `ABIERTA` y la API responde 200 al `PATCH`
- **WHEN** u4 pulsa [Tomar]
- **THEN** la fila pasa a `EN_REPARACION` y muestra [Resolver], y se llamó a `PATCH /api/incidencias/<id>` con `{ "estado": "EN_REPARACION" }`

#### Scenario: [US-47] UI Error al tomar
- **GIVEN** que u4 ve la cola y la API responde `TRANSICION_INVALIDA`
- **WHEN** u4 pulsa [Tomar]
- **THEN** se muestra `TRANSICION_INVALIDA` con un mensaje en castellano, a la vista con el foco, y la fila sigue `ABIERTA`

#### Scenario: [US-48] UI Pantalla tras resolver (R11)
- **GIVEN** que u4 ve la cola con la incidencia de B-060 `EN_REPARACION` y la API responde 200 al `PATCH`, y después una cola sin esa incidencia
- **WHEN** u4 pulsa [Resolver]
- **THEN** la fila sale de la cola y se llamó a `PATCH` con `{ "estado": "RESUELTA" }`

### Requirement: Catálogo de mensajes de la cola
La interfaz SHALL tener un mensaje en castellano, distinto del código, para `TRANSICION_INVALIDA` e `INCIDENCIA_NO_ENCONTRADA`; `FILTRO_INVALIDO`, `PETICION_INVALIDA` y `ROL_NO_AUTORIZADO` ya lo tienen.

#### Scenario: [US-47] UI Cada código de la cola tiene mensaje propio
- **GIVEN** los códigos `TRANSICION_INVALIDA` e `INCIDENCIA_NO_ENCONTRADA`
- **WHEN** la interfaz traduce el error
- **THEN** el mensaje es en castellano y distinto del código
