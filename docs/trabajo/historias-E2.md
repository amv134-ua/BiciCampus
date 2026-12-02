# Historias de la épica E2 · Préstamo y devolución (motor de reglas)

Épica: E2 (`docs/epicas/E2.md`). Las historias existentes (US-1 a US-5 de E1, US-6 a US-11 de CR1, y el borrador US-12 a US-21 de CR2) no se renumeran. Las nuevas continúan en **US-22** y llegan hasta **US-30**.
Contexto respetado: `docs/trabajo/historias-E1.md`, `docs/trabajo/historias-CR1.md` (aprobado en la Puerta 1 de CR1; decisiones 2, 3, 4, 6, 7, 10 y 11 de `.claude/memory/decisiones.md`), `docs/trabajo/historias-CR2.md` (borrador no aprobado, solo para no solapar), `docs/epicas/E3.md` (solo en lo que E2 referencia) y `openspec/specs/**` (solo existen `estaciones` y `vehiculos`: no hay contradicción).

> **Estado: Puerta 1 de E2 aprobada (2026-12-02).** Las decisiones están en «Decisiones aprobadas» al final y en `.claude/memory/decisiones.md`. Los estados HTTP no se escriben en los criterios salvo los que da la épica (201 al desbloquear y reservar, 200 al devolver), según la skill `gherkin` (regla 5).

> **Convenciones del documento.** "Proceso de mantenimiento" es el de E2 R6 y R12 (endpoint o tarea con el reloj inyectable; ver decisión 1). "Estación de origen" es la que el vehículo tiene al desbloquearlo. Un rechazo deja intactos el préstamo, la reserva y el vehículo (decisión 6 de la Puerta 1 de CR1, extendida a E2 por la decisión 6).

## Cómo incorpora E2 lo que CR1 ya modificó

CR1 (aprobado) modifica o extiende E2 en estos puntos. **No se duplican** los criterios de US-7 a US-11; las historias de E2 referencian y cubren solo lo que E2 aporta.

| Regla de E2 | Efecto de CR1 | Dónde está cubierto | Qué aporta E2 aquí |
|---|---|---|---|
| R2 (estado del vehículo) | `FUERA_DE_ESTACION` no es reservable ni desbloqueable | US-10 (CA1, CA2) | US-22 y US-23 cubren `RESERVADO`, `EN_USO` y `AVERIADO`; no repiten `FUERA_DE_ESTACION` |
| R7 (titular) | Se valida antes que todo lo demás; aplica también a la devolución libre | US-8 CA6 (devolución libre) | US-28 cubre el titular en la devolución **en estación** |
| R8, R9 (estación operativa y con dock) | Aplican también a `recoger` | US-9 CA3, CA4 | US-28 cubre R8 y R9 al **devolver** |
| R10 (efecto de devolver) | Devolver con `zonaId` deja el vehículo `FUERA_DE_ESTACION` (decisión 10: `zonaDestinoId`) | US-7 CA1 | US-27 cubre devolver con `estacionId`: `DISPONIBLE` en la estación, `estacionDestinoId` con valor y `zonaDestinoId` nulo |
| R11 (batería) | Sin cambio | US-7 CA1 comprueba 17 % en la devolución libre | US-29 cubre la fórmula en general |
| R12 (excedido) | Se aplica igual a las devoluciones libres (decisión 11) | US-7 CA5 | US-30 cubre el cómputo en general |
| Orden de validación al devolver | `petición → NO_ES_TITULAR → DEVOLUCION_LIBRE_NO_PERMITIDA → ZONA_NO_ENCONTRADA → ZONA_PROHIBIDA → DEVOLUCION_LIBRE_BLOQUEADA → ESTACION_NO_OPERATIVA → ESTACION_LLENA` (decisión 3) | US-8, US-11 | US-28 cubre el tramo de estación: `NO_ES_TITULAR → ESTACION_NO_OPERATIVA → ESTACION_LLENA` |

La máquina de estados de E2 gana, por CR1, la transición `EN_USO` → `FUERA_DE_ESTACION` → `DISPONIBLE` (recoger). No se vuelve a especificar aquí.

## Impacto

