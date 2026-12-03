# interfaz-web Specification

## Purpose

Define las pantallas de BiciCampus en `apps/web` para consultar estaciones y vehículos y para reservar, desbloquear y devolver, con la cabecera de usuario demo y los errores de la API presentados en castellano.

## Requirements

### Requirement: Cabecera con selector de usuario demo
La interfaz SHALL mostrar en todas las pantallas una cabecera con el título «BiciCampus» y un selector etiquetado «Usuario» con u1 a u5 (nombre y rol). Cada petición a la API SHALL llevar la cabecera `X-Usuario-Id` con el usuario elegido; por defecto `u1`. No hay login, contraseña ni token.

#### Scenario: [US-1] UI El selector ofrece los cinco usuarios demo
- **WHEN** se muestra la interfaz
- **THEN** el selector «Usuario» ofrece u1 Laia Ferrer, u2 Marc Soler, u3 Nerea Climent, u4 Pau Gisbert y u5 Joan Martí, con u1 seleccionado

#### Scenario: [US-1] UI Las peticiones llevan el usuario elegido
- **GIVEN** que se ha elegido u2 en el selector
- **WHEN** la interfaz pide cualquier dato a la API
- **THEN** la petición lleva `X-Usuario-Id: u2`

### Requirement: Lista de estaciones
La interfaz SHALL mostrar, con `GET /api/estaciones`, una fila por estación en el orden recibido con su nombre, las bicis y los patinetes disponibles, los docks libres y el semáforo (`NORMAL`, `VACIA` o `LLENA`) como texto además de color, y un botón «Ver». Los recuentos SHALL usar el singular con una unidad («1 bici», «1 patinete») y el plural en los demás casos («0 patinetes», «10 bicis»), en toda la interfaz.

#### Scenario: [US-1] UI Singular con una sola unidad
- **GIVEN** que la API devuelve CPI con 1 bici y 1 patinete disponibles
- **WHEN** se muestra la lista
- **THEN** la fila de CPI muestra «1 bici» y «1 patinete», y no «1 bicis» ni «1 patinetes»

#### Scenario: [US-1] UI Cada estación muestra su disponibilidad
- **GIVEN** que la API devuelve Ágora con 10 bicis, 4 patinetes, 2 docks libres y semáforo `NORMAL`
- **WHEN** se muestra la lista
- **THEN** la fila de Ágora muestra 10 bicis, 4 patinetes, «Docks libres 2» y el texto `NORMAL`, y un botón «Ver»

#### Scenario: [US-1] UI El semáforo se distingue por texto
- **GIVEN** que la API devuelve una estación `LLENA` y otra `VACIA`
- **WHEN** se muestra la lista
- **THEN** cada fila muestra el texto `LLENA` o `VACIA` respectivamente, sin depender solo del color

### Requirement: Ficha de estación con batería baja
Al pulsar «Ver» la interfaz SHALL mostrar, con `GET /api/estaciones/:id`, la ficha con la disponibilidad de la estación y una fila por vehículo (id, tipo, estado, batería de los patinetes). Un vehículo con `marca` «batería baja» SHALL mostrar esa marca como texto. Si la API responde `ESTACION_NO_ENCONTRADA`, la interfaz SHALL mostrar el error.

#### Scenario: [US-2] UI La ficha lista los vehículos de la estación
- **GIVEN** que la API devuelve la ficha de ST-01 con B-001 y P-001 (batería 100)
- **WHEN** se pulsa «Ver» en Ágora
- **THEN** se muestran B-001 y P-001 con su estado, y P-001 con batería 100 %

#### Scenario: [US-4] UI Un patinete con batería baja lleva la marca
- **GIVEN** que la ficha de ST-07 incluye P-018 con batería 19, `reservable` false y `marca` «batería baja»
- **WHEN** se muestra la ficha
- **THEN** P-018 muestra el texto «batería baja» y su botón Reservar está deshabilitado

#### Scenario: [US-2] UI Estación inexistente
- **GIVEN** que la API responde 404 con `ESTACION_NO_ENCONTRADA`
- **WHEN** se pulsa «Ver»
- **THEN** se muestra el error con el código `ESTACION_NO_ENCONTRADA` y un mensaje en castellano

