# devoluciones Specification

## Purpose

TBD - created by archiving change us-27-devolver-en-estacion. Update Purpose after archive.

## Requirements

### Requirement: Devolver un vehículo en una estación
`POST /api/prestamos/:id/devolver` con `{ estacionId }` SHALL, para un préstamo `EN_CURSO`, responder 200 con el préstamo `FINALIZADO`: `fin` igual a la hora del reloj, `estacionDestinoId` igual a la estación indicada, `zonaDestinoId` nulo y `minutos` calculado. El vehículo SHALL pasar a `DISPONIBLE` en esa estación.

#### Scenario: CA1 · Devolver una bici en ST-05 (R10)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloquea B-001, y el reloj avanza a las 09:50
- **WHEN** u1 devuelve el préstamo con `POST /api/prestamos/:id/devolver` indicando `{ "estacionId": "ST-05" }`
- **THEN** la respuesta es 200 y el préstamo queda `FINALIZADO` con `minutos` 40
- **AND** B-001 queda `DISPONIBLE` en ST-05
- **AND** el préstamo tiene `estacionOrigenId` ST-01, `estacionDestinoId` ST-05, `zonaDestinoId` nulo y `fin` 09:50

### Requirement: Minutos redondeados hacia arriba
Los `minutos` del préstamo SHALL ser la duración entre `inicio` y `fin` redondeada hacia arriba al minuto entero.

#### Scenario: CA2 · Los minutos se redondean hacia arriba (R10)
- **GIVEN** que u1 desbloquea B-001 a las 09:10:00 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:40:01
- **THEN** el préstamo queda `FINALIZADO` con `minutos` 31

### Requirement: Se puede devolver fuera de horario
Devolver SHALL permitirse a cualquier hora: el horario de servicio de 07:00 a 22:00 solo limita reservar y desbloquear.

#### Scenario: CA3 · Se puede devolver pasadas las 22:00 (R10)
- **GIVEN** que u1 desbloqueó B-001 a las 21:30 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-01 a las 22:05
- **THEN** la respuesta es 200 y B-001 queda `DISPONIBLE` en ST-01
- **AND** el préstamo queda `FINALIZADO` con `minutos` 35

### Requirement: Identificación, préstamo y cuerpo de la devolución
Una petición sin cabecera `X-Usuario-Id` o con un usuario desconocido SHALL responder `ROL_NO_AUTORIZADO` con HTTP 422. Un préstamo que no existe SHALL responder `PRESTAMO_NO_ENCONTRADO` con HTTP 404. Un cuerpo que no lleve exactamente uno de `estacionId` o `zonaId`, de tipo texto, SHALL responder `PETICION_INVALIDA` con HTTP 422. Ninguna respuesta de error cambia el préstamo ni el vehículo.

#### Scenario: Préstamo inexistente
- **GIVEN** el estado semilla de E1
- **WHEN** u1 devuelve el préstamo PR-9999 indicando `{ "estacionId": "ST-05" }`
- **THEN** la respuesta es 404 con `code` `PRESTAMO_NO_ENCONTRADO`

#### Scenario: Usuario no identificado
- **GIVEN** que u1 tiene B-001 en curso
- **WHEN** se devuelve ese préstamo sin cabecera `X-Usuario-Id`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO` y el préstamo sigue `EN_CURSO`

#### Scenario: Cuerpo sin estación
- **GIVEN** que u1 tiene B-001 en curso
- **WHEN** u1 devuelve el préstamo con un cuerpo vacío
- **THEN** la respuesta es 422 con `code` `PETICION_INVALIDA` y B-001 sigue `EN_USO`

#### Scenario: Cuerpo con estación y zona a la vez
- **GIVEN** que u1 tiene B-001 en curso
- **WHEN** u1 devuelve el préstamo indicando a la vez `estacionId` ST-02 y `zonaId` Z-01
- **THEN** la respuesta es 422 con `code` `PETICION_INVALIDA` y B-001 sigue `EN_USO`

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
Si al devolver fallan varias reglas a la vez, SHALL responder con el error de la primera según este orden: petición válida, `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `DEVOLUCION_LIBRE_NO_PERMITIDA` (solo con zona), `ZONA_NO_ENCONTRADA` (solo con zona), `ZONA_PROHIBIDA` (solo con zona), `DEVOLUCION_LIBRE_BLOQUEADA` (solo con zona), `ESTACION_NO_OPERATIVA` (solo con estación), `ESTACION_LLENA` (solo con estación). La validación y la finalización MUST ocurrir en una sola transacción.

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

