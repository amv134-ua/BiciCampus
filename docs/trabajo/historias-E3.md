# Historias de la épica E3 · Tarifas, bonos y penalizaciones

Épica: E3 (`docs/epicas/E3.md`). Las historias existentes (US-1 a US-5 de E1, US-6 a US-11 de CR1, el borrador US-12 a US-21 de CR2 y US-22 a US-30 de E2) no se renumeran. Las de E3 continúan en **US-31** y llegan hasta **US-39** (decisión de numeración de `.claude/memory/decisiones.md`).
Contexto respetado: `docs/trabajo/historias-E2.md` (decisión 13: los importes de la devolución en estación se cubren aquí con `importeCent`, `recargoCent` y `totalCent`), `docs/trabajo/historias-CR1.md` (US-7 ya cubre importe y recargo de 1,00 € en la devolución libre; decisión 4: `recargoCent` separado de `importeCent`), `.claude/memory/decisiones.md` (códigos HTTP: 409 para conflictos, 422 para violaciones de la petición; usuario por `X-Usuario-Id`; cálculo del bloqueo fijado en la Puerta 2 de US-24; "Interfaz": cada historia que muestra o pide datos lleva su pantalla; **Puerta 1 de E3**, que resuelve las dudas del análisis) y `openspec/specs/**` (sin contradicciones).

**Agrupación en changes (Puerta 1 · E3, decisión 10):**
- **Change A · Tarifas:** US-31, US-32, US-33, US-34, US-35.
- **Change B · Bonos y «Mi cuenta»:** US-36, US-37, US-38, US-39 (con su pantalla: el botón «Contratar bono» vive en «Mi cuenta»).

> **Convenciones.** Los importes se calculan en céntimos a partir de `minutos` (E2, redondeo hacia arriba). Salvo que se diga lo contrario, los escenarios devuelven el préstamo en la estación de origen (`B-001`, `P-001` están en `ST-01`) con el reloj de la épica (martes 1-dic-2026) y sin otros cargos ese día. "Día natural" y las fechas de bono se entienden en `Europe/Madrid` (E0). Los estados HTTP no se escriben en los criterios (skill `gherkin`, regla 5): los errores se nombran por su `code`.
> Los datos que la épica no fija (hora de los excesos, cargos previos del día, estaciones de devolución) son parámetros de test preparados en el `Dado` (decisión 8 de E1 y 12 de E2; Puerta 1 de E3, decisiones 7 a 11).
> «Mi cuenta» es `GET /api/usuarios/:id/cuenta` (Puerta 1 de E3, decisión 1); el detalle de los campos lo fija la spec en la Puerta 2.

---

### [US-31] Calcular el importe de un préstamo al devolver
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R1

Como USUARIO quiero conocer el importe de mi viaje al devolver el vehículo con la tarifa estándar para saber cuánto cuesta cada trayecto.

Pantalla: la confirmación de devolución en `apps/web` muestra el importe, el recargo y el total en euros con coma decimal.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Calcular el importe de un préstamo al devolver   # US-31 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1
    Y que u1 no tiene bono ni otros cargos hoy

  Escenario: CA1 · Bici gratis (R1)   # Origen: ejemplo "Bici gratis"
    Dado que u1 desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:40
    Entonces el préstamo queda con minutos 30, importeCent 0, recargoCent 0, totalCent 0 y bonoAplicado nulo
    Y el importe es 0 €

  Escenario: CA2 · Primer bloque (R1)   # Origen: ejemplo "Primer bloque"
    Dado que u1 desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:41
    Entonces el préstamo queda con minutos 31, importeCent 50, recargoCent 0 y totalCent 50
    Y el importe es 0,50 €

  Escenario: CA3 · Bloques (R1)   # Origen: ejemplo "Bloques"
    Dado que u1 desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:56
    Entonces el préstamo queda con minutos 46 e importeCent 100
    Y el importe es 1,00 €
    # 46 − 30 = 16 min extra = 2 bloques de 15 min o fracción; 2 × 0,50 € = 1,00 €

  Escenario: CA4 · Segundos (R1)   # Origen: ejemplo "Segundos"
    Dado que u1 desbloquea B-001 a las 09:10:00
    Cuando u1 devuelve el préstamo en ST-01 a las 09:40:01
    Entonces el préstamo queda con minutos 31 e importeCent 50
    Y el importe es 0,50 €

  Escenario: CA5 · Patinete (R1)   # Origen: ejemplo "Patinete"
    Dado que u1 desbloquea P-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:20
    Entonces el préstamo queda con minutos 10 e importeCent 200
    Y el importe es 2,00 €
    # 0,50 + 10 × 0,15 = 2,00 €

  Escenario: CA6 · Un bloque completo de 15 minutos extra (R1)
    Dado que u1 desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:55
    Entonces el préstamo queda con minutos 45 e importeCent 50
    # 45 − 30 = 15 min extra = 1 bloque; 1 × 0,50 € = 0,50 €