### Requirement: Búsqueda de vehículos con filtros
La interfaz SHALL ofrecer los filtros etiquetados «Tipo» (Todos, Bici, Patinete), «Estación» (Todas y las de la lista), «Batería ≥» y «Solo disponibles», y un botón «Buscar» que llama a `GET /api/vehiculos` con solo los filtros rellenados. El resultado SHALL mostrar cada vehículo con id, tipo, estado, estación y batería, o el texto «No hay vehículos que cumplan los filtros» si la lista está vacía.

#### Scenario: [US-3] UI Buscar patinetes con batería mínima
- **GIVEN** que la API devuelve P-001 y P-002 para `tipo=PATINETE&bateriaMin=20`
- **WHEN** se elige Tipo «Patinete», se escribe 20 en «Batería ≥» y se pulsa «Buscar»
- **THEN** la interfaz pide `GET /api/vehiculos?tipo=PATINETE&bateriaMin=20` y muestra P-001 y P-002

#### Scenario: [US-3] UI Búsqueda sin resultados
- **GIVEN** que la API devuelve una lista vacía
- **WHEN** se pulsa «Buscar»
- **THEN** se muestra «No hay vehículos que cumplan los filtros»

### Requirement: Filtro inválido
Si la búsqueda responde `FILTRO_INVALIDO`, la interfaz SHALL mostrar el error con su código y un mensaje en castellano junto a los filtros, sin borrar el resultado anterior ni validar el valor en el cliente (el valor se envía tal cual).

#### Scenario: [US-5] UI Batería fuera de rango
- **GIVEN** que la API responde 422 `FILTRO_INVALIDO` a `bateriaMin=150`
- **WHEN** se escribe 150 en «Batería ≥» y se pulsa «Buscar»
- **THEN** se muestra un aviso con el código `FILTRO_INVALIDO` y un mensaje que pide una batería entre 0 y 100

### Requirement: Reservar y desbloquear desde un vehículo
Cada vehículo mostrado (en la ficha o en la búsqueda) SHALL tener los botones «Reservar (10 min)» y «Desbloquear», que llaman a `POST /api/vehiculos/:id/reservar` y `/desbloquear`. Con éxito, la interfaz SHALL mostrar «Reservado hasta HH:MM» (hora de `expiraEn` en `Europe/Madrid`) o el préstamo en curso, y recargar los datos visibles. «Reservar» SHALL estar deshabilitado si `reservable` es false.

#### Scenario: [US-22] UI Reservar un vehículo
- **GIVEN** que la API responde 201 a la reserva de P-002 con `expiraEn` a las 09:20 (Europe/Madrid)
- **WHEN** se pulsa «Reservar (10 min)» en P-002
- **THEN** se muestra «Reservado hasta 09:20» y se vuelven a pedir los datos visibles

#### Scenario: [US-23] UI Desbloquear un vehículo
- **GIVEN** que la API responde 201 al desbloqueo de B-001 con el código `BC-7K3Q`
- **WHEN** se pulsa «Desbloquear» en B-001
- **THEN** se muestra el préstamo en curso con el código `BC-7K3Q`

### Requirement: Préstamo en curso y devolución
La interfaz SHALL pedir `GET /api/prestamos/en-curso` al cargar y al cambiar de usuario y, si hay préstamo, mostrar «Tu préstamo <código>» con el vehículo, la estación de origen, el tiempo transcurrido `HH:MM:SS` desde `inicio` y un selector etiquetado «Devolver en» con las estaciones activas y un botón «Devolver». Devolver llama a `POST /api/prestamos/:id/devolver` con `{ estacionId }`; con 200 se muestra «Devuelto en N minutos» y desaparece el préstamo.

#### Scenario: [US-23] UI El préstamo en curso sobrevive a la recarga
- **GIVEN** que `GET /api/prestamos/en-curso` devuelve el préstamo `BC-7K3Q` de B-001 desde ST-01 iniciado hace 23 min 41 s
- **WHEN** se carga la interfaz
- **THEN** se muestra «Tu préstamo BC-7K3Q», «B-001 · desde Ágora · 00:23:41» y el selector «Devolver en»

