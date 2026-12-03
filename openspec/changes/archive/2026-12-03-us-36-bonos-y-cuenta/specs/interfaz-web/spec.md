# Spec Delta

## ADDED Requirements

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