| Historia | Acción | Cambio |
|---|---|---|
| US-1 a US-5 | Sin cambio | Dependen de la semilla de E1. E2 no modifica la consulta de estaciones ni de vehículos. |
| US-6 a US-11 | Sin cambio | Ya incorporan el efecto de CR1 sobre E2 (ver tabla anterior). US-22 a US-30 los referencian y no los repiten. |
| US-12 a US-21 (borrador CR2) | Sin cambio | No se solapan. CR2 reutiliza `FUERA_DE_ESTACION`, `reservable` y la recogida, y también el efecto de R10 (`DISPONIBLE` en una estación) de US-27. |
| US-22 | Nueva | Reservar un vehículo (R2, R4, R5). |
| US-23 | Nueva | Desbloquear un vehículo y crear el préstamo (R2, R4, R5, R10 inicio). |
| US-24 | Nueva | Restringir reservar y desbloquear por horario y por bloqueo de usuario (R1, R3). |
| US-25 | Nueva | Aplicar el orden de validación al reservar y desbloquear (R1 a R5). |
| US-26 | Nueva | Caducar las reservas no desbloqueadas (R2 mismo usuario, R6). |
| US-27 | Nueva | Devolver un vehículo en una estación (R10). |
| US-28 | Nueva | Rechazar la devolución en estación no válida (R7, R8, R9). |
| US-29 | Nueva | Descontar la batería de un patinete al devolverlo (R11). |
| US-30 | Nueva | Marcar los préstamos excedidos (R12). |
| (ninguna) | Retira | Ninguna historia queda obsoleta. |

**Fuera de alcance de E2 (no genera historias):** desbloqueo por QR o Bluetooth, reservas anticipadas de más de 10 minutos y préstamos en nombre de otra persona. **Tampoco se generan historias de E3** (importes, bonos, tope, recargo, cálculo del bloqueo): solo se referencian donde E2 las menciona (R3, R10, R12).

---

### [US-22] Reservar un vehículo
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R2, R4, R5 (para reservar)

Como USUARIO quiero reservar un vehículo disponible durante 10 minutos para tenerlo bloqueado antes de desbloquearlo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Reservar un vehículo   # US-22 · Épica E2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Reserva de un patinete (R2, R6)   # Origen: ejemplo "Reserva"
    Cuando u1 reserva P-002 con POST /vehiculos/P-002/reservar
    Entonces la respuesta es 201 y P-002 queda RESERVADO hasta las 09:20
    Y existe una reserva ACTIVA de u1 sobre P-002 con creadaEn 09:10 y expiraEn 09:20
    # P-002 tiene batería 96 % (100 − 4 × 1); 96 ≥ 20 (R5); expiraEn = creadaEn + 10 min (diccionario de Reserva)

  Escenario: CA2 · Reservar con un préstamo en curso (R4)   # Origen: ejemplo "Doble"
    Dado que u1 tiene B-001 en curso
    Cuando u1 reserva B-002
    Entonces recibe el error PRESTAMO_ACTIVO
    Y B-002 sigue DISPONIBLE

  Escenario: CA3 · Reservar un vehículo ya reservado por otro usuario (R2)
    Dado que u1 tiene reservado P-003
    Cuando u2 reserva P-003
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y P-003 sigue RESERVADO por u1

  Escenario: CA4 · Reservar un vehículo averiado (R2)
    Cuando u2 reserva B-060
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y B-060 sigue AVERIADO
    # B-060 es el único AVERIADO de la semilla; los EN_USO y FUERA_DE_ESTACION (este último en US-10) se rechazan igual

  Escenario: CA5 · Reservar un patinete con batería insuficiente (R5)
    Cuando u1 reserva P-018
    Entonces recibe el error BATERIA_INSUFICIENTE
    Y P-018 sigue DISPONIBLE
    # P-018 = 19 % < 20 (E2 R5). El límite de 20 % se prueba al desbloquear (US-23 CA3)
    # decisión 8: reservar también exige batería >= 20 % (R5); el ejemplo de la épica es de desbloquear

  Escenario: CA6 · Reservar teniendo ya una reserva activa (R4)
    Dado que u1 tiene una reserva ACTIVA sobre P-002
    Cuando u1 reserva B-002
    Entonces recibe el error PRESTAMO_ACTIVO
    Y B-002 sigue DISPONIBLE y P-002 sigue RESERVADO
    # R4: "una reserva o un préstamo en curso a la vez"
