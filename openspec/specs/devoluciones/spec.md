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
Una petición sin cabecera `X-Usuario-Id` o con un usuario desconocido SHALL responder `ROL_NO_AUTORIZADO` con HTTP 422. Un préstamo que no existe SHALL responder `PRESTAMO_NO_ENCONTRADO` con HTTP 404. Un cuerpo sin `estacionId` de tipo texto SHALL responder `PETICION_INVALIDA` con HTTP 422. Ninguna respuesta de error cambia el préstamo ni el vehículo.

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