```

### [US-32] Aplicar el bono a la tarifa del préstamo
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R1, R2 (ventajas de cada bono)

Como USUARIO con bono quiero que mi bono rebaje la tarifa de bici o patinete para pagar menos por uso frecuente.

Pantalla: el importe mostrado en la devolución indica el bono aplicado.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Aplicar el bono a la tarifa del préstamo   # US-32 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1
    Y que no hay otros cargos hoy

  Escenario: CA1 · Bono Plus en bici (R1, R2)   # Origen: ejemplo "Bono Plus bici"
    Dado que u2 desbloquea B-002 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 10:40
    Entonces el préstamo queda con minutos 90, importeCent 100 y bonoAplicado PLUS
    Y el importe es 1,00 €
    # 60 min gratis; 90 − 60 = 30 min extra = 2 bloques; 2 × 0,50 € = 1,00 €

  Escenario: CA2 · Bono Plus en patinete (R1, R2)   # Origen: ejemplo "Bono Plus patinete"
    Dado que u2 desbloquea P-001 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 09:20
    Entonces el préstamo queda con minutos 10, importeCent 100 y bonoAplicado PLUS
    Y el importe es 1,00 €
    # tarifa 2,00 € × 50 % = 1,00 €

  Escenario: CA3 · Bono caducado (R2)   # Origen: ejemplo "Bono caducado"
    Dado que u3 tiene un BONO_BASICO del 1 al 30-nov-2026, caducado el 1-dic
    Y que u3 desbloquea B-001 a las 09:10
    Cuando u3 devuelve el préstamo en ST-01 a las 10:10
    Entonces el préstamo queda con minutos 60, importeCent 100 y bonoAplicado nulo
    Y el importe es 1,00 €
    # sin bono: 60 − 30 = 30 min extra = 2 bloques; 2 × 0,50 € = 1,00 €

  Escenario: CA4 · Bono básico en bici (R1, R2)
    Dado que u1 tiene un BONO_BASICO vigente que empezó el 1-dic-2026
    Y que u1 desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 10:20
    Entonces el préstamo queda con minutos 70, importeCent 50 y bonoAplicado BASICO
    # 60 min gratis; 70 − 60 = 10 min extra = 1 bloque; 0,50 € (sin bono habría sido 40 min extra = 3 bloques = 1,50 €)

  Escenario: CA5 · El bono básico no cambia el patinete (R1, R2)
    Dado que u1 tiene un BONO_BASICO vigente que empezó el 1-dic-2026
    Y que u1 desbloquea P-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:20
    Entonces el préstamo queda con minutos 10 e importeCent 200
    # tarifa estándar: 0,50 + 10 × 0,15 = 2,00 €; la épica: "El patinete no cambia"

  Escenario: CA6 · El descuento del 50 % redondea .5 hacia arriba (R1, R2)
    Dado que u2 desbloquea P-001 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 09:21
    Entonces el préstamo queda con minutos 11 e importeCent 108
    # 0,50 + 11 × 0,15 = 2,15 € = 215 cent; 215 × 50 % = 107,5 → 108 (.5 hacia arriba)
```

### [US-33] Aplicar el bono vigente al inicio del préstamo
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R2