```

### [US-23] Desbloquear un vehículo
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R2, R4, R5 (para desbloquear), R10 (efecto de desbloquear, "Al desbloquear con éxito")

Como USUARIO quiero desbloquear un vehículo disponible, sin reservarlo antes, para empezar el préstamo en segundos.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Desbloquear un vehículo   # US-23 · Épica E2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Desbloqueo directo feliz (R2)   # Origen: ejemplo "Feliz"
    Cuando u1 desbloquea B-001 con POST /vehiculos/B-001/desbloquear
    Entonces la respuesta es 201 con un código de préstamo BC-XXXX y B-001 queda EN_USO
    Y el préstamo queda EN_CURSO con inicio 09:10, estacionOrigenId ST-01, estacionDestinoId nulo, fin nulo y excedido false
    # B-001 está en ST-01 (B-001 a B-010). Código: "BC-" + 4 caracteres alfanuméricos en mayúsculas, único (diccionario de Prestamo)
    # Desbloquear directamente desde DISPONIBLE es válido (máquina de estados)

  Escenario: CA2 · Batería insuficiente (R5)   # Origen: ejemplo "Batería"
    Cuando u1 desbloquea P-018
    Entonces recibe el error BATERIA_INSUFICIENTE
    Y P-018 sigue DISPONIBLE y u1 no tiene préstamo
    # P-018 = 19 % < 20

  Escenario: CA3 · Batería justo en el límite (R5)   # Origen: ejemplo "Límite"
    Cuando u1 desbloquea P-017
    Entonces la respuesta es 201 y P-017 queda EN_USO
    # P-017 = 20 %; 20 ≥ 20

  Escenario: CA4 · Vehículo averiado (R2)   # Origen: ejemplo "Averiada"
    Cuando u2 desbloquea B-060
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y B-060 sigue AVERIADO

  Escenario: CA5 · Vehículo reservado por otro usuario (R2)   # Origen: ejemplo "Ajeno"
    Dado que u1 reservó P-003 a las 09:10
    Cuando u2 desbloquea P-003
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y P-003 sigue RESERVADO por u1

  Escenario: CA6 · Desbloquear con un préstamo en curso (R4)
    Dado que u1 tiene B-001 en curso
    Cuando u1 desbloquea B-002
    Entonces recibe el error PRESTAMO_ACTIVO
    Y B-002 sigue DISPONIBLE
    # R4 también aplica al desbloquear; el ejemplo "Doble" de la épica usa reservar (US-22 CA2)
```

### [US-24] Restringir reservar y desbloquear por horario y bloqueo
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R1, R3 (el cálculo del bloqueo es de E3 R5)

