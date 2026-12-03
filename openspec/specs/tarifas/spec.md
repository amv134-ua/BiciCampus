# tarifas Specification

## Purpose

Define cuánto cuesta cada préstamo: tarifa estándar de bici y patinete, ventajas del bono vigente al inicio, tope diario y recargo por exceso, siempre en céntimos.

## Requirements

### Requirement: Tarifa estándar de bici y patinete
El importe de un préstamo SHALL calcularse al devolver a partir de `minutos`. Una `BICI` SHALL tener 30 minutos gratis y 50 céntimos por cada bloque de 15 minutos o fracción posterior. Un `PATINETE` SHALL costar 50 céntimos de desbloqueo más 15 céntimos por minuto.

#### Scenario: CA1 · Bici gratis (US-31, R1)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1, y que u1 no tiene bono ni otros cargos hoy y desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:40
- **THEN** el préstamo queda con `minutos` 30, `importeCent` 0, `recargoCent` 0, `totalCent` 0 y `bonoAplicado` nulo

#### Scenario: CA2 · Primer bloque (US-31, R1)
- **GIVEN** el mismo contexto y que u1 desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:41
- **THEN** el préstamo queda con `minutos` 31, `importeCent` 50, `recargoCent` 0 y `totalCent` 50

#### Scenario: CA3 · Bloques (US-31, R1)
- **GIVEN** el mismo contexto y que u1 desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:56
- **THEN** el préstamo queda con `minutos` 46 e `importeCent` 100

#### Scenario: CA4 · Los segundos cuentan como un minuto más (US-31, R1)
- **GIVEN** el mismo contexto y que u1 desbloquea B-001 a las 09:10:00
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:40:01
- **THEN** el préstamo queda con `minutos` 31 e `importeCent` 50

#### Scenario: CA5 · Patinete (US-31, R1)
- **GIVEN** el mismo contexto y que u1 desbloquea P-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:20
- **THEN** el préstamo queda con `minutos` 10 e `importeCent` 200

#### Scenario: CA6 · Un bloque completo de 15 minutos extra (US-31, R1)
- **GIVEN** el mismo contexto y que u1 desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:55
- **THEN** el préstamo queda con `minutos` 45 e `importeCent` 50

### Requirement: Ventajas del bono
Con un bono vigente en el instante de inicio del préstamo, una `BICI` SHALL tener 60 minutos gratis en lugar de 30, con cualquier bono. Con `PLUS`, el importe de un `PATINETE` SHALL reducirse un 50 %, redondeado al céntimo con `.5` hacia arriba. `BASICO` MUST NOT cambiar el patinete. El préstamo SHALL guardar el bono aplicado en `bonoAplicado` (`BASICO`, `PLUS` o nulo).

#### Scenario: CA1 · Bono Plus en bici (US-32, R1, R2)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 (u2 con `PLUS` del 15-nov al 14-dic) y sin otros cargos hoy; u2 desbloquea B-002 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 10:40
- **THEN** el préstamo queda con `minutos` 90, `importeCent` 100 y `bonoAplicado` `PLUS`

#### Scenario: CA2 · Bono Plus en patinete (US-32, R1, R2)
- **GIVEN** el mismo contexto y que u2 desbloquea P-001 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 09:20
- **THEN** el préstamo queda con `minutos` 10, `importeCent` 100 y `bonoAplicado` `PLUS`

#### Scenario: CA3 · Bono caducado (US-32, R2)
- **GIVEN** que u3 tiene un `BASICO` del 1 al 30-nov-2026 (caducado el 1-dic) y que u3 desbloquea B-001 a las 09:10
- **WHEN** u3 devuelve el préstamo en ST-01 a las 10:10
- **THEN** el préstamo queda con `minutos` 60, `importeCent` 100 y `bonoAplicado` nulo

#### Scenario: CA4 · Bono básico en bici (US-32, R1, R2)
- **GIVEN** que u1 tiene un `BASICO` vigente que empezó el 1-dic-2026 y que u1 desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 10:20
- **THEN** el préstamo queda con `minutos` 70, `importeCent` 50 y `bonoAplicado` `BASICO`

#### Scenario: CA5 · El bono básico no cambia el patinete (US-32, R1, R2)
- **GIVEN** que u1 tiene un `BASICO` vigente que empezó el 1-dic-2026 y que u1 desbloquea P-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:20
- **THEN** el préstamo queda con `minutos` 10 e `importeCent` 200