#### Scenario: [US-23] UI Sin préstamo no se muestra el panel
- **GIVEN** que `GET /api/prestamos/en-curso` devuelve `{ "prestamo": null }`
- **WHEN** se carga la interfaz
- **THEN** no se muestra ningún panel «Tu préstamo»

#### Scenario: [US-27] UI Devolver en una estación
- **GIVEN** que hay un préstamo en curso y la API responde 200 con `minutos` 40 a la devolución en ST-05
- **WHEN** se elige ETSA en «Devolver en» y se pulsa «Devolver»
- **THEN** la interfaz envía `{ "estacionId": "ST-05" }`, muestra «Devuelto en 40 minutos» y el panel desaparece

#### Scenario: [US-23] UI Cambiar de usuario recarga el préstamo
- **GIVEN** que u1 tiene un préstamo en curso y u2 no
- **WHEN** se cambia el selector de u1 a u2
- **THEN** se vuelve a pedir el préstamo con `X-Usuario-Id: u2` y el panel desaparece

### Requirement: Errores de la API con código y mensaje en castellano
Cuando una operación de la API responde con `{ code, message }`, la interfaz SHALL mostrar un aviso (`role="alert"`) con el `code` y un mensaje en castellano. Para un código que la interfaz no conoce SHALL mostrar el `code` y el `message` de la API; si la petición falla sin respuesta, un aviso de que no se pudo contactar con el servidor.

#### Scenario: [US-23] UI Batería insuficiente al desbloquear
- **GIVEN** que la API responde 409 `BATERIA_INSUFICIENTE` al desbloquear P-018
- **WHEN** se pulsa «Desbloquear» en P-018
- **THEN** se muestra un aviso con `BATERIA_INSUFICIENTE` y un mensaje que indica que el patinete tiene menos del 20 % de batería

#### Scenario: [US-24] UI Fuera de horario
- **GIVEN** que la API responde 409 `FUERA_DE_SERVICIO` al reservar B-003
- **WHEN** se pulsa «Reservar (10 min)» en B-003
- **THEN** se muestra un aviso con `FUERA_DE_SERVICIO` y un mensaje que indica que el servicio funciona de 07:00 a 22:00

#### Scenario: [US-28] UI Estación llena al devolver
- **GIVEN** que la API responde 409 `ESTACION_LLENA` a la devolución en ST-07
- **WHEN** se pulsa «Devolver» con CPI elegida
- **THEN** se muestra un aviso con `ESTACION_LLENA` y el préstamo sigue visible

#### Scenario: [US-22] UI Código desconocido
- **GIVEN** que la API responde un error con `code` `OTRO_CODIGO` y `message` «Mensaje de la API»
- **WHEN** se pulsa «Reservar (10 min)»
- **THEN** el aviso muestra `OTRO_CODIGO` y «Mensaje de la API»

#### Scenario: [US-22] UI Servidor no disponible
- **GIVEN** que la petición falla sin respuesta de la API
- **WHEN** se pulsa «Reservar (10 min)»
- **THEN** se muestra un aviso de que no se pudo contactar con el servidor

### Requirement: El aviso de error queda a la vista
Cuando aparece un aviso de error, la interfaz SHALL desplazar la página hasta él y darle el foco del teclado, aunque la acción se haya pulsado en una parte baja de la página. Un aviso que ya está en pantalla y se reemplaza por otro SHALL conservar este comportamiento.

#### Scenario: [US-23] UI El aviso de error queda a la vista
- **GIVEN** un vehículo de la parte baja de la lista y que la API responde 409 `BATERIA_INSUFICIENTE` al desbloquearlo
- **WHEN** se pulsa «Desbloquear» en ese vehículo
- **THEN** se hace scroll hasta el aviso (`scrollIntoView`) y el aviso recibe el foco (`document.activeElement`)

#### Scenario: [US-23] UI Un segundo error también queda a la vista
- **GIVEN** que ya se muestra un aviso de error y la API responde otro error a la siguiente acción
- **WHEN** se pulsa otra acción que falla
- **THEN** el aviso nuevo se muestra, se hace scroll hasta él y recibe el foco