Como USUARIO quiero que se use el bono que tenía al empezar el viaje para que un viaje que cruza la caducidad (o la contratación) de mi bono se cobre de forma previsible.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Aplicar el bono vigente al inicio del préstamo   # US-33 · Épica E3

  Antecedentes:
    Dado el estado semilla de E1
    Y que no hay otros cargos el día de la devolución

  Escenario: CA1 · El bono vigente al inicio cubre un viaje que acaba tras su caducidad (R2)
    Dado que u3 tiene un BONO_BASICO del 1 al 30-nov-2026
    Y que u3 desbloquea B-001 el lunes 30-nov-2026 a las 21:30
    Cuando u3 devuelve el préstamo en ST-01 el martes 1-dic-2026 a las 00:30
    Entonces el préstamo queda con minutos 180, importeCent 400 y bonoAplicado BASICO
    # 60 min gratis; 180 − 60 = 120 min extra = 8 bloques; 8 × 0,50 € = 4,00 € (sin bono: 150 min extra = 10 bloques = 5,00 €)

  Escenario: CA2 · Un bono que empieza después del inicio no se aplica (R2)
    Dado que u1 tiene un BONO_PLUS contratado desde el 2-dic-2026
    Y que u1 desbloquea B-001 el martes 1-dic-2026 a las 21:30
    Cuando u1 devuelve el préstamo en ST-01 el miércoles 2-dic-2026 a las 00:30
    Entonces el préstamo queda con minutos 180, importeCent 500 y bonoAplicado nulo
    # sin bono: 30 min gratis; 180 − 30 = 150 min extra = 10 bloques; 10 × 0,50 € = 5,00 € (con el bono de la devolución serían 4,00 €)

  Escenario: CA3 · El día `desde` está incluido (R2)
    Dado que el reloj está fijado en el domingo 15-nov-2026 a las 09:10
    Y que u2 tiene un BONO_PLUS del 15-nov al 14-dic-2026
    Y que u2 desbloquea B-002 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 10:40
    Entonces el préstamo queda con minutos 90, importeCent 100 y bonoAplicado PLUS
    # 60 min gratis; 30 min extra = 2 bloques = 1,00 €

  Escenario: CA4 · El día `hasta` está incluido (R2)
    Dado que el reloj está fijado en el lunes 14-dic-2026 a las 09:10
    Y que u2 tiene un BONO_PLUS del 15-nov al 14-dic-2026
    Y que u2 desbloquea B-002 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 10:40
    Entonces el préstamo queda con minutos 90, importeCent 100 y bonoAplicado PLUS
    # igual que CA3: 60 min gratis; 30 min extra = 2 bloques = 1,00 €

  Escenario: CA5 · El día siguiente a `hasta` ya no hay bono (R2)
    Dado que el reloj está fijado en el martes 15-dic-2026 a las 09:10
    Y que u2 tiene un BONO_PLUS del 15-nov al 14-dic-2026
    Y que u2 desbloquea B-002 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 10:40
    Entonces el préstamo queda con minutos 90, importeCent 200 y bonoAplicado nulo
    # sin bono: 30 min gratis; 90 − 30 = 60 min extra = 4 bloques; 4 × 0,50 € = 2,00 €
```

### [US-34] Limitar el cobro al tope diario
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R3

Como USUARIO quiero no pagar más de 6,00 € por día en tarifas para que usar mucho el servicio un día no se me dispare el coste.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Limitar el cobro al tope diario   # US-34 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Tope (R3)   # Origen: ejemplo "Tope"
    Dado que u1 ya pagó 5,00 € hoy en tarifas
    Y que u1 desbloquea P-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:20
    Entonces el préstamo queda con importeCent 100
    Y el importe es 1,00 €
    # tarifa 2,00 €; faltan 6,00 − 5,00 = 1,00 € hasta el tope

  Escenario: CA2 · Tope ya alcanzado (R3)
    Dado que u1 ya pagó 6,00 € hoy en tarifas
    Y que u1 desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:50
    Entonces el préstamo queda con importeCent 0 y totalCent 0
    # tarifa 0,50 € (40 − 30 = 10 min extra = 1 bloque); no falta nada hasta el tope: 6,00 − 6,00 = 0

  Escenario: CA3 · El viaje llega justo al tope (R3)
    Dado que u1 ya pagó 4,00 € hoy en tarifas
    Y que u1 desbloquea P-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-01 a las 09:20
    Entonces el préstamo queda con importeCent 200
    # tarifa 2,00 €; 4,00 + 2,00 = 6,00 no supera el tope, se cobra entera

  Escenario: CA4 · El día es el de la devolución (R3)
    Dado que u1 ya pagó 6,00 € el lunes 30-nov-2026 en tarifas y nada el 1-dic
    Y que u1 desbloquea B-001 el lunes 30-nov-2026 a las 21:55
    Cuando u1 devuelve el préstamo en ST-01 el martes 1-dic-2026 a las 00:05
    Entonces el préstamo queda con minutos 130 e importeCent 350
    # el 1-dic no hay cargos; 130 − 30 = 100 min extra = 7 bloques (⌈100 / 15⌉); 7 × 0,50 € = 3,50 € < 6,00 €

  Escenario: CA5 · El tope se aplica después del descuento del bono (R3)
    Dado que u2 ya pagó 5,50 € hoy en tarifas
    Y que u2 desbloquea P-001 a las 09:10
    Cuando u2 devuelve el préstamo en ST-01 a las 09:20
    Entonces el préstamo queda con importeCent 50 y bonoAplicado PLUS
    # tarifa 2,00 € × 50 % = 1,00 €; faltan 6,00 − 5,50 = 0,50 €; se cobra 0,50 €
```