#### Scenario: US-11 CA3 · Zona prohibida con el cupo agotado (orden de validación)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 ya hizo 3 devoluciones libres aceptadas dentro de las últimas 168 horas y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-02
- **THEN** recibe el error `ZONA_PROHIBIDA`
- **AND** el préstamo de u2 sigue en curso y el patinete sigue `EN_USO`

### Requirement: Consumo de batería del patinete
Al devolver un patinete, su batería SHALL bajar `⌊minutos / 3⌋` puntos, con mínimo 0, donde `minutos` son los del préstamo. Una bici MUST NOT cambiar: su batería sigue siendo nula. La batería se actualiza en la misma transacción que la finalización, y un rechazo MUST NOT cambiarla.

#### Scenario: CA1 · Patinete usado 10 minutos (R11)
- **GIVEN** el estado semilla de E1 y que u1 desbloquea P-017 a las 09:40 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-06 a las 09:50
- **THEN** la batería de P-017 es 17 %

#### Scenario: CA2 · La batería no baja de 0 (R11)
- **GIVEN** el estado semilla de E1 y que u1 desbloquea P-017 a las 09:10 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-06 a las 10:13
- **THEN** la batería de P-017 es 0 %

#### Scenario: CA3 · Se descuenta la parte entera de minutos / 3 (R11)
- **GIVEN** el estado semilla de E1 y que u1 desbloquea P-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:21
- **THEN** la batería de P-001 es 97 %

#### Scenario: CA4 · Una bici no cambia (R11)
- **GIVEN** el estado semilla de E1 y que u1 desbloquea B-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:50
- **THEN** B-001 sigue sin batería (nula)

### Requirement: Préstamo excedido al devolver
Al devolver, el préstamo SHALL quedar con `excedido = true` si sus `minutos` superan 240 (4 horas); con 240 minutos o menos queda `excedido = false`.

#### Scenario: CA1 · Devolver un préstamo de más de 4 horas (R12)
- **GIVEN** el estado semilla de E1 y que u1 desbloqueó B-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:30
- **THEN** el préstamo queda `FINALIZADO` con `excedido` true

#### Scenario: CA3 · Un préstamo de 4 horas exactas no es excedido (R12)
- **GIVEN** el estado semilla de E1 y que u1 desbloqueó B-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:10
- **THEN** el préstamo queda `FINALIZADO` con `excedido` false

#### Scenario: CA4 · Un minuto más de 4 horas es excedido (R12)
- **GIVEN** el estado semilla de E1 y que u1 desbloqueó B-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid)
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:11
- **THEN** el préstamo queda `FINALIZADO` con `excedido` true

### Requirement: La devolución registra el importe
Al devolver en estación, la respuesta 200 y el préstamo guardado SHALL incluir `importeCent`, `recargoCent`, `totalCent` y `bonoAplicado`, calculados según la capacidad `tarifas`, en la misma transacción que la finalización. Un préstamo `EN_CURSO` MUST tener esos campos nulos, y un rechazo MUST NOT guardarlos.

#### Scenario: La respuesta incluye los importes (US-31)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:41
- **THEN** la respuesta es 200 con `importeCent` 50, `recargoCent` 0, `totalCent` 50 y `bonoAplicado` nulo

#### Scenario: Un rechazo no guarda importes (US-31)
- **GIVEN** que u1 tiene B-001 en curso
- **WHEN** u2 intenta devolver ese préstamo en ST-01
- **THEN** recibe `NO_ES_TITULAR` y el préstamo de u1 sigue `EN_CURSO` con `importeCent`, `recargoCent` y `bonoAplicado` nulos

