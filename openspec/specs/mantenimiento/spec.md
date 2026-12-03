# mantenimiento Specification

## Purpose

TBD - created by archiving change us-26-caducar-reservas. Update Purpose after archive.

## Requirements

### Requirement: Proceso de mantenimiento
`POST /api/mantenimiento/ejecutar` SHALL poder ejecutarlo solo un usuario `GESTOR`, sin restricción horaria, y responder 200 con `{ reservasCaducadas, prestamosExcedidos }`, con el número de reservas caducadas y de préstamos marcados excedidos en esa ejecución. Toda reserva `ACTIVA` con `expiraEn <= ahora` SHALL pasar a `CADUCADA` y su vehículo, si sigue `RESERVADO`, SHALL volver a `DISPONIBLE`.

#### Scenario: CA1 · Reserva que caduca (R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:21 (Europe/Madrid), el estado semilla de E1 y que u1 reservó P-002 a las 09:10
- **WHEN** u5 ejecuta `POST /api/mantenimiento/ejecutar`
- **THEN** la respuesta es 200 con `reservasCaducadas` 1 y `prestamosExcedidos` 0
- **AND** P-002 vuelve a estar `DISPONIBLE` y la reserva queda `CADUCADA`

#### Scenario: Una reserva vigente no caduca
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:15 y que u1 reservó P-002 a las 09:10
- **WHEN** u5 ejecuta el proceso de mantenimiento
- **THEN** la respuesta es 200 con `reservasCaducadas` 0, P-002 sigue `RESERVADO` y la reserva sigue `ACTIVA`

#### Scenario: Solo el gestor ejecuta el mantenimiento
- **GIVEN** el estado semilla de E1
- **WHEN** u1 (USUARIO) ejecuta `POST /api/mantenimiento/ejecutar`, o se ejecuta sin cabecera `X-Usuario-Id`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO` y no cambia ninguna reserva ni vehículo

### Requirement: El mantenimiento marca los préstamos excedidos
El proceso de mantenimiento SHALL marcar `excedido = true` todo préstamo `EN_CURSO` cuya duración hasta `ahora`, en minutos redondeados hacia arriba, supere 240, aunque siga en curso. Un préstamo de 240 minutos o menos MUST NOT marcarse.

#### Scenario: CA2 · El mantenimiento marca el préstamo aunque siga en curso (R12)
- **GIVEN** el estado semilla de E1, que u1 desbloqueó B-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid) y que el reloj está fijado a las 13:30
- **WHEN** u5 ejecuta el proceso de mantenimiento
- **THEN** el préstamo de u1 sigue `EN_CURSO` con `excedido` true
- **AND** la respuesta cuenta 1 en `prestamosExcedidos`

#### Scenario: CA5 · El mantenimiento no marca un préstamo de menos de 4 horas (R12)
- **GIVEN** el estado semilla de E1, que u1 desbloqueó B-001 a las 09:10 del martes 1-dic-2026 (Europe/Madrid) y que el reloj está fijado a las 13:00
- **WHEN** u5 ejecuta el proceso de mantenimiento
- **THEN** el préstamo de u1 sigue `EN_CURSO` con `excedido` false
- **AND** la respuesta cuenta 0 en `prestamosExcedidos`