### [US-35] Aplicar el recargo por exceso de uso
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R4

Como USUARIO quiero saber que un préstamo de más de 4 h lleva un recargo de 5,00 € para entender por qué no sale gratis llevarme el vehículo medio día.

Referencias: la marca `excedido` es de US-30; el recargo de 1,00 € de la devolución libre y su suma con este (`recargoCent` 600) es de US-7 (CR1). El descuento de `BONO_PLUS` no rebaja el recargo (Puerta 1 de E3, decisión 7 a 11).

**Criterios de aceptación**
```gherkin
# language: es
Característica: Aplicar el recargo por exceso de uso   # US-35 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1
    Y que u1 no tiene bono

  Escenario: CA1 · Recargo (R4)   # Origen: ejemplo "Recargo"
    Dado que u1 no tiene otros cargos hoy y desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-05 a las 13:30
    Entonces el préstamo queda excedido con importeCent 600, recargoCent 500 y totalCent 1100
    Y el importe total es 11,00 €
    # 4 h 20 min = 260 min; 260 − 30 = 230 min extra = 16 bloques (⌈230 / 15⌉); 16 × 0,50 € = 8,00 €, limitado por el tope diario a 6,00 €; + recargo 5,00 € = 11,00 €

  Escenario: CA2 · Sin exceso no hay recargo (R4)
    Dado que u1 no tiene otros cargos hoy y desbloquea B-001 a las 09:10
    Cuando u1 devuelve el préstamo en ST-05 a las 13:10
    Entonces el préstamo queda con recargoCent 0 e importeCent 600 y totalCent 600
    # 4 h exactas = 240 min, no excedido (US-30 CA3); 240 − 30 = 210 min extra = 14 bloques = 7,00 €, limitado por el tope a 6,00 €

  Escenario: CA3 · El recargo no cuenta para el tope (R4)
    Dado que hoy u1 ya devolvió un préstamo excedido con importeCent 100 y recargoCent 500
    Y que u1 desbloquea P-001 a las 14:00
    Cuando u1 devuelve el préstamo en ST-01 a las 14:10
    Entonces el préstamo queda con importeCent 200 y recargoCent 0
    # a efectos del tope solo cuentan las tarifas: 1,00 € ya pagado + 2,00 € = 3,00 € < 6,00 €; si el recargo contara serían 6,00 € y se cobraría 0

  Escenario: CA4 · El descuento del bono no rebaja el recargo (R4)
    Dado que u2 no tiene otros cargos hoy y desbloquea P-001 a las 09:10
    Cuando u2 devuelve el préstamo en ST-05 a las 13:30
    Entonces el préstamo queda con importeCent 600, recargoCent 500, totalCent 1100 y bonoAplicado PLUS
    # 260 min: 0,50 + 260 × 0,15 = 39,50 €; × 50 % = 19,75 €, limitado por el tope a 6,00 €; el recargo sigue en 5,00 € (importeCent es "tras bono y tope, sin recargo")
```

### [US-36] Bloquear al usuario por excesos reiterados
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R5

Como USUARIO quiero conocer cuándo termina mi bloqueo por usar demasiado el vehículo para saber cuándo podré volver a reservar y desbloquear.