### Requirement: Catálogo de mensajes de E1 y E2
La interfaz SHALL tener un mensaje en castellano, distinto del código, para cada código de error de E1 y E2: `FILTRO_INVALIDO`, `ESTACION_NO_ENCONTRADA`, `ROL_NO_AUTORIZADO`, `VEHICULO_NO_ENCONTRADO`, `PRESTAMO_NO_ENCONTRADO`, `PETICION_INVALIDA`, `FUERA_DE_SERVICIO`, `VEHICULO_NO_DISPONIBLE`, `USUARIO_BLOQUEADO`, `PRESTAMO_ACTIVO`, `BATERIA_INSUFICIENTE`, `RESERVA_CADUCADA`, `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA`.

#### Scenario: [US-22] UI Cada código de E1 y E2 tiene mensaje propio
- **GIVEN** cada uno de los dieciséis códigos de este requisito
- **WHEN** la interfaz traduce el error
- **THEN** el mensaje es en castellano y distinto del código

### Requirement: Interfaz en castellano y accesible
Todos los textos SHALL estar en castellano. Cada control de formulario SHALL tener una etiqueta asociada y cada botón un texto accesible. El estado y el semáforo SHALL ir también como texto, no solo como color. El texto y los controles SHALL tener un contraste mínimo de 4,5:1 (WCAG AA) y los controles con foco SHALL mostrar un indicador visible.

#### Scenario: [US-3] UI Los filtros tienen etiqueta
- **WHEN** se muestran los filtros de búsqueda
- **THEN** cada campo se localiza por su etiqueta («Tipo», «Estación», «Batería ≥», «Solo disponibles»)

#### Scenario: [US-1] UI Todos los controles tienen nombre accesible
- **GIVEN** la interfaz con estaciones, una ficha abierta y un préstamo en curso
- **WHEN** se recorren todos los controles (selectores, campos, casillas y botones)
- **THEN** cada uno tiene un nombre accesible no vacío

#### Scenario: [US-1] UI El contraste de la paleta cumple AA
- **GIVEN** los pares de color de texto y fondo definidos en la hoja de estilos
- **WHEN** se calcula su relación de contraste
- **THEN** todos son de al menos 4,5:1

### Requirement: Diseño adaptable a móvil
La interfaz SHALL declarar la ventana de visualización (`meta viewport`) y SHALL mostrarse sin desbordamiento horizontal desde 320 px de ancho: los filtros, las filas de estaciones, las tarjetas de vehículo y el panel del préstamo se apilan en una columna en pantallas estrechas, y los botones tienen un área táctil de al menos 44 px de alto.

#### Scenario: [US-1] UI La hoja de estilos se adapta a pantallas estrechas
- **WHEN** se inspeccionan `index.html` y `estilos.css`
- **THEN** `index.html` declara `width=device-width` en `meta viewport` y la hoja de estilos define una disposición en columna por defecto, `@media (min-width: …)` para pantallas anchas y una altura mínima de 44 px en los botones

#### Scenario: [US-1] UI Sin desbordamiento horizontal en móvil
- **GIVEN** la aplicación servida con la API sembrada y una ventana de 360 px de ancho
- **WHEN** se revisan la lista de estaciones, una ficha, los resultados de búsqueda y el préstamo en curso
- **THEN** ninguna pantalla tiene barra de desplazamiento horizontal y todos los botones son alcanzables

### Requirement: La confirmación de devolución muestra el importe
Tras una devolución correcta, la interfaz SHALL mostrar el importe, el recargo (si es mayor que 0), el total y el bono aplicado (si lo hay), en euros con coma decimal, p. ej. «1,00 €». Los controles y el aviso MUST tener nombre accesible y quedar a la vista.

#### Scenario: Se muestra el importe al devolver (US-31)
- **GIVEN** que u1 tiene un préstamo en curso y la API responde `importeCent` 50, `recargoCent` 0 y `totalCent` 50
- **WHEN** u1 pulsa «Devolver»
- **THEN** la interfaz muestra «0,50 €» como importe y no muestra recargo