### Requirement: Devolver un patinete en una zona libre
`POST /api/prestamos/:id/devolver` con `{ zonaId }` SHALL, para un patinete en un préstamo `EN_CURSO`, responder 200 con el préstamo `FINALIZADO`: `zonaDestinoId` igual a la zona, `estacionDestinoId` nulo, `fin` igual a la hora del reloj y `minutos` calculado. El vehículo SHALL pasar a `FUERA_DE_ESTACION` en esa zona, sin estación, y MUST NOT ocupar dock. La batería baja como en una devolución en estación.

#### Scenario: CA1 · Devolución libre en Z-01 (C2, C4, C5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene P-017 `EN_USO` desde las 09:40
- **WHEN** u1 devuelve el préstamo indicando la zona Z-01
- **THEN** la respuesta es 200 y P-017 queda `FUERA_DE_ESTACION` en Z-01
- **AND** la respuesta indica `importeCent` 200, `recargoCent` 100 y `totalCent` 300
- **AND** el préstamo queda `FINALIZADO` con `estacionDestinoId` nulo y `zonaDestinoId` Z-01
- **AND** la batería de P-017 es 17 %

### Requirement: Solo los patinetes se devuelven en zona libre
Devolver una bici indicando una zona SHALL responder `DEVOLUCION_LIBRE_NO_PERMITIDA` con HTTP 422, y el préstamo y el vehículo MUST NOT cambiar.

#### Scenario: CA2 · Bici en zona libre (C2)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 `EN_USO`
- **WHEN** u1 devuelve el préstamo indicando la zona Z-01
- **THEN** recibe el error `DEVOLUCION_LIBRE_NO_PERMITIDA`
- **AND** el préstamo sigue en curso y B-001 sigue `EN_USO`

### Requirement: Recargo de la devolución libre
La devolución libre SHALL sumar 100 céntimos a `recargoCent`, separado de `importeCent` y sumado al recargo por exceso si lo hay. Este recargo MUST NOT descontarse con el bono ni contar para el tope diario.

#### Scenario: CA3 · Devolución libre con BONO_PLUS (C5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u2 (`BONO_PLUS`) tiene un patinete `EN_USO` desde las 09:40
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta indica `importeCent` 100, `recargoCent` 100 y `totalCent` 200

#### Scenario: CA4 · El recargo no cuenta para el tope diario (C5)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u1 ya ha pagado 6,00 € hoy y tiene un patinete `EN_USO` desde las 09:40
- **WHEN** u1 devuelve el préstamo indicando la zona Z-01
- **THEN** la respuesta indica `importeCent` 0, `recargoCent` 100 y `totalCent` 100

#### Scenario: CA5 · Devolución libre de un préstamo excedido (C5; E3 R4)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 13:30 (Europe/Madrid), el estado semilla de E1 y que u1 tiene P-017 `EN_USO` desde las 09:10 y no tiene otros cargos hoy
- **WHEN** u1 devuelve el préstamo indicando la zona Z-01
- **THEN** la respuesta indica `importeCent` 600, `recargoCent` 600 y `totalCent` 1200

### Requirement: Estado del vehículo al devolver según las averías graves
Al devolver en estación, el vehículo SHALL quedar `AVERIADO` en esa estación si tiene alguna incidencia `GRAVE` sin resolver (`ABIERTA` o `EN_REPARACION`), y `DISPONIBLE` en caso contrario. Es la única excepción a «el vehículo pasa a `DISPONIBLE`» de la devolución. Un rechazo MUST NOT cambiar el vehículo.

#### Scenario: [US-43] CA1 · Avería grave en marcha: el vehículo queda averiado (R5)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` a las 09:15
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:22
- **THEN** B-006 queda `AVERIADO` en ST-05

#### Scenario: [US-43] CA4 · Una avería leve no averia el vehículo (R6)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `LUCES` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** B-006 queda `DISPONIBLE` en ST-05