Referencias: el error `USUARIO_BLOQUEADO` al reservar o desbloquear es de US-24 (E2 R3); aquí se fija cuándo empieza y termina el bloqueo. El cálculo de la Puerta 2 de US-24 (30 días exactos cuentan; a exactamente 7 días ya no bloquea) se mantiene.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Bloquear al usuario por excesos reiterados   # US-36 · Épica E3

  Antecedentes:
    Dado el estado semilla de E1
    Y que el segundo exceso de u3 fue el 20-nov a las 10:00 (hora de prueba: la épica no la fija)

  Escenario: CA1 · Bloqueo (R5)   # Origen: ejemplo "Bloqueo"
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 desbloquea B-001
    Entonces recibe el error USUARIO_BLOQUEADO
    Y la cuenta de u3 indica que está bloqueada hasta el 27-nov a las 10:00
    # 2-nov → 20-nov = 18 días ≤ 30; bloqueo = 20-nov 10:00 + 7 días = 27-nov 10:00

  Escenario: CA2 · Un minuto antes de acabar el bloqueo (R5)
    Dado que el reloj está fijado en el viernes 27-nov-2026 a las 09:59
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 desbloquea B-001
    Entonces recibe el error USUARIO_BLOQUEADO
    # 27-nov 09:59 < 27-nov 10:00

  Escenario: CA3 · Al cumplirse los 7 días ya no está bloqueada (R5)
    Dado que el reloj está fijado en el viernes 27-nov-2026 a las 10:00
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 desbloquea B-001
    Entonces la respuesta es 201 y B-001 queda EN_USO
    # a exactamente 7 días del segundo exceso ya no bloquea (decisión 3 de la Puerta 2 de US-24)

  Escenario: CA4 · Un solo exceso no bloquea (R5)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u1 tiene un único préstamo excedido el 20-nov a las 10:00
    Cuando u1 desbloquea B-003
    Entonces la respuesta es 201 y B-003 queda EN_USO

  Escenario: CA5 · Dos excesos a 30 días exactos bloquean (R5)
    Dado que el reloj está fijado en el domingo 1-nov-2026 a las 09:10
    Y que u1 tiene dos préstamos excedidos el 1-oct a las 10:00 y el 31-oct a las 10:00
    Cuando u1 desbloquea B-003
    Entonces recibe el error USUARIO_BLOQUEADO
    # 1-oct → 31-oct = 30 días exactos, dentro de la ventana de 30 días; bloqueada hasta el 7-nov a las 10:00

  Escenario: CA6 · Dos excesos a más de 30 días no bloquean (R5)
    Dado que el reloj está fijado en el lunes 2-nov-2026 a las 09:10
    Y que u1 tiene dos préstamos excedidos el 1-oct a las 10:00 y el 1-nov a las 10:00
    Cuando u1 desbloquea B-003
    Entonces la respuesta es 201 y B-003 queda EN_USO
    # 1-oct → 1-nov = 31 días > 30
