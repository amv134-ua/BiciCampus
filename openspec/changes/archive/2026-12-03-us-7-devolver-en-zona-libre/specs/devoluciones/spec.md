# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Orden de validación al devolver
Si al devolver fallan varias reglas a la vez, SHALL responder con el error de la primera según este orden: petición válida, `NO_ES_TITULAR`, `PRESTAMO_NO_EN_CURSO`, `DEVOLUCION_LIBRE_NO_PERMITIDA` (solo con zona), `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA`. La validación y la finalización MUST ocurrir en una sola transacción.

#### Scenario: CA5 · El titular se valida antes que la estación (R7 antes que R8)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:50 (Europe/Madrid), el estado semilla de E1 y que u1 tiene B-001 en curso desde las 09:10
- **WHEN** u2 devuelve el préstamo de u1 en ST-09
- **THEN** recibe el error `NO_ES_TITULAR`
