# Spec Delta

## ADDED Requirements

### Requirement: Consultar el préstamo en curso
`GET /api/prestamos/en-curso` SHALL responder 200 con `{ "prestamo": <préstamo> }`, con el mismo formato que devuelve desbloquear, cuando el usuario identificado por `X-Usuario-Id` tiene un préstamo `EN_CURSO`. Si no tiene ninguno SHALL responder 200 con `{ "prestamo": null }`. La consulta MUST NOT modificar ningún dato.

#### Scenario: CA7 · Usuario con un préstamo en curso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloquea B-001
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 y `prestamo` es el préstamo de B-001 con el mismo `id` y el mismo `codigo` (`^BC-[A-Z0-9]{4}$`) que devolvió desbloquear
- **AND** `estado` es `EN_CURSO`, `estacionOrigenId` es ST-01, `inicio` es 09:10, `fin` es nulo y `excedido` es false

#### Scenario: CA8 · Usuario sin préstamo
- **GIVEN** el estado semilla de E1 y que u1 no tiene ningún préstamo
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA9 · Un préstamo finalizado ya no está en curso
- **GIVEN** que u1 desbloqueó B-001 en ST-01 a las 09:10 y lo devolvió en ST-05 a las 09:50
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA10 · Cada usuario ve solo su préstamo
- **GIVEN** que u1 tiene B-001 en curso y u2 no tiene ningún préstamo
- **WHEN** u2 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA11 · Una reserva no es un préstamo en curso
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:10 y que u1 reserva P-002
- **WHEN** u1 consulta `GET /api/prestamos/en-curso`
- **THEN** la respuesta es 200 con `{ "prestamo": null }`

#### Scenario: CA12 · Usuario no identificado
- **GIVEN** el estado semilla de E1
- **WHEN** se consulta `GET /api/prestamos/en-curso` sin cabecera `X-Usuario-Id` o con `X-Usuario-Id: u9`
- **THEN** la respuesta es 422 con `code` `ROL_NO_AUTORIZADO` y `message`