```

### [US-37] Contratar un bono
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R6, R7, R8 (contratar)

Como USUARIO quiero contratar un bono de 30 días para pagar menos si uso el servicio a diario.

Pantalla: el botón «Contratar bono» de «Mi cuenta» en `apps/web` pide el tipo y la fecha de inicio y muestra los errores con su `code`.

Reglas de la petición (Puerta 1 de E3): `tipo` acepta `BONO_BASICO` / `BONO_PLUS` y también `BASICO` / `PLUS`; se guarda y se devuelve como `BASICO` / `PLUS`. R7: no se puede contratar si ya hay otro bono vigente o solapado. Orden de validación: `NO_ES_TITULAR` → `PETICION_INVALIDA` → `FECHA_NO_PERMITIDA` → `BONO_YA_ACTIVO`.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Contratar un bono   # US-37 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Bono solapado (R7)   # Origen: ejemplo "Bono solapado"
    Cuando u2 contrata un BONO_BASICO desde el 10-dic con POST /usuarios/u2/bonos
    Entonces recibe el error BONO_YA_ACTIVO
    # el BONO_PLUS de u2 acaba el 14-dic: 10-dic queda dentro de su vigencia

  Escenario: CA2 · Bono pasado (R6)   # Origen: ejemplo "Bono pasado"
    Cuando u1 contrata un BONO_PLUS desde el 30-nov con POST /usuarios/u1/bonos
    Entonces recibe el error FECHA_NO_PERMITIDA

  Escenario: CA3 · Bono ok (R6)   # Origen: ejemplo "Bono ok"
    Cuando u1 contrata un BONO_PLUS desde el 1-dic con POST /usuarios/u1/bonos
    Entonces la respuesta es 201 con tipo PLUS, `desde` 2026-12-01 y `hasta` 2026-12-30
    # hasta = 1-dic + 29 días = 30-dic (30 días en total); el tipo se devuelve como PLUS (diccionario)

  Escenario: CA4 · Bono ya vigente (R7)
    Cuando u2 contrata un BONO_PLUS desde el 1-dic con POST /usuarios/u2/bonos
    Entonces recibe el error BONO_YA_ACTIVO
    # el BONO_PLUS de u2 va del 15-nov al 14-dic y está vigente el 1-dic

  Escenario: CA5 · Con un bono vigente no se puede contratar otro, aunque empiece cuando acabe el actual (R7)
    Cuando u2 contrata un BONO_PLUS desde el 15-dic con POST /usuarios/u2/bonos
    Entonces recibe el error BONO_YA_ACTIVO
    # R7: "si ya hay otro vigente o solapado"; u2 tiene hoy (1-dic) un bono vigente (15-nov → 14-dic), aunque el nuevo empezaría el 15-dic sin solapar

  Escenario: CA6 · Contratar el bono de otro usuario (R8)
    Cuando u1 contrata un BONO_PLUS desde el 1-dic con POST /usuarios/u2/bonos
    Entonces recibe el error NO_ES_TITULAR
    Y u2 no tiene ningún bono nuevo

  Escenario: CA7 · Con el bono caducado se puede contratar uno nuevo (R6, R7)
    Cuando u3 contrata un BONO_BASICO desde el 1-dic con POST /usuarios/u3/bonos
    Entonces la respuesta es 201 con tipo BASICO, `desde` 2026-12-01 y `hasta` 2026-12-30
    # el BONO_BASICO de u3 acabó el 30-nov: hoy (1-dic) no hay bono vigente; hasta = 1-dic + 29 días = 30-dic

  Escenario: CA8 · El tipo también se acepta como BASICO o PLUS (R6)
    Cuando u1 contrata un PLUS desde el 1-dic con POST /usuarios/u1/bonos
    Entonces la respuesta es 201 con tipo PLUS, `desde` 2026-12-01 y `hasta` 2026-12-30

  Escenario: CA9 · Cuerpo inválido
    Cuando u1 contrata un bono de tipo TRIMESTRAL desde el 1-dic con POST /usuarios/u1/bonos
    Entonces recibe el error PETICION_INVALIDA

  Escenario: CA10 · Fecha ausente o con otro formato
    Cuando u1 contrata un BONO_PLUS sin `desde` con POST /usuarios/u1/bonos
    Entonces recibe el error PETICION_INVALIDA

  Escenario: CA11 · El titular se comprueba antes que la fecha (R8, R6)
    Cuando u1 contrata un BONO_PLUS desde el 30-nov con POST /usuarios/u2/bonos
    Entonces recibe el error NO_ES_TITULAR
    # orden: NO_ES_TITULAR antes que FECHA_NO_PERMITIDA
```

### [US-38] Consultar el bloqueo y los cargos del día en Mi cuenta
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R8 (consultar), R9, R5 (aviso)

Como USUARIO quiero ver en «Mi cuenta» si estoy bloqueado y cuánto he pagado hoy para controlar mi gasto y mis excesos.

Pantalla: «Mi cuenta» en `apps/web` según el wireframe de la épica: «Hoy has pagado X € de 6,00 € (tope diario)» y, si hay recargos hoy, aparte «+ Y € de recargos»; aviso de excesos de uso (Puerta 1 de E3, decisiones 2 y 4).

