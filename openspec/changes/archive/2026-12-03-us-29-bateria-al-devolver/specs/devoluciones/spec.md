# Spec Delta

## ADDED Requirements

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