#### Scenario: Se muestra el recargo y el total (US-35)
- **GIVEN** que la API responde `importeCent` 600, `recargoCent` 500 y `totalCent` 1100
- **WHEN** u1 devuelve el préstamo
- **THEN** la interfaz muestra «6,00 €» de importe, «5,00 €» de recargo y «11,00 €» de total

#### Scenario: Se indica el bono aplicado (US-32)
- **GIVEN** que la API responde `bonoAplicado` `PLUS`
- **WHEN** u2 devuelve el préstamo
- **THEN** la interfaz indica que se ha aplicado el bono Plus

### Requirement: Mi cuenta muestra los cargos del día y el bloqueo
La interfaz SHALL tener una pantalla «Mi cuenta», accesible desde la cabecera, que pida `GET /api/usuarios/:id/cuenta` y muestre «Hoy has pagado X € de 6,00 € (tope diario)» y, si hay recargos hoy, aparte «+ Y € de recargos». Con bloqueo activo SHALL mostrar «Bloqueada hasta <dd/mm/aaaa> a las <hh:mm>»; con un solo exceso en 30 días, el aviso «Llevas 1 exceso de uso en los últimos 30 días. Al segundo: 7 días bloqueada.»; sin excesos, ninguno de los dos.

#### Scenario: [US-38] UI Total pagado hoy
- **GIVEN** que la cuenta de u1 indica `pagadoHoyCent` 500 y `recargosHoyCent` 0
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «Hoy has pagado 5,00 € de 6,00 € (tope diario)» y no se muestran recargos

#### Scenario: [US-38] UI Recargos aparte
- **GIVEN** que la cuenta indica `pagadoHoyCent` 600 y `recargosHoyCent` 500
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «Hoy has pagado 6,00 € de 6,00 € (tope diario)» y «+ 5,00 € de recargos»

#### Scenario: [US-38] UI Bloqueo en lugar del aviso
- **GIVEN** que la cuenta de u3 indica `bloqueadoHasta` el 27-nov a las 10:00 y 2 excesos
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «Bloqueada hasta 27/11/2026 a las 10:00» y no el aviso de 1 exceso

#### Scenario: [US-38] UI Aviso de un exceso
- **GIVEN** que la cuenta indica `excesos30Dias` 1 y ningún bloqueo
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «Llevas 1 exceso de uso en los últimos 30 días. Al segundo: 7 días bloqueada.»

#### Scenario: [US-38] UI Sin excesos no hay aviso
- **GIVEN** que la cuenta indica `excesos30Dias` 0 y ningún bloqueo
- **WHEN** se abre «Mi cuenta»
- **THEN** no se muestra ningún aviso de excesos ni de bloqueo

### Requirement: Fechas de Mi cuenta en formato español
Todas las fechas de la pantalla «Mi cuenta» (bloqueo, bono e historial) SHALL mostrarse en formato español dd/mm/aaaa, en `Europe/Madrid`.

#### Scenario: [US-38] UI Fecha de bloqueo en dd/mm/aaaa
- **GIVEN** que `bloqueadoHasta` es el 27-nov-2026 a las 10:00 (Europe/Madrid)
- **WHEN** se abre «Mi cuenta»
- **THEN** la fecha se muestra como 27/11/2026 y no como 2026-11-27

### Requirement: Mi cuenta muestra el bono, el viaje en curso y el historial
La pantalla «Mi cuenta» SHALL mostrar «Bono: ninguno» con el botón «Contratar bono» si no hay bono, o el bono vigente con sus fechas (dd/mm/aaaa); el viaje en curso o «No tienes ningún viaje en curso»; y el historial con código, vehículo, trayecto, fecha (dd/mm/aaaa), duración y total en euros con coma decimal; si el historial está vacío, «Aún no has hecho ningún viaje».

#### Scenario: [US-39] UI Sin bono
- **GIVEN** que la cuenta indica `bono` nulo
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «Bono: ninguno» y el botón «Contratar bono»