Reglas de la vista (Puerta 1 de E3): «total pagado hoy» es la suma de `importeCent` (tarifas) de los préstamos devueltos hoy, el que cuenta para el tope; los recargos van aparte (`recargosHoyCent`); el precio del bono no cuenta. El aviso cuenta los préstamos excedidos de los últimos 30 días hasta ahora: con 1 exceso y sin bloqueo se muestra el aviso; con bloqueo activo, «Bloqueada hasta <fecha y hora>»; con 0 no se muestra nada.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar el bloqueo y los cargos del día en Mi cuenta   # US-38 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Total pagado hoy sin bloqueo (R9)
    Dado que u1 ya pagó 5,00 € hoy en tarifas
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta indica pagadoHoyCent 500, topeDiarioCent 600, recargosHoyCent 0 y ningún bloqueo
    Y la pantalla muestra «Hoy has pagado 5,00 € de 6,00 € (tope diario)»

  Escenario: CA2 · Bloqueo con su fecha de fin (R9, R5)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov, el segundo a las 10:00
    Cuando u3 consulta su cuenta con GET /usuarios/u3/cuenta
    Entonces la cuenta indica que u3 está bloqueada hasta el 27-nov a las 10:00
    Y la pantalla muestra «Bloqueada hasta 27-nov a las 10:00»
    # bloqueo = 20-nov 10:00 + 7 días = 27-nov 10:00 (hora del segundo exceso: parámetro de test)

  Escenario: CA3 · Sin cargos hoy (R9)
    Dado que u1 no tiene cargos hoy
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta indica pagadoHoyCent 0, recargosHoyCent 0 y ningún bloqueo
    Y la pantalla muestra «Hoy has pagado 0,00 € de 6,00 € (tope diario)» y ningún aviso de excesos

  Escenario: CA4 · Aviso de un exceso en los últimos 30 días (R5)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u1 tiene un único préstamo excedido el 20-nov
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta indica 1 exceso de uso en los últimos 30 días y ningún bloqueo
    Y la pantalla muestra el aviso «Llevas 1 exceso de uso en los últimos 30 días»
    # 20-nov → 25-nov = 5 días ≤ 30: cuenta

  Escenario: CA5 · Consultar la cuenta de otro usuario (R8)
    Cuando u1 consulta la cuenta de u2 con GET /usuarios/u2/cuenta
    Entonces recibe el error NO_ES_TITULAR

  Escenario: CA6 · Los recargos se muestran aparte y no cuentan en el total pagado (R9)
    Dado que hoy u1 devolvió un préstamo excedido con importeCent 600 y recargoCent 500
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta indica pagadoHoyCent 600 y recargosHoyCent 500
    Y la pantalla muestra «Hoy has pagado 6,00 € de 6,00 € (tope diario)» y «+ 5,00 € de recargos»
    # el total pagado hoy suma solo importeCent (tarifas); el recargo va aparte

  Escenario: CA7 · El precio del bono no cuenta como pagado hoy (R9)
    Dado que u2 no tiene viajes devueltos hoy
    Cuando u2 consulta su cuenta con GET /usuarios/u2/cuenta
    Entonces la cuenta indica pagadoHoyCent 0
    # el precio del bono (informativo) no se suma

  Escenario: CA8 · Con bloqueo activo se muestra el bloqueo en lugar del aviso (R5)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov, el segundo a las 10:00
    Cuando u3 consulta su cuenta con GET /usuarios/u3/cuenta
    Entonces la pantalla muestra «Bloqueada hasta 27-nov a las 10:00» y no el aviso de 1 exceso