Como USUARIO quiero conocer el motivo cuando no puedo reservar ni desbloquear fuera de horario o por estar bloqueado para saber cuándo podré volver a usar el servicio.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Restringir reservar y desbloquear por horario y bloqueo   # US-24 · Épica E2

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Desbloquear de noche (R1)   # Origen: ejemplo "Noche"
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 22:05
    Cuando u1 desbloquea B-003
    Entonces recibe el error FUERA_DE_SERVICIO
    Y B-003 sigue DISPONIBLE

  Escenario: CA2 · Reservar de noche (R1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 22:05
    Cuando u1 reserva B-003
    Entonces recibe el error FUERA_DE_SERVICIO
    Y B-003 sigue DISPONIBLE
    # R1 aplica a reservar y a desbloquear; el ejemplo de la épica solo prueba desbloquear

  Escenario: CA3 · Reservar a las 07:00 en punto (R1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 07:00
    Cuando u1 reserva B-003
    Entonces la respuesta es 201
    # decisión 2: horario [07:00, 22:00); las 07:00 están dentro

  Escenario: CA4 · Desbloquear a las 22:00 en punto (R1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 22:00
    Cuando u1 desbloquea B-003
    Entonces recibe el error FUERA_DE_SERVICIO
    # decisión 2: horario [07:00, 22:00); las 22:00 están fuera y la última reserva o desbloqueo válido es a las 21:59

  Escenario: CA5 · Usuario bloqueado intenta desbloquear (R3)   # Origen: ejemplo "Bloqueo" de E3 (efecto de E2 R3)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 desbloquea B-001
    Entonces recibe el error USUARIO_BLOQUEADO
    Y B-001 sigue DISPONIBLE
    # E3 "Bloqueo": u3 bloqueada hasta el 27-nov; el 25-nov está dentro del bloqueo
    # el ejemplo de E3 no fija la hora del reloj: se usa 09:10 (horario de servicio, para que no falle R1)

  Escenario: CA6 · Usuario bloqueado intenta reservar (R3)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 reserva B-001
    Entonces recibe el error USUARIO_BLOQUEADO
    Y B-001 sigue DISPONIBLE
    # R3 dice "no puede reservar ni desbloquear"
```

### [US-25] Aplicar el orden de validación al reservar y desbloquear
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R1, R2, R3, R4, R5 (orden de la tabla: "Si fallan varias reglas, se devuelve la primera según el orden de la tabla")

Como USUARIO quiero que, si fallan varias reglas a la vez, se me muestre siempre el mismo error prioritario para que el comportamiento sea predecible.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Aplicar el orden de validación al reservar y desbloquear   # US-25 · Épica E2

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · La hora va antes que el estado del vehículo (R1 antes que R2)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 22:05
    Cuando u1 desbloquea B-060
    Entonces recibe el error FUERA_DE_SERVICIO
    # B-060 está AVERIADO (VEHICULO_NO_DISPONIBLE), pero R1 va primero en la tabla

  Escenario: CA2 · La hora va antes que el bloqueo (R1 antes que R3)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 22:05
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 desbloquea B-001
    Entonces recibe el error FUERA_DE_SERVICIO
    # u3 también estaría bloqueada (USUARIO_BLOQUEADO)

  Escenario: CA3 · El estado del vehículo va antes que el bloqueo (R2 antes que R3)
    Dado que el reloj está fijado en el miércoles 25-nov-2026 a las 09:10
    Y que u3 tiene dos préstamos excedidos el 2-nov y el 20-nov
    Cuando u3 desbloquea B-060
    Entonces recibe el error VEHICULO_NO_DISPONIBLE

  Escenario: CA4 · El estado del vehículo va antes que el préstamo activo (R2 antes que R4)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y que u1 tiene B-001 en curso
    Cuando u1 desbloquea B-060
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    # B-060 AVERIADO y u1 con préstamo activo (PRESTAMO_ACTIVO): R2 va primero

  Escenario: CA5 · El préstamo activo va antes que la batería (R4 antes que R5)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y que u1 tiene B-001 en curso
    Cuando u1 desbloquea P-018
    Entonces recibe el error PRESTAMO_ACTIVO
    # P-018 = 19 % (BATERIA_INSUFICIENTE), pero R4 va antes que R5
    # R3 antes que R4 y R5 antes que R6 no se prueban: no hay dato semilla realista (decisión 9)
```

### [US-26] Caducar las reservas no desbloqueadas
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R2 (desbloquear una reserva propia), R6

Como USUARIO quiero que mi reserva dure 10 minutos y que, si no la uso, el vehículo vuelva a estar disponible para que otros puedan cogerlo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Caducar las reservas no desbloqueadas   # US-26 · Épica E2

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Reserva que caduca (R6)   # Origen: ejemplo "Caduca"
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:21
    Y que u1 reservó P-002 a las 09:10
    Cuando se ejecuta el proceso de mantenimiento
    Entonces P-002 vuelve a estar DISPONIBLE y la reserva queda CADUCADA
    Y si u1 intenta desbloquear P-002 recibe el error RESERVA_CADUCADA
    # decisión 3: RESERVA_CADUCADA se devuelve si la última reserva de ese usuario sobre ese vehículo está CADUCADA y el vehículo no ha cambiado de estado desde entonces
    # expiraEn = 09:20; la ejecución es a las 09:21 (después)

  Escenario: CA2 · Desbloquear la propia reserva dentro de plazo (R2, R6)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:15
    Y que u1 reservó P-002 a las 09:10
    Cuando u1 desbloquea P-002
    Entonces la respuesta es 201 y P-002 queda EN_USO
    Y la reserva queda CONSUMIDA y el préstamo queda EN_CURSO con estacionOrigenId ST-01
    # R2: "Para desbloquear sirve también RESERVADO por el mismo usuario"; el estado CONSUMIDA es del diccionario de Reserva
    # P-002 pertenece a ST-01 (P-001 a P-004). Se desbloquea 5 min tras reservar: dentro de los 10 min

  Escenario: CA3 · Desbloquear una reserva expirada antes de que corra el mantenimiento (R6)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:21
    Y que u1 reservó P-002 a las 09:10 y no se ha ejecutado el proceso de mantenimiento
    Cuando u1 desbloquea P-002
    Entonces recibe el error RESERVA_CADUCADA
    Y u1 no tiene préstamo
    # decisión 3: el vehículo vuelve a DISPONIBLE al correr el mantenimiento; no se reserva ni se desbloquea de nuevo hasta que u1 reserve otra vez o use otro vehículo
    # R6: "Intentar desbloquear una reserva caducada devuelve el error"; expiraEn 09:20 < 09:21

  Escenario: CA4 · Una reserva caducada no cuenta como préstamo activo (R4, R6)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:22
    Y que la reserva de u1 sobre P-002 ya está CADUCADA
    Cuando u1 reserva B-001
    Entonces la respuesta es 201 y B-001 queda RESERVADO
    # R4 limita a "una reserva o un préstamo en curso": la CADUCADA no está en curso
```

### [US-27] Devolver un vehículo en una estación
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R10
Referencias: la devolución en zona libre es US-7; el orden completo de validación está en US-8 y US-28.

Como USUARIO quiero devolver el vehículo en una estación con un dock libre para terminar mi préstamo y que quede disponible allí.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Devolver un vehículo en una estación   # US-27 · Épica E2

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Devolver una bici en ST-05 (R10)   # Origen: ejemplo "Devolver"
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y que u1 desbloquea B-001
    Y que el reloj avanza al martes 1-dic-2026 a las 09:50
    Cuando u1 devuelve el préstamo con POST /prestamos/:id/devolver indicando { estacionId: "ST-05" }
    Entonces la respuesta es 200 y el préstamo queda FINALIZADO con minutos 40
    Y B-001 queda DISPONIBLE en ST-05
    Y el préstamo tiene estacionOrigenId ST-01, estacionDestinoId ST-05, zonaDestinoId nulo y fin 09:50
    # minutos = 09:50 − 09:10 = 40; ST-05 (capacidad 12) tiene 8 presentes (6 + 2): quedan 4 docks libres
    # decisión 10 de CR1: devuelto en estación = estacionDestinoId con valor y zonaDestinoId nulo (caso que CR1 dejó "solo anotado")

  Escenario: CA2 · Los minutos se redondean hacia arriba (R10)   # Origen: ejemplo "Segundos" de E3 (campo `minutos` de E2)
    Dado que u1 desbloquea B-001 a las 09:10:00
    Cuando u1 devuelve el préstamo en ST-05 a las 09:40:01
    Entonces el préstamo queda FINALIZADO con minutos 31
    # duración real = 30 min 01 s; el diccionario de Prestamo redondea hacia arriba: 31

  Escenario: CA3 · Se puede devolver pasadas las 22:00 (R10)   # Origen: texto de la épica "Cualquier préstamo se puede devolver aunque la hora sea posterior a las 22:00"
    Dado que u1 desbloqueó B-001 a las 21:30 del martes 1-dic-2026
    Cuando u1 devuelve el préstamo en ST-01 a las 22:05
    Entonces la respuesta es 200 y B-001 queda DISPONIBLE en ST-01
    Y el préstamo queda FINALIZADO con minutos 35
    # minutos = 22:05 − 21:30 = 35; R1 (07:00 a 22:00) solo limita reservar y desbloquear
```

### [US-28] Rechazar la devolución en estación no válida
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R7, R8, R9
Referencias: el orden global de validación (petición → titular → …) está en `historias-CR1.md` (decisión 3); el rechazo del titular en una devolución libre es US-8 CA6; `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA` al recoger son US-9 CA3 y CA4.

Como USUARIO quiero recibir un error claro cuando no puedo devolver en la estación elegida para saber qué debo corregir sin perder mi préstamo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Rechazar la devolución en estación no válida   # US-28 · Épica E2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:50
    Y el estado semilla de E1

  Escenario: CA1 · Otro titular intenta devolver (R7)   # Origen: ejemplo "Otro titular"
    Dado que u1 tiene B-001 en curso desde las 09:10
    Cuando u2 devuelve el préstamo de u1 en ST-05
    Entonces recibe el error NO_ES_TITULAR
    Y el préstamo de u1 sigue en curso y B-001 sigue EN_USO

  Escenario: CA2 · Estación llena (R9)   # Origen: ejemplo "Estación llena"
    Dado que u1 tiene B-001 en curso desde las 09:10
    Y que ST-07 tiene 12 vehículos presentes
    Cuando u1 devuelve el préstamo en ST-07
    Entonces recibe el error ESTACION_LLENA
    Y el préstamo sigue en curso y B-001 sigue EN_USO
    # capacidad ST-07 = 12; docksLibres = 12 − 12 = 0; un vehículo FUERA_DE_ESTACION no ocupa dock (CR1 C4, E1 R2)

  Escenario: CA3 · Estación en obras (R8)   # Origen: ejemplo "En obras"
    Dado que u1 tiene B-001 en curso desde las 09:10
    Cuando u1 devuelve el préstamo en ST-09
    Entonces recibe el error ESTACION_NO_OPERATIVA
    Y el préstamo sigue en curso y B-001 sigue EN_USO
    # ST-09 tiene activa = false

  Escenario: CA4 · Estación inexistente (R8)
    Dado que u1 tiene B-001 en curso desde las 09:10
    Cuando u1 devuelve el préstamo en ST-99
    Entonces recibe el error ESTACION_NO_OPERATIVA
    Y el préstamo sigue en curso y B-001 sigue EN_USO
    # R8: "La estación debe existir y estar activa" con un único código, ESTACION_NO_OPERATIVA
    # decisión 5: una estación inexistente también devuelve ESTACION_NO_OPERATIVA (409); ESTACION_NO_ENCONTRADA queda para las consultas GET

  Escenario: CA5 · El titular se valida antes que la estación (R7 antes que R8)
    Dado que u1 tiene B-001 en curso desde las 09:10
    Cuando u2 devuelve el préstamo de u1 en ST-09
    Entonces recibe el error NO_ES_TITULAR
    # orden de CR1 (decisión 3): NO_ES_TITULAR antes que ESTACION_NO_OPERATIVA

  Escenario: CA6 · Devolver un préstamo ya finalizado (R10)
    Dado que u1 devolvió B-001 en ST-05 a las 09:30 y su préstamo está FINALIZADO
    Cuando u1 vuelve a devolver ese préstamo en ST-05
    Entonces recibe el error PRESTAMO_NO_EN_CURSO
    Y el préstamo sigue FINALIZADO con sus minutos y B-001 sigue DISPONIBLE en ST-05
    # R10 solo define la transición EN_CURSO → FINALIZADO; decisión 6: PRESTAMO_NO_EN_CURSO (409) es una decisión de diseño que amplía el contrato
```

### [US-29] Descontar la batería de un patinete al devolverlo
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R11
Referencias: US-7 CA1 ya comprueba la batería 17 % en la devolución libre; aquí se define la fórmula para cualquier devolución.

Como USUARIO quiero que el consumo de batería del patinete quede reflejado al devolverlo para que la siguiente persona sepa su carga real.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Descontar la batería de un patinete al devolverlo   # US-29 · Épica E2

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA1 · Patinete usado 10 minutos (R11)   # Origen: ejemplo "Batería usada"
    Dado que u1 desbloquea P-017 a las 09:40 del martes 1-dic-2026
    Cuando u1 devuelve el préstamo en ST-06 a las 09:50
    Entonces la batería de P-017 es 17 %
    # 20 − ⌊10 / 3⌋ = 20 − 3 = 17; P-017 vuelve a ST-06 (su estación de origen, con 12 presentes de capacidad 16)

  Escenario: CA2 · La batería no baja de 0 (R11)
    Dado que u1 desbloquea P-017 a las 09:10 del martes 1-dic-2026
    Cuando u1 devuelve el préstamo en ST-06 a las 10:13
    Entonces la batería de P-017 es 0 %
    # minutos = 63; ⌊63 / 3⌋ = 21; 20 − 21 = −1, con mínimo 0

  Escenario: CA3 · Se descuenta la parte entera de minutos / 3 (R11)
    Dado que u1 desbloquea P-001 a las 09:10 del martes 1-dic-2026
    Cuando u1 devuelve el préstamo en ST-01 a las 09:21
    Entonces la batería de P-001 es 97 %
    # minutos = 11; ⌊11 / 3⌋ = 3; 100 − 3 = 97

  Escenario: CA4 · Una bici no cambia (R11)
    Dado que u1 desbloquea B-001 a las 09:10 del martes 1-dic-2026
    Cuando u1 devuelve el préstamo en ST-01 a las 09:50
    Entonces B-001 sigue sin batería (nula)
    # R11: "Una bici no cambia"
```

### [US-30] Marcar los préstamos excedidos
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R12 (E3 R4 y R5 aplican el recargo y la penalización, y no se generan aquí)
Referencias: US-7 CA5 comprueba el recargo de un préstamo excedido en una devolución libre (decisión 11 de CR1).

Como USUARIO quiero saber que un préstamo de más de 4 horas se marca como excedido para entender el recargo y la penalización que se me apliquen.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Marcar los préstamos excedidos   # US-30 · Épica E2

  Antecedentes:
    Dado el estado semilla de E1
    Y que u1 desbloqueó B-001 a las 09:10 del martes 1-dic-2026

  Escenario: CA1 · Devolver un préstamo de más de 4 horas (R12)   # Origen: ejemplo "Exceso"
    Cuando u1 devuelve el préstamo en ST-05 a las 13:30
    Entonces el préstamo queda FINALIZADO con excedido = true
    # duración 4 h 20 min = 260 min > 240 min (4 h); la estación no la fija la épica: se usa ST-05

  Escenario: CA2 · El mantenimiento marca el préstamo aunque siga en curso (R12)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 13:30
    Cuando se ejecuta el proceso de mantenimiento
    Entonces el préstamo de u1 sigue EN_CURSO con excedido = true
    # 4 h 20 min > 4 h; R12: "el proceso de mantenimiento lo marca en cuanto lo detecta, aunque siga en curso"

  Escenario: CA3 · Un préstamo de 4 horas exactas no es excedido (R12)
    Cuando u1 devuelve el préstamo en ST-05 a las 13:10
    Entonces el préstamo queda FINALIZADO con excedido = false
    # 13:10 − 09:10 = 4 h = 240 min; R12 dice "supera las 4 h": no supera

  Escenario: CA4 · Un minuto más de 4 horas es excedido (R12)
    Cuando u1 devuelve el préstamo en ST-05 a las 13:11
    Entonces el préstamo queda FINALIZADO con excedido = true
    # 13:11 − 09:10 = 4 h 1 min = 241 min > 240

  Escenario: CA5 · El mantenimiento no marca un préstamo de menos de 4 horas (R12)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 13:00
    Cuando se ejecuta el proceso de mantenimiento
    Entonces el préstamo de u1 sigue EN_CURSO con excedido = false
    # 13:00 − 09:10 = 3 h 50 min = 230 min < 240
```

---

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| R1 | Reservar y desbloquear solo de 07:00 a 22:00 (`FUERA_DE_SERVICIO`) | US-24, US-25 |
| R2 | El vehículo debe estar `DISPONIBLE` (o `RESERVADO` por el mismo usuario al desbloquear); `VEHICULO_NO_DISPONIBLE` | US-22, US-23, US-25, US-26; `FUERA_DE_ESTACION` en US-10 (CR1) |
| R3 | Usuario bloqueado por excesos no reserva ni desbloquea (`USUARIO_BLOQUEADO`) | US-24, US-25 |
| R4 | Una sola reserva o préstamo en curso (`PRESTAMO_ACTIVO`) | US-22, US-23, US-25, US-26 |
| R5 | Patinete con batería ≥ 20 % (`BATERIA_INSUFICIENTE`) | US-22, US-23, US-25 |
| R6 | La reserva dura 10 min; caduca y vuelve a `DISPONIBLE`; `RESERVA_CADUCADA` | US-22 (expiraEn), US-26 |
| R7 | Solo el titular devuelve (`NO_ES_TITULAR`) | US-28; en devolución libre, US-8 CA6 (CR1) |
| R8 | La estación debe existir y estar `activa` (`ESTACION_NO_OPERATIVA`) | US-28; en recoger, US-9 CA4 (CR1) |
| R9 | La estación debe tener al menos un dock libre (`ESTACION_LLENA`) | US-28; en recoger, US-9 CA3 (CR1) |
| R10 | Efecto de devolver: `FINALIZADO`, vehículo `DISPONIBLE` en la estación, `minutos` (redondeo hacia arriba); efecto de desbloquear: préstamo `EN_CURSO` | US-23 (desbloquear), US-27 (devolver en estación); en zona libre, US-7 (CR1) |
| R11 | Batería del patinete − ⌊minutos / 3⌋, mínimo 0; la bici no cambia | US-29; US-7 CA1 (17 % en zona libre) |
| R12 | Préstamo > 4 h `excedido = true`, también por el mantenimiento | US-30; en devolución libre, US-7 CA5 (CR1) |
| Orden de validación al reservar y desbloquear | `R1 → R2 → R3 → R4 → R5 → R6` | US-25 (R3 antes que R4 y R5 antes que R6 sin criterio: decisión 9) |
| Orden de validación al devolver (tramo de estación) | `NO_ES_TITULAR → ESTACION_NO_OPERATIVA → ESTACION_LLENA` | US-28; tramo de petición y de zona, US-8 y US-11 (CR1) |

Reglas: 12/12 con historia propia (R1 a R12).

#### Trazabilidad de los ejemplos de la épica (15 filas)

| Caso | Historia y escenario |
|---|---|
| Feliz | US-23 CA1 |
| Reserva | US-22 CA1 |
| Caduca | US-26 CA1 |
| Batería | US-23 CA2 |
| Límite | US-23 CA3 |
| Doble | US-22 CA2 |
| Averiada | US-23 CA4 |
| Ajeno | US-23 CA5 |
| Noche | US-24 CA1 |
| Devolver | US-27 CA1 |
| Batería usada | US-29 CA1 |
| Otro titular | US-28 CA1 |
| Estación llena | US-28 CA2 |
| En obras | US-28 CA3 |
| Exceso | US-30 CA1 |

Filas de ejemplo cubiertas: 15/15. Cada ejemplo tiene su escenario y los escenarios de reglas sin ejemplo van después (skill `gherkin`, regla 2). La fila "Segundos" de E3 y el texto "Cualquier préstamo se puede devolver…" de E2 se usan como origen de US-27 CA2 y CA3.

### Decisiones aprobadas
Resuelven las 14 preguntas abiertas del borrador con la recomendación del analista y las decisiones previas de CR1. Aprobadas expresamente por el usuario el 2-dic-2026: «Apruebo las 14 recomendaciones de E2 y las historias US-22 a US-30». Constan en `.claude/memory/decisiones.md`, «Puerta 1 · E2». No queda ningún `PENDIENTE` en los criterios.

1. **Proceso de mantenimiento (R6 y R12):** `POST /mantenimiento/ejecutar`, sin restricción horaria, rol `GESTOR`, respuesta 200 con `{ reservasCaducadas, prestamosExcedidos }`. Es un proceso distinto del rebalanceo de CR2 y no comparte ruta. Afecta a US-26 y US-30.
2. **Horario (R1):** intervalo `[07:00, 22:00)`: las 07:00 están dentro y las 22:00 fuera. La spec fija la misma convención para CR2 W1. US-24 CA3 y CA4.
3. **`RESERVA_CADUCADA`:** se devuelve si la última reserva de ese usuario sobre ese vehículo está `CADUCADA` y el vehículo no ha cambiado de estado desde entonces; para volver a usarlo, el usuario reserva de nuevo o desbloquea otro vehículo. El vehículo vuelve a `DISPONIBLE` al correr el mantenimiento. US-26 CA1 y CA3.
4. **Estados HTTP (decisión 2 de CR1):** `409` para `VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO`, `RESERVA_CADUCADA`, `USUARIO_BLOQUEADO`, `FUERA_DE_SERVICIO`, `BATERIA_INSUFICIENTE`, `ESTACION_LLENA`, `ESTACION_NO_OPERATIVA`; `422` para `NO_ES_TITULAR`. Los estados no se escriben en los criterios. Todas las historias.
5. **Estación inexistente al devolver (R8):** `ESTACION_NO_OPERATIVA` (409), según el texto de la épica; `ESTACION_NO_ENCONTRADA` (404) queda para las consultas GET. US-28 CA4.
6. **Códigos no definidos por la épica (decisión de diseño que amplía el contrato):** `PRESTAMO_NO_EN_CURSO` (409), `PRESTAMO_NO_ENCONTRADO` (404) y `VEHICULO_NO_ENCONTRADO` (404). US-28 CA6.
7. **Rechazos y estado:** cualquier rechazo de reservar, desbloquear o devolver deja intactos reserva, préstamo y vehículo (decisión 6 de CR1, extendida a todo E2). US-22 a US-28.
8. **R5 al reservar:** reservar también exige batería ≥ 20 % (`BATERIA_INSUFICIENTE`). US-22 CA5.
9. **Pares del orden de validación sin dato (R3 antes que R4, R5 antes que R6):** se dejan en la spec y se prueban como tests de dominio con datos preparados en el «Dado» (decisión 8 de E1), sin escenario Gherkin. US-25.
10. **«Supera las 4 h» (R12):** se compara `minutos > 240` (redondeo hacia arriba), coherente con que E3 trabaja siempre con `minutos`. US-30.
11. **Duración de la reserva (R6):** vigente mientras `ahora < expiraEn` (a las 09:20 en punto ya caducó), coherente con el intervalo semiabierto de la decisión 2.
12. **Datos de los ejemplos que la épica no fija** (vehículo, estación, hora del reloj de «Bloqueo»): se aceptan como parámetros de test (US-24 CA5 y US-30).
13. **Importes en la devolución en estación:** los cubre `historias-E3.md` con la estructura de la decisión 4 de CR1 (`importeCent`, `recargoCent`, `totalCent`). No afecta a E2.
14. **Reservas y docks:** una reserva mantiene el vehículo (`RESERVADO`) en su estación (E1 R2); no cambia los docks y no requiere escenario nuevo.