#### Scenario: [US-43] CA5 · Una avería grave de otro usuario también averia el vehículo (R5)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y u2 reportó `FRENOS` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** B-006 queda `AVERIADO` en ST-05

#### Scenario: [US-43] CA6 · Una avería reportada tras devolver no cambia el viaje
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y lo devolvió en ST-05 a las 09:56
- **WHEN** u1 reporta `FRENOS` en B-006 con la descripción «Freno trasero sin respuesta»
- **THEN** el préstamo `FINALIZADO` sigue con `importeCent` 100
- **AND** B-006 pasa de `DISPONIBLE` a `AVERIADO`

#### Scenario: [US-43] CA7 · El vehículo averiado devuelto no se puede reservar ni desbloquear (R7)
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 devolvió B-006 en ST-05 tras reportar `FRENOS` en marcha
- **WHEN** u2 reserva B-006 y después lo desbloquea
- **THEN** recibe `VEHICULO_NO_DISPONIBLE` en ambos casos

#### Scenario: [US-43] CA8 · Una avería grave sobre otro vehículo no cambia el vehículo devuelto
- **GIVEN** el reloj y el estado semilla de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` en B-007 a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** B-006 queda `DISPONIBLE` en ST-05

#### Scenario: [US-43] CA9 · Resolver la última avería grave con el vehículo aún en uso
- **GIVEN** el reloj y el estado semilla de la regla anterior, que u1 tiene B-006 `EN_USO` y que su única incidencia `GRAVE` pasó a `RESUELTA` antes de devolver (se prepara en el «Dado»: el cambio de estado de la incidencia lo implementa el change B)
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** B-006 queda `DISPONIBLE` en ST-05, porque ya no hay avería grave sin resolver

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

### Requirement: Límite de devoluciones libres en 168 horas
Un usuario SHALL poder hacer como máximo 3 devoluciones libres aceptadas en las últimas 168 horas hasta el reloj. Una devolución libre cuando ya tiene 3 en esa ventana MUST responder `DEVOLUCION_LIBRE_BLOQUEADA` con HTTP 409, y el préstamo y el vehículo MUST NOT cambiar. Una devolución anterior cuenta solo si su instante de finalización es estrictamente posterior a `ahora − 168 horas`. Solo cuentan las devoluciones libres aceptadas; las rechazadas no.

#### Scenario: US-11 CA1 · Cuarta devolución libre en las últimas 168 horas (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 26-nov 09:00) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** recibe el error `DEVOLUCION_LIBRE_BLOQUEADA`
- **AND** el préstamo de u2 sigue en curso y el patinete sigue `EN_USO`

#### Scenario: US-11 CA2 · Tercera devolución libre en las últimas 168 horas (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 2 devoluciones libres aceptadas (30-nov 10:00 y 28-nov 18:00) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03

#### Scenario: US-11 CA4 · Una devolución libre anterior fuera de las 168 h no cuenta (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 23-nov 09:00) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03

#### Scenario: US-11 CA5 · Una devolución libre anterior en el instante límite de 168 h no cuenta (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 24-nov 09:50) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03

#### Scenario: US-11 CA6 · Una devolución libre anterior un minuto dentro de las 168 h sí cuenta (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 3 devoluciones libres aceptadas (30-nov 10:00, 28-nov 18:00 y 24-nov 09:51) y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** recibe el error `DEVOLUCION_LIBRE_BLOQUEADA`
- **AND** el préstamo sigue en curso y el patinete sigue `EN_USO`

#### Scenario: US-11 CA7 · Las devoluciones rechazadas no cuentan para el límite (C6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1, que u2 hizo 2 devoluciones libres aceptadas dentro de las últimas 168 horas, que u2 intentó devolver en la zona Z-02 y fue rechazada con `ZONA_PROHIBIDA`, y que u2 tiene un patinete `EN_USO`
- **WHEN** u2 devuelve el préstamo indicando la zona Z-03
- **THEN** la respuesta es 200 y el patinete queda `FUERA_DE_ESTACION` en Z-03