```

### [US-39] Consultar bono, viaje en curso e historial en Mi cuenta
Parte de la épica E3 (`docs/epicas/E3.md`)
**Reglas que cubre:** R8 (consultar)

Como USUARIO quiero ver en «Mi cuenta» mi bono, mi viaje en curso y mi historial para saber qué ventajas tengo y cuánto me ha costado cada viaje.

Pantalla: «Mi cuenta» en `apps/web` según el wireframe de la épica (bono con botón «Contratar bono», historial con código, vehículo, trayecto, duración y total).

Reglas de la vista (Puerta 1 de E3): bono caducado se muestra como «Bono: ninguno» con el botón «Contratar bono»; el historial lista solo préstamos finalizados, el más reciente primero, con un máximo de 20; el préstamo en curso va aparte.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar bono, viaje en curso e historial en Mi cuenta   # US-39 · Épica E3

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Bono vigente (R8)
    Cuando u2 consulta su cuenta con GET /usuarios/u2/cuenta
    Entonces la cuenta indica el bono PLUS vigente del 2026-11-15 al 2026-12-14

  Escenario: CA2 · Sin bono (R8)
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta indica bono nulo
    Y la pantalla muestra «Bono: ninguno» y el botón «Contratar bono»

  Escenario: CA3 · Bono caducado (R8)
    Cuando u3 consulta su cuenta con GET /usuarios/u3/cuenta
    Entonces la cuenta indica bono nulo
    Y la pantalla muestra «Bono: ninguno» y el botón «Contratar bono»
    # el BONO_BASICO de u3 (1 al 30-nov) está caducado el 1-dic y no se muestra

  Escenario: CA4 · Viaje en curso (R8)
    Dado que u1 tiene B-001 en curso desde las 09:10
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta muestra el préstamo en curso de B-001 con su código BC-XXXX

  Escenario: CA5 · Sin viaje en curso (R8)
    Dado que u1 no tiene ningún préstamo en curso
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta indica préstamo en curso nulo y la pantalla indica que no hay viaje en curso

  Escenario: CA6 · Historial con el total de cada viaje, el más reciente primero (R8)
    Dado que u1 tiene dos préstamos finalizados: B-014 el 23-nov con 46 minutos y total 1,00 €, y P-003 el 20-nov con 10 minutos y total 2,00 €
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces el historial lista primero B-014 y después P-003, con código, vehículo, minutos y total en euros
    # valores del wireframe de la épica (orientativo); el total es importeCent + recargoCent

  Escenario: CA7 · El historial se limita a 20 viajes (R8)
    Dado que u1 tiene 21 préstamos finalizados en fechas distintas
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces el historial lista 20 préstamos y no incluye el más antiguo

  Escenario: CA8 · El préstamo en curso no está en el historial (R8)
    Dado que u1 tiene B-001 en curso desde las 09:10 y un préstamo finalizado de P-003
    Cuando u1 consulta su cuenta con GET /usuarios/u1/cuenta
    Entonces la cuenta muestra B-001 como préstamo en curso
    Y el historial lista solo P-003
```

---

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| R1 | El importe se calcula al devolver con la tarifa estándar y la del bono | US-31, US-32 |
| R2 | Se aplica el bono vigente al inicio del préstamo; `desde` y `hasta` incluidos | US-32, US-33 |
| R3 | Tope diario de 6,00 € por día natural de la devolución | US-34, US-38 (total de hoy) |
| R4 | Recargo de 5,00 € por exceso, después del tope y sin contar para él | US-35 |
| R5 | 2 excesos en 30 días bloquean 7 días desde el segundo | US-36, US-38 (bloqueo y aviso) |
| R6 | Contratar bono: `hasta` = `desde` + 29 días; `desde` no anterior a hoy (`FECHA_NO_PERMITIDA`) | US-37 |
| R7 | Sin otro bono vigente o solapado (`BONO_YA_ACTIVO`) | US-37 |
| R8 | Solo el titular consulta su cuenta y contrata su bono (`NO_ES_TITULAR`) | US-37 (contratar), US-38 (consultar), US-39 |
| R9 | «Mi cuenta» muestra bloqueo con su fin y total pagado hoy | US-38 |

Reglas: 9/9 con historia propia.

#### Trazabilidad de los ejemplos de la épica (14 filas)

| Caso | Historia y escenario |
|---|---|
| Bici gratis | US-31 CA1 |
| Primer bloque | US-31 CA2 |
| Bloques | US-31 CA3 |
| Segundos | US-31 CA4 (también US-27 CA2 de E2 para `minutos`) |
| Patinete | US-31 CA5 |
| Bono Plus bici | US-32 CA1 |
| Bono Plus patinete | US-32 CA2 |
| Bono caducado | US-32 CA3 |
| Tope | US-34 CA1 |
| Recargo | US-35 CA1 |
| Bloqueo | US-36 CA1 (el error al desbloquear coincide con US-24 CA5; aquí se añade la fecha de fin) |
| Bono solapado | US-37 CA1 |
| Bono pasado | US-37 CA2 |
| Bono ok | US-37 CA3 |

Filas de ejemplo cubiertas: 14/14. Los ejemplos llevan los primeros números `CA` de su historia; los escenarios de reglas sin ejemplo van después.

### Preguntas abiertas
Ninguna. Las 11 dudas del análisis quedaron resueltas en la Puerta 1 de E3 (`.claude/memory/decisiones.md`, decisiones 1 a 11). Los estados HTTP (`FECHA_NO_PERMITIDA` 422, `BONO_YA_ACTIVO` 409, `NO_ES_TITULAR` 422, `PETICION_INVALIDA` 422) ya están registrados allí.