#### Scenario: [US-39] UI Historial y viaje en curso
- **GIVEN** que la cuenta tiene un préstamo en curso y dos viajes en el historial
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra el viaje en curso aparte y el historial con código, vehículo, fecha en dd/mm/aaaa, duración y total de cada viaje, el más reciente primero

#### Scenario: [US-39] UI Historial vacío
- **GIVEN** que `historial` está vacío
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «Aún no has hecho ningún viaje»

#### Scenario: [US-39] UI Bono vigente con fechas en español
- **GIVEN** que `bono` es el `PLUS` del 2026-11-15 al 2026-12-14
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra el bono Plus «del 15/11/2026 al 14/12/2026»

#### Scenario: [US-39] UI Sin viaje en curso
- **GIVEN** que `prestamoEnCurso` es nulo
- **WHEN** se abre «Mi cuenta»
- **THEN** se muestra «No tienes ningún viaje en curso»

### Requirement: Contratar bono desde Mi cuenta
El botón «Contratar bono» SHALL abrir un formulario con un selector etiquetado «Tipo de bono» (`BONO_BASICO`, `BONO_PLUS`) y un campo etiquetado «Fecha de inicio» (`YYYY-MM-DD`) rellenado con la fecha de hoy que envía `POST /api/usuarios/:id/bonos`. Con 201 la pantalla SHALL mostrar el bono contratado; con un error SHALL mostrar su `code` y un mensaje en castellano, a la vista, para `FECHA_NO_PERMITIDA`, `BONO_YA_ACTIVO`, `NO_ES_TITULAR` y `PETICION_INVALIDA`.

#### Scenario: [US-37] UI La fecha de inicio viene rellenada con hoy
- **GIVEN** que la fecha de hoy es el 2026-12-01 (Europe/Madrid)
- **WHEN** se abre el formulario de contratar bono
- **THEN** el campo «Fecha de inicio» muestra 2026-12-01

#### Scenario: [US-37] UI Contratar un bono
- **GIVEN** que u1 no tiene bono y la API responde 201 con `tipo` `PLUS`, `desde` 2026-12-01 y `hasta` 2026-12-30
- **WHEN** u1 elige `BONO_PLUS`, escribe 2026-12-01 y pulsa «Contratar»
- **THEN** la interfaz envía `{ "tipo": "BONO_PLUS", "desde": "2026-12-01" }` y muestra el bono Plus del 01/12/2026 al 30/12/2026

#### Scenario: [US-37] UI Error al contratar
- **GIVEN** que la API responde `BONO_YA_ACTIVO`
- **WHEN** u2 pulsa «Contratar»
- **THEN** se muestra el código `BONO_YA_ACTIVO` y un mensaje en castellano, a la vista

#### Scenario: [US-37] UI Los controles tienen nombre accesible
- **GIVEN** que se abre el formulario de contratar bono
- **WHEN** se inspeccionan sus controles
- **THEN** «Tipo de bono» y «Fecha de inicio» tienen etiqueta asociada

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

### Requirement: Vista «Panel de flota» solo para el GESTOR
La cabecera SHALL mostrar un botón «Panel de flota» únicamente cuando el usuario elegido es `GESTOR` (u5), que abre una vista propia (como «Mi cuenta», sin router ni dependencias nuevas) y puede volver a estaciones. La vista SHALL pedir `GET /api/panel` al abrirse y al cambiar de usuario, y mostrar el título «Panel de flota · hoy dd/mm» (día de `Europe/Madrid`). Si el usuario elegido deja de ser GESTOR, la vista del panel se cierra. Los errores de la API se muestran con `AvisoError` (código y mensaje en castellano, a la vista con scroll y foco).

#### Scenario: [US-49] UI El botón solo aparece para el gestor
- **GIVEN** la interfaz con u1 elegido
- **WHEN** se elige u5 en el selector y después u4
- **THEN** «Panel de flota» aparece con u5 y no aparece con u1 ni con u4

#### Scenario: [US-49] UI Título del panel
- **GIVEN** que u5 está elegido, el reloj de la interfaz marca el 1-dic-2026 y la API responde con datos del panel
- **WHEN** u5 pulsa «Panel de flota»
- **THEN** se muestra «Panel de flota · hoy 01/12» y se llamó a `GET /api/panel` con `X-Usuario-Id: u5`

