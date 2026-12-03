# Spec Delta

## ADDED Requirements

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