#### Scenario: CA6 · El 50 % redondea .5 hacia arriba (US-32, R1, R2)
- **GIVEN** que u2 desbloquea P-001 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 09:21
- **THEN** el préstamo queda con `minutos` 11 e `importeCent` 108

### Requirement: Bono vigente al inicio del préstamo
Se SHALL aplicar el bono vigente en el instante de **inicio** del préstamo, no el de la devolución. Un bono está vigente desde `desde` hasta `hasta`, ambos días incluidos, en el día natural de `Europe/Madrid` del inicio.

#### Scenario: CA1 · El bono del inicio cubre un viaje que acaba tras su caducidad (US-33, R2)
- **GIVEN** que u3 tiene un `BASICO` del 1 al 30-nov-2026 y desbloquea B-001 el lunes 30-nov-2026 a las 21:30 (Europe/Madrid)
- **WHEN** u3 devuelve el préstamo en ST-01 el martes 1-dic-2026 a las 00:30
- **THEN** el préstamo queda con `minutos` 180, `importeCent` 400 y `bonoAplicado` `BASICO`

#### Scenario: CA2 · Un bono que empieza después del inicio no se aplica (US-33, R2)
- **GIVEN** que u1 tiene un `PLUS` desde el 2-dic-2026 y desbloquea B-001 el martes 1-dic-2026 a las 21:30
- **WHEN** u1 devuelve el préstamo en ST-01 el miércoles 2-dic-2026 a las 00:30
- **THEN** el préstamo queda con `minutos` 180, `importeCent` 500 y `bonoAplicado` nulo

#### Scenario: CA3 · El día `desde` está incluido (US-33, R2)
- **GIVEN** el reloj fijado en el domingo 15-nov-2026 a las 09:10 y u2 con `PLUS` del 15-nov al 14-dic-2026, que desbloquea B-002 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 10:40
- **THEN** el préstamo queda con `minutos` 90, `importeCent` 100 y `bonoAplicado` `PLUS`

#### Scenario: CA4 · El día `hasta` está incluido (US-33, R2)
- **GIVEN** el reloj fijado en el lunes 14-dic-2026 a las 09:10 y u2 con `PLUS` del 15-nov al 14-dic-2026, que desbloquea B-002 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 10:40
- **THEN** el préstamo queda con `minutos` 90, `importeCent` 100 y `bonoAplicado` `PLUS`

#### Scenario: CA5 · El día siguiente a `hasta` ya no hay bono (US-33, R2)
- **GIVEN** el reloj fijado en el martes 15-dic-2026 a las 09:10 y u2 con `PLUS` del 15-nov al 14-dic-2026, que desbloquea B-002 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 10:40
- **THEN** el préstamo queda con `minutos` 90, `importeCent` 200 y `bonoAplicado` nulo

### Requirement: Tope diario de tarifas
Un usuario SHALL NOT pagar más de 600 céntimos por día natural en tarifas. El importe del viaje SHALL limitarse a lo que falte hasta el tope, después de aplicar el bono y sin descontar recargos. El día es el de la **devolución** en `Europe/Madrid`, y solo cuenta la suma de `importeCent` de los préstamos del usuario devueltos ese día.

#### Scenario: CA1 · Tope (US-34, R3)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10, que u1 ya pagó 500 céntimos hoy en tarifas y desbloquea P-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:20
- **THEN** el préstamo queda con `importeCent` 100

#### Scenario: CA2 · Tope ya alcanzado (US-34, R3)
- **GIVEN** que u1 ya pagó 600 céntimos hoy en tarifas y desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:50
- **THEN** el préstamo queda con `importeCent` 0 y `totalCent` 0

#### Scenario: CA3 · El viaje llega justo al tope (US-34, R3)
- **GIVEN** que u1 ya pagó 400 céntimos hoy en tarifas y desbloquea P-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:20
- **THEN** el préstamo queda con `importeCent` 200

#### Scenario: CA4 · El día es el de la devolución (US-34, R3)
- **GIVEN** que u1 ya pagó 600 céntimos el lunes 30-nov-2026 y nada el 1-dic, y desbloquea B-001 el lunes 30-nov a las 21:55
- **WHEN** u1 devuelve el préstamo en ST-01 el martes 1-dic-2026 a las 00:05
- **THEN** el préstamo queda con `minutos` 130 e `importeCent` 350