#### Scenario: [US-49] UI Error al cargar el panel
- **GIVEN** que la API responde `ROL_NO_AUTORIZADO` al panel
- **WHEN** se abre el panel
- **THEN** se muestra `ROL_NO_AUTORIZADO` con un mensaje en castellano

### Requirement: Indicadores del panel con su formato
La vista SHALL mostrar los indicadores en una fila con estos textos: «Disponibilidad 98,7 %» (coma decimal, un decimal), «Viajes hoy 1», «Ingresos 0,00 €» (euros con coma decimal desde `ingresosHoyCent`), «Incidencias 2 (1 grave)» (`total` y `graves`, con «grave» en singular con 1 y «graves» en los demás casos) y la línea «Top salidas (7 d): ST-01 Ágora · ST-06 Área Deportiva · ST-03 ETSINF» (id y nombre de cada estación, en el orden recibido, separadas por « · »). Sin estaciones en el top, la línea dice «Top salidas (7 d): sin salidas». Los indicadores MUST tener nombre accesible y contraste AA.

#### Scenario: [US-49] UI Indicadores de disponibilidad, viajes, ingresos e incidencias
- **GIVEN** que la API responde `disponibilidadPct` 98,7, `viajesHoy` 1, `ingresosHoyCent` 0 e `incidenciasAbiertas` `{ total: 1, graves: 1, leves: 0 }`
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Disponibilidad 98,7 %», «Viajes hoy 1», «Ingresos 0,00 €» e «Incidencias 1 (1 grave)»

#### Scenario: [US-49] UI Disponibilidad con denominador cero
- **GIVEN** que la API responde `disponibilidadPct` 0
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Disponibilidad 0,0 %»

#### Scenario: [US-50] UI Ingresos en euros con coma
- **GIVEN** que la API responde `ingresosHoyCent` 1100 y `viajesHoy` 1
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Ingresos 11,00 €» y «Viajes hoy 1»

#### Scenario: [US-51] UI Desglose de incidencias
- **GIVEN** que la API responde `incidenciasAbiertas` `{ total: 2, graves: 1, leves: 1 }`
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Incidencias 2 (1 grave)»

#### Scenario: [US-51] UI Incidencias graves en plural
- **GIVEN** que la API responde `incidenciasAbiertas` `{ total: 3, graves: 2, leves: 1 }`
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Incidencias 3 (2 graves)»

#### Scenario: [US-52] UI Top de estaciones
- **GIVEN** que la API responde un top con ST-01 Ágora (3), ST-06 Área Deportiva (2) y ST-03 ETSINF (1)
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Top salidas (7 d): ST-01 Ágora · ST-06 Área Deportiva · ST-03 ETSINF»

#### Scenario: [US-52] UI Top vacío
- **GIVEN** que la API responde un top vacío
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Top salidas (7 d): sin salidas»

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

### Requirement: Indicadores de tareas en el panel de flota
La fila de indicadores de «Panel de flota» SHALL mostrar, junto a los existentes, «Tareas abiertas N» (con `tareasAbiertas`) y «Tiempo medio de resolución M min» (con `tiempoMedioResolucionMin`, entero). Los indicadores existentes MUST seguir visibles con su formato. Los nuevos MUST tener nombre accesible y contraste AA, como los demás.

#### Scenario: [US-49] UI Pantalla del panel con los indicadores de tareas
- **GIVEN** que la API responde `tareasAbiertas` 3 y `tiempoMedioResolucionMin` 45
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Tareas abiertas 3» y «Tiempo medio de resolución 45 min», y siguen visibles «Disponibilidad», «Viajes hoy», «Ingresos» e «Incidencias»

#### Scenario: [US-49] UI Sin tareas
- **GIVEN** que la API responde `tareasAbiertas` 0 y `tiempoMedioResolucionMin` 0
- **WHEN** u5 abre «Panel de flota»
- **THEN** ve «Tareas abiertas 0» y «Tiempo medio de resolución 0 min»
