# Spec Delta

## ADDED Requirements

### Requirement: Fin del bloqueo y excesos sembrados de u3
La semilla SHALL incluir dos préstamos `FINALIZADO` excedidos de u3, con `fin` el 2-nov-2026 y el 20-nov-2026 a las 10:00 (Europe/Madrid), con sus importes. El bloqueo SHALL empezar en el instante del segundo exceso y terminar 7 días después, sin incluir ese instante, según el requisito «Cálculo del bloqueo»; con 30 días exactos entre excesos bloquea, y con más de 30 no.

#### Scenario: CA1 · Bloqueo con su fecha de fin (US-36, R5)
- **GIVEN** el reloj fijado en el miércoles 25-nov-2026 a las 09:10 (Europe/Madrid) y el estado semilla de E1 con los dos excesos de u3
- **WHEN** u3 desbloquea B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`

#### Scenario: CA2 · Un minuto antes de acabar el bloqueo (US-36, R5)
- **GIVEN** el reloj fijado en el viernes 27-nov-2026 a las 09:59 y los dos excesos de u3
- **WHEN** u3 desbloquea B-001
- **THEN** recibe el error `USUARIO_BLOQUEADO`

#### Scenario: CA3 · A los 7 días ya no está bloqueada (US-36, R5)
- **GIVEN** el reloj fijado en el viernes 27-nov-2026 a las 10:00 y los dos excesos de u3
- **WHEN** u3 desbloquea B-001
- **THEN** la respuesta es 201 y B-001 queda `EN_USO`

#### Scenario: CA4 · Un solo exceso no bloquea (US-36, R5)
- **GIVEN** el reloj fijado en el miércoles 25-nov-2026 a las 09:10 y que u1 tiene un único préstamo excedido el 20-nov a las 10:00
- **WHEN** u1 desbloquea B-003
- **THEN** la respuesta es 201 y B-003 queda `EN_USO`

#### Scenario: CA5 · Dos excesos a 30 días exactos bloquean (US-36, R5)
- **GIVEN** el reloj fijado en el domingo 1-nov-2026 a las 09:10 y que u1 tiene dos préstamos excedidos el 1-oct y el 31-oct a las 10:00
- **WHEN** u1 desbloquea B-003
- **THEN** recibe el error `USUARIO_BLOQUEADO`

#### Scenario: CA6 · Dos excesos a más de 30 días no bloquean (US-36, R5)
- **GIVEN** el reloj fijado en el lunes 2-nov-2026 a las 09:10 y que u1 tiene dos préstamos excedidos el 1-oct y el 1-nov a las 10:00
- **WHEN** u1 desbloquea B-003
- **THEN** la respuesta es 201 y B-003 queda `EN_USO`