#### Scenario: CA5 · El tope se aplica después del bono (US-34, R3)
- **GIVEN** que u2 ya pagó 550 céntimos hoy en tarifas y desbloquea P-001 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-01 a las 09:20
- **THEN** el préstamo queda con `importeCent` 50 y `bonoAplicado` `PLUS`

### Requirement: Recargo por exceso de uso
Un préstamo `excedido` (más de 240 minutos) SHALL llevar un recargo de 500 céntimos en `recargoCent`; si no, 0. El recargo MUST aplicarse después del tope, MUST NOT contar para el tope y MUST NOT rebajarse con el bono. `totalCent` SHALL ser `importeCent` + `recargoCent`.

#### Scenario: CA1 · Recargo (US-35, R4)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10, que u1 no tiene bono ni otros cargos hoy y desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:30
- **THEN** el préstamo queda `excedido` con `importeCent` 600, `recargoCent` 500 y `totalCent` 1100

#### Scenario: CA2 · Sin exceso no hay recargo (US-35, R4)
- **GIVEN** que u1 no tiene otros cargos hoy y desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:10
- **THEN** el préstamo queda con `recargoCent` 0, `importeCent` 600 y `totalCent` 600

#### Scenario: CA3 · El recargo no cuenta para el tope (US-35, R4)
- **GIVEN** que hoy u1 ya devolvió un préstamo excedido con `importeCent` 100 y `recargoCent` 500, y desbloquea P-001 a las 14:00
- **WHEN** u1 devuelve el préstamo en ST-01 a las 14:10
- **THEN** el préstamo queda con `importeCent` 200 y `recargoCent` 0

#### Scenario: CA4 · El descuento del bono no rebaja el recargo (US-35, R4)
- **GIVEN** que u2 no tiene otros cargos hoy y desbloquea P-001 a las 09:10
- **WHEN** u2 devuelve el préstamo en ST-05 a las 13:30
- **THEN** el préstamo queda con `importeCent` 600, `recargoCent` 500, `totalCent` 1100 y `bonoAplicado` `PLUS`

### Requirement: Viaje sin cobro tras una avería grave del titular
Si el titular reportó una incidencia `GRAVE` sobre el vehículo de su préstamo mientras este estaba `EN_CURSO` (incidencia creada en o después de `inicio`), al devolver el préstamo SHALL registrarse con `importeCent` 0 y `recargoCent` 0 (`totalCent` 0). El campo `excedido` MUST seguir la regla de E2 sin excepciones, y un viaje excedido sigue contando para el bloqueo. Una incidencia `LEVE`, una `GRAVE` de otro usuario, una `GRAVE` sobre otro vehículo o una reportada después de devolver MUST NOT eximir del cobro. El bono vigente se registra en `bonoAplicado` como siempre.

#### Scenario: [US-43] CA1 · En marcha (R5, R7)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1, que u1 no tiene bono ni otros cargos hoy y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` a las 09:15
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:22
- **THEN** el viaje queda con `minutos` 12, `importeCent` 0 y `recargoCent` 0

#### Scenario: [US-43] CA2 · Un viaje que costaría dinero sale gratis (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46, `importeCent` 0, `recargoCent` 0 y `totalCent` 0

#### Scenario: [US-43] CA3 · Un viaje excedido sin cobro ni recargo conserva la marca de exceso (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `PINCHAZO` a las 11:00
- **WHEN** u1 devuelve el préstamo en ST-05 a las 13:30
- **THEN** el viaje queda con `minutos` 260, `importeCent` 0, `recargoCent` 0 y `totalCent` 0
- **AND** el viaje queda con `excedido` verdadero

#### Scenario: [US-43] CA4 · Una avería leve no exime del cobro (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `LUCES` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46 e `importeCent` 100

#### Scenario: [US-43] CA5 · Una avería grave de otro usuario no exime del cobro (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y u2 reportó `FRENOS` a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46 e `importeCent` 100

#### Scenario: [US-43] CA8 · Una avería grave del titular sobre otro vehículo no exime del cobro (R7)
- **GIVEN** el reloj, el estado semilla y el usuario de la regla anterior y que u1 desbloqueó B-006 a las 09:10 y reportó `FRENOS` en B-007 a las 09:20
- **WHEN** u1 devuelve el préstamo en ST-05 a las 09:56
- **THEN** el viaje queda con `minutos` 46 e `importeCent` 100
