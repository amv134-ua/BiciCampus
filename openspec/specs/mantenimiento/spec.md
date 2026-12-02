# mantenimiento Specification

## Purpose

TBD - created by archiving change us-26-caducar-reservas. Update Purpose after archive.

## Requirements

### Requirement: Proceso de mantenimiento
`POST /api/mantenimiento/ejecutar` SHALL poder ejecutarlo solo un usuario `GESTOR`, sin restricción horaria, y responder 200 con `{ reservasCaducadas, prestamosExcedidos }`. Toda reserva `ACTIVA` con `expiraEn <= ahora` SHALL pasar a `CADUCADA` y su vehículo, si sigue `RESERVADO`, SHALL volver a `DISPONIBLE`. `prestamosExcedidos` vale 0 mientras no exista el marcado de excedidos.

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
