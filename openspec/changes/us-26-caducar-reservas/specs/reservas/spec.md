# Spec Delta

## ADDED Requirements

### Requirement: Una reserva caducada no cuenta como en curso
Una reserva `CADUCADA`, o `ACTIVA` con `expiraEn <= ahora`, SHALL NOT contar como reserva o préstamo en curso del usuario: el usuario puede reservar otro vehículo.

#### Scenario: CA4 · Reservar tras caducar una reserva (R4, R6)
- **GIVEN** que el reloj está fijado en el martes 1-dic-2026 a las 09:22 (Europe/Madrid), el estado semilla de E1 y que la reserva de u1 sobre P-002 ya está `CADUCADA`
- **WHEN** u1 reserva B-001
- **THEN** la respuesta es 201 y B-001 queda `RESERVADO`
