## ADDED Requirements

### Requirement: Estado CANCELADA de la reserva
Una reserva SHALL poder estar `ACTIVA`, `CONSUMIDA`, `CADUCADA` o `CANCELADA`. `CANCELADA` es el estado de una reserva `ACTIVA` anulada porque el vehículo reservado tuvo una avería grave. Una reserva `CANCELADA` MUST NOT contar como reserva vigente (R4) ni se puede desbloquear, y MUST NOT cambiar a otro estado por el mantenimiento.

#### Scenario: [US-42] CA3 · La reserva cancelada ya no ocupa al usuario
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que la reserva `ACTIVA` de u2 sobre B-020 fue anulada por una avería grave y está `CANCELADA`
- **WHEN** u2 reserva B-021
- **THEN** la respuesta es 201 (no recibe `PRESTAMO_ACTIVO`)
- **AND** al ejecutar el mantenimiento la reserva sobre B-020 sigue `CANCELADA`
