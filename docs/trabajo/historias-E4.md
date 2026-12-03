# Historias de la épica E4 · Incidencias, mantenimiento y panel de flota

Épica: E4 (`docs/epicas/E4.md`). Las historias existentes (US-1 a US-5 de E1, US-6 a US-11 de CR1, el borrador US-12 a US-21 de CR2, US-22 a US-30 de E2 y US-31 a US-39 de E3) no se renumeran. Las de E4 continúan en **US-40** y llegan hasta **US-52**.
Contexto respetado: `.claude/memory/decisiones.md` (409 para conflictos de estado y 422 para violaciones de la petición; usuario por `X-Usuario-Id`, sin cabecera o desconocido = `ROL_NO_AUTORIZADO`; sección «Interfaz»: cada historia que muestre o pida datos incluye su pantalla; decisiones de E2 y E3; sección «Puerta 1 · E4», decisiones 1 a 17, ya incorporadas), `docs/trabajo/historias-E2.md`, `docs/trabajo/historias-E3.md` (formato, estilo y valores de tarifa reutilizados) y `openspec/specs/**` (`reservas`, `prestamos`, `devoluciones`, `estaciones`, `vehiculos`, `tarifas`; sin contradicciones: un vehículo `AVERIADO` ya no es reservable ni desbloqueable y sigue ocupando un dock).

**Agrupación en changes de OpenSpec (decisión 17 de la Puerta 1 de E4):**
- **Change A · Reportar:** US-40 a US-45.
- **Change B · Cola del operario:** US-46 a US-48.
- **Change C · Panel de flota:** US-49 a US-52.

> **Convenciones.** El reloj de los ejemplos de la épica es el martes 1-dic-2026 a las 09:10; "hoy" y "día natural" se entienden en `Europe/Madrid` (E0). Los estados HTTP solo se escriben si la épica los da (201 al reportar); el resto se nombra por su `code` (skill `gherkin`, regla 5); los estados HTTP de las decisiones 2, 3, 9 y 12 de la Puerta 1 van a la spec. Los datos que la épica no fija (estaciones y horas de los viajes, incidencias previas, descripciones válidas) son parámetros de test preparados en el `Dado` (decisión 8 de E1 y 12 de E2). La semilla de E4 es una incidencia `FRENOS`, `GRAVE`, `ABIERTA` sobre B-060, reportada por u2 el 29-nov-2026 con «Freno trasero sin respuesta». "Sin resolver" = `ABIERTA` o `EN_REPARACION`.
> El estado de una incidencia se cambia con `PATCH /api/incidencias/:id` y `{ estado }` (decisión 1); los escenarios de US-47 y US-48 lo llaman "cambiar el estado".

---

### [US-40] Reportar una incidencia sobre un vehículo
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R2, tabla de gravedad (Reportar)

Como USUARIO quiero reportar una incidencia sobre un vehículo para avisar de que no funciona bien.

Pantalla: en la ficha de la estación, cada vehículo ofrece «Reportar incidencia» con un desplegable de tipo y un campo de descripción en `apps/web`; al guardar muestra la confirmación y los errores con su `code`.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Reportar una incidencia sobre un vehículo   # US-40 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Batería en bici (R2)   # Origen: ejemplo "Batería en bici"
    Cuando u1 reporta BATERIA en B-005 con la descripción "Indicador sin carga" con POST /vehiculos/B-005/incidencias
    Entonces recibe el error TIPO_NO_APLICABLE
    Y B-005 no tiene ninguna incidencia

  Escenario: CA2 · Batería en patinete (R2)
    Cuando u1 reporta BATERIA en P-002 con la descripción "La batería se agota rápido" con POST /vehiculos/P-002/incidencias
    Entonces la respuesta es 201 con tipo BATERIA, gravedad LEVE y estado ABIERTA

  Escenario: CA3 · La gravedad se deriva del tipo (tabla de gravedad)
    Cuando u1 reporta <tipo> en <vehiculo> con la descripción "Descripción válida" con POST /vehiculos/<vehiculo>/incidencias
    Entonces la respuesta es 201 con tipo <tipo> y gravedad <gravedad>
    Ejemplos:
      | tipo     | vehiculo | gravedad |
      | FRENOS   | B-007    | GRAVE    |
      | PINCHAZO | B-008    | GRAVE    |
      | LUCES    | B-009    | LEVE     |
      | CADENA   | B-010    | LEVE     |
      | OTRO     | B-011    | LEVE     |

  Escenario: CA4 · La incidencia queda registrada (Reportar)
    Cuando u1 reporta LUCES en B-004 con la descripción "Luz trasera no enciende" con POST /vehiculos/B-004/incidencias
    Entonces la respuesta es 201 con vehiculoId B-004, usuarioId u1, estado ABIERTA, creadaEn 2026-12-01 09:10 y resueltaEn nulo

  Escenario: CA5 · Vehículo inexistente (Reportar)
    Cuando u1 reporta LUCES en B-999 con la descripción "Luz trasera no enciende" con POST /vehiculos/B-999/incidencias
    Entonces recibe el error VEHICULO_NO_ENCONTRADO
    # código de diseño (decisión 3 de la Puerta 1 de E4; 404)

  Escenario: CA6 · Sin usuario identificado (Reportar)
    Cuando se reporta LUCES en B-004 con la descripción "Luz trasera no enciende" sin cabecera X-Usuario-Id
    Entonces recibe el error ROL_NO_AUTORIZADO
    # decisión 2 de la Puerta 2 de US-6

  Escenario: CA7 · Formulario de la ficha (Reportar)
    Dado que u1 ve la ficha de ST-01
    Cuando u1 elige LUCES, escribe "Luz trasera no enciende" y pulsa guardar en B-004
    Entonces la pantalla confirma que la incidencia queda ABIERTA
    Y si el tipo no es aplicable la pantalla muestra el error con su code y un mensaje en castellano

  Escenario: CA8 · Tipo inválido o ausente (Reportar)
    Cuando u1 reporta el tipo "ROTO" en B-004 con la descripción "Luz trasera no enciende"
    Entonces recibe el error PETICION_INVALIDA
    Y B-004 no tiene ninguna incidencia
    # decisión 3 de la Puerta 1 de E4; lo mismo si falta el campo tipo o el cuerpo está mal formado

  Escenario: CA9 · Cualquier usuario identificado puede reportar (Reportar)
    Cuando <usuario> reporta LUCES en B-004 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201 con estado ABIERTA
    Ejemplos:
      | usuario |
      | u4      |
      | u5      |
    # decisión 13: también OPERARIO y GESTOR, sobre cualquier vehículo existente
```

### [US-41] Validar la descripción de una incidencia
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R1

Como USUARIO quiero que se me avise si la descripción no es válida para dar información suficiente al operario.

Pantalla: el formulario de US-40 muestra el error `DESCRIPCION_INVALIDA` junto al campo; el aviso se lleva a la vista con scroll y foco (decisión 4 de «Interfaz»).

**Criterios de aceptación**
```gherkin
# language: es
Característica: Validar la descripción de una incidencia   # US-41 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Descripción corta (R1)   # Origen: ejemplo "Corta"
    Cuando u1 reporta OTRO en B-005 con la descripción "mal" con POST /vehiculos/B-005/incidencias
    Entonces recibe el error DESCRIPCION_INVALIDA
    Y B-005 no tiene ninguna incidencia

  Escenario: CA2 · Cuatro caracteres no bastan (R1)
    Cuando u1 reporta OTRO en B-005 con la descripción "Rota"
    Entonces recibe el error DESCRIPCION_INVALIDA
    # "Rota" = 4 caracteres < 5

  Escenario: CA3 · Cinco caracteres es el mínimo (R1)
    Cuando u1 reporta OTRO en B-005 con la descripción "Ruido"
    Entonces la respuesta es 201 con estado ABIERTA
    # "Ruido" = 5 caracteres

  Escenario: CA4 · Doscientos caracteres es el máximo (R1)
    Cuando u1 reporta OTRO en B-005 con una descripción de 200 caracteres
    Entonces la respuesta es 201 con estado ABIERTA

  Escenario: CA5 · Doscientos un caracteres no se admite (R1)
    Cuando u1 reporta OTRO en B-005 con una descripción de 201 caracteres
    Entonces recibe el error DESCRIPCION_INVALIDA

  Escenario: CA6 · Sin descripción (R1)
    Cuando u1 reporta OTRO en B-005 sin el campo descripcion
    Entonces recibe el error DESCRIPCION_INVALIDA
    # la descripción es obligatoria

  Escenario: CA7 · Descripción de solo espacios (R1)
    Cuando u1 reporta OTRO en B-005 con la descripción "     " (5 espacios)
    Entonces recibe el error DESCRIPCION_INVALIDA
    # decisión 4 de la Puerta 1 de E4: se recorta antes de contar; recortada tiene 0 caracteres

  Escenario: CA8 · El formulario muestra el error (R1)
    Cuando u1 envía el formulario de B-005 con "mal"
    Entonces la pantalla muestra DESCRIPCION_INVALIDA con un mensaje en castellano
    Y el aviso queda a la vista con el foco
```

### [US-42] Cambiar el estado del vehículo según la gravedad
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R5 (vehículo disponible, reservado, en uso o ya averiado), R6

Como USUARIO quiero que un vehículo con avería grave deje de estar disponible para que nadie lo coja roto.

Pantalla: la ficha de estación (E1) muestra el vehículo como `AVERIADO` con «Reservar» y «Desbloquear» deshabilitados.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Cambiar el estado del vehículo según la gravedad   # US-42 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Avería grave (R5)   # Origen: ejemplo "Grave"
    Cuando u1 reporta PINCHAZO en B-003 con la descripción "Rueda delantera pinchada"
    Entonces la respuesta es 201 y B-003 pasa a AVERIADO
    Y B-003 permanece en ST-01
    # sigue en su estación y ocupa un dock (spec `estaciones`)

  Escenario: CA2 · Avería leve (R6)   # Origen: ejemplo "Leve"
    Cuando u1 reporta LUCES en B-004 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201 y B-004 sigue DISPONIBLE

  Escenario: CA3 · Una avería grave anula la reserva (R5)
    Dado que u2 tiene una reserva ACTIVA sobre B-020
    Cuando u1 reporta FRENOS en B-020 con la descripción "Freno suelto sin fuerza"
    Entonces B-020 pasa a AVERIADO y la reserva de u2 pasa a CANCELADA
    Y u2 al desbloquear B-020 recibe el error VEHICULO_NO_DISPONIBLE
    Y u2 al reservar B-021 recibe 201
    # la reserva cancelada ya no cuenta para R4 de E2; estado nuevo CANCELADA (decisión 5 de la Puerta 1 de E4; la spec de `reservas` lo añade)

  Escenario: CA4 · Una avería grave en un vehículo en uso no corta el viaje (R5)
    Dado que u1 tiene B-006 EN_USO con un préstamo EN_CURSO
    Cuando u2 reporta FRENOS en B-006 con la descripción "Freno trasero sin respuesta"
    Entonces la respuesta es 201 y B-006 sigue EN_USO
    Y el préstamo de u1 sigue EN_CURSO

  Escenario: CA5 · Una avería leve no anula la reserva (R6)
    Dado que u2 tiene una reserva ACTIVA sobre B-020
    Cuando u1 reporta LUCES en B-020 con la descripción "Luz delantera floja"
    Entonces B-020 sigue RESERVADO y la reserva de u2 sigue ACTIVA

  Escenario: CA6 · Una avería leve no cambia un vehículo en uso (R6)
    Dado que u1 tiene B-006 EN_USO con un préstamo EN_CURSO
    Cuando u2 reporta LUCES en B-006 con la descripción "Luz delantera floja"
    Entonces B-006 sigue EN_USO

  Escenario: CA7 · Una avería grave sobre un vehículo ya averiado (R5)
    Cuando u1 reporta PINCHAZO en B-060 con la descripción "Rueda trasera pinchada"
    Entonces la respuesta es 201 y B-060 sigue AVERIADO
    # u1 no tiene incidencia previa sobre B-060 (la de FRENOS es de u2)

  Escenario: CA8 · La ficha muestra el vehículo averiado (R5)
    Dado que u1 reportó PINCHAZO en B-003
    Cuando u2 ve la ficha de ST-01
    Entonces B-003 aparece AVERIADO con «Reservar» deshabilitado
    # reservable = false para AVERIADO (decisión 2 de la Puerta 2 de US-2)

  # Sin escenario (decisión 13 de la Puerta 1 de E4; los resuelve la spec en la Puerta 2 con la opción más simple):
  # - avería grave sobre un vehículo FUERA_DE_ESTACION
  # - resolver la última avería grave con el vehículo aún EN_USO
```

### [US-43] No cobrar el viaje con avería grave del titular
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R5 (al devolver), R7

Como USUARIO quiero no pagar el viaje si el vehículo se avería mientras lo uso para no ser penalizado por una avería que no es mía.

Pantalla: la confirmación de devolución (US-31) muestra 0,00 € y el vehículo devuelto queda `AVERIADO`.

**Criterios de aceptación**
```gherkin
# language: es
Característica: No cobrar el viaje con avería grave del titular   # US-43 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1
    Y que u1 no tiene bono ni otros cargos hoy

  Escenario: CA1 · En marcha (R5, R7)   # Origen: ejemplo "En marcha"
    Dado que u1 desbloqueó B-006 a las 09:10 y reportó FRENOS a las 09:15
    Cuando u1 devuelve el préstamo en ST-05 a las 09:22
    Entonces el viaje queda con minutos 12, importeCent 0 y recargoCent 0
    Y B-006 queda AVERIADO en ST-05
    # 12 min ≤ 30 min gratis también sin avería: aquí la avería cuenta por R5

  Escenario: CA2 · Un viaje que costaría dinero sale gratis (R7)
    Dado que u1 desbloqueó B-006 a las 09:10 y reportó FRENOS a las 09:20
    Cuando u1 devuelve el préstamo en ST-05 a las 09:56
    Entonces el viaje queda con minutos 46, importeCent 0, recargoCent 0 y totalCent 0
    # sin avería: 46 − 30 = 16 min extra = 2 bloques; 2 × 0,50 € = 1,00 € (US-31 CA3)

  Escenario: CA3 · Un viaje excedido sin cobro ni recargo conserva la marca de exceso (R7)
    Dado que u1 desbloqueó B-006 a las 09:10 y reportó PINCHAZO a las 11:00
    Cuando u1 devuelve el préstamo en ST-05 a las 13:30
    Entonces el viaje queda con minutos 260, importeCent 0, recargoCent 0 y totalCent 0
    Y el viaje queda con excedido verdadero
    # sin avería: 11,00 € (US-35 CA1). 09:10 → 13:30 = 260 min > 240 min: excedido sigue la regla de E2 sin excepciones (decisión 8 de la Puerta 1 de E4); R7 solo pone el cobro a 0 y cuenta para el bloqueo de E3 R5

  Escenario: CA4 · Una avería leve no exime del cobro (R7)
    Dado que u1 desbloqueó B-006 a las 09:10 y reportó LUCES a las 09:20
    Cuando u1 devuelve el préstamo en ST-05 a las 09:56
    Entonces el viaje queda con minutos 46 e importeCent 100
    Y B-006 queda DISPONIBLE en ST-05
    # R6: la avería leve no cambia el estado; tarifa de US-31 CA3

  Escenario: CA5 · Una avería grave reportada por otro usuario no exime del cobro (R7)
    Dado que u1 desbloqueó B-006 a las 09:10 y u2 reportó FRENOS a las 09:20
    Cuando u1 devuelve el préstamo en ST-05 a las 09:56
    Entonces el viaje queda con minutos 46 e importeCent 100
    Y B-006 queda AVERIADO en ST-05
    # R7 habla del titular del préstamo; R5 sí averia el vehículo al devolverlo

  Escenario: CA6 · Una avería reportada tras devolver no cambia el viaje (R7)
    Dado que u1 desbloqueó B-006 a las 09:10 y lo devolvió en ST-05 a las 09:56
    Cuando u1 reporta FRENOS en B-006 con la descripción "Freno trasero sin respuesta"
    Entonces el préstamo FINALIZADO sigue con importeCent 100
    Y B-006 pasa de DISPONIBLE a AVERIADO

  Escenario: CA7 · El vehículo averiado devuelto no se puede reservar (R7)
    Dado que u1 devolvió B-006 en ST-05 tras reportar FRENOS en marcha
    Cuando u2 reserva B-006
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y u2 al desbloquear B-006 recibe el error VEHICULO_NO_DISPONIBLE

  Escenario: CA8 · Una avería grave del titular sobre otro vehículo no exime del cobro (R7)
    Dado que u1 desbloqueó B-006 a las 09:10 y reportó FRENOS en B-007 a las 09:20
    Cuando u1 devuelve el préstamo en ST-05 a las 09:56
    Entonces el viaje queda con minutos 46 e importeCent 100
    Y B-006 queda DISPONIBLE en ST-05
    # decisión 8: R7 aplica a una incidencia sobre el vehículo del préstamo en curso
```

### [US-44] Impedir incidencias duplicadas
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R3

Como USUARIO quiero que no se me deje repetir un aviso que ya hice para no saturar la cola del operario.

Pantalla: el formulario de US-40 muestra `INCIDENCIA_DUPLICADA` con su mensaje.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Impedir incidencias duplicadas   # US-44 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Duplicada (R3)   # Origen: ejemplo "Duplicada"
    Dado que u1 reportó LUCES en B-004 con la descripción "Luz trasera no enciende" y sigue ABIERTA
    Cuando u1 repite LUCES en B-004 con la descripción "Sigue sin encender"
    Entonces recibe el error INCIDENCIA_DUPLICADA

  Escenario: CA2 · El mismo tipo en otro vehículo se admite (R3)
    Dado que u1 reportó LUCES en B-004 y sigue ABIERTA
    Cuando u1 reporta LUCES en B-005 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201

  Escenario: CA3 · Otro tipo en el mismo vehículo se admite (R3)
    Dado que u1 reportó LUCES en B-004 y sigue ABIERTA
    Cuando u1 reporta CADENA en B-004 con la descripción "Cadena suelta al pedalear"
    Entonces la respuesta es 201

  Escenario: CA4 · Otro usuario puede reportar lo mismo (R3)
    Dado que u1 reportó LUCES en B-004 y sigue ABIERTA
    Cuando u2 reporta LUCES en B-004 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201
    # R3: "una incidencia suya sin resolver"

  Escenario: CA5 · Una incidencia en reparación sigue sin resolver (R3)
    Dado que u1 reportó LUCES en B-004 y está EN_REPARACION
    Cuando u1 repite LUCES en B-004 con la descripción "Sigue sin encender"
    Entonces recibe el error INCIDENCIA_DUPLICADA

  Escenario: CA6 · Una incidencia resuelta permite reportar de nuevo (R3)
    Dado que u1 reportó LUCES en B-004 y está RESUELTA
    Cuando u1 reporta LUCES en B-004 con la descripción "Vuelve a fallar la luz"
    Entonces la respuesta es 201 con estado ABIERTA
```

### [US-45] Limitar las incidencias por usuario y día
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R4

Como GESTOR quiero que cada usuario reporte como máximo 5 incidencias al día para evitar que se sature la cola con avisos masivos.

Pantalla: el formulario de US-40 muestra `LIMITE_INCIDENCIAS` con su mensaje.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Limitar las incidencias por usuario y día   # US-45 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · La quinta incidencia del día se admite (R4)
    Dado que u1 ya reportó 4 incidencias hoy en B-004, B-005, B-007 y B-008
    Cuando u1 reporta LUCES en B-009 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201

  Escenario: CA2 · La sexta incidencia del día se rechaza (R4)
    Dado que u1 ya reportó 5 incidencias hoy en B-004, B-005, B-007, B-008 y B-009
    Cuando u1 reporta LUCES en B-010 con la descripción "Luz trasera no enciende"
    Entonces recibe el error LIMITE_INCIDENCIAS
    Y B-010 no tiene ninguna incidencia

  Escenario: CA3 · Al día siguiente se puede volver a reportar (R4)
    Dado que u1 reportó 5 incidencias el martes 1-dic-2026
    Y que el reloj está fijado en el miércoles 2-dic-2026 a las 09:10
    Cuando u1 reporta LUCES en B-010 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201

  Escenario: CA4 · El límite es por usuario (R4)
    Dado que u1 ya reportó 5 incidencias hoy
    Cuando u2 reporta LUCES en B-010 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201

  Escenario: CA5 · Las incidencias ya resueltas también cuentan (R4)
    Dado que u1 ya reportó 5 incidencias hoy y las 5 están RESUELTAS
    Cuando u1 reporta LUCES en B-010 con la descripción "Luz trasera no enciende"
    Entonces recibe el error LIMITE_INCIDENCIAS
    # decisión 6 de la Puerta 1 de E4: cuentan todas las creadas ese día natural (Europe/Madrid)

  Escenario: CA6 · Una incidencia rechazada no cuenta (R4)
    Dado que u1 ya reportó 4 incidencias hoy y un reporte suyo fue rechazado por DESCRIPCION_INVALIDA
    Cuando u1 reporta LUCES en B-009 con la descripción "Luz trasera no enciende"
    Entonces la respuesta es 201
    # decisión 6: las rechazadas no se crean y no cuentan; 4 + 1 = 5

  Escenario: CA7 · Duplicada y límite a la vez: primero la duplicada (R3, R4)
    Dado que u1 ya reportó 5 incidencias hoy, una de ellas LUCES en B-004 sin resolver
    Cuando u1 repite LUCES en B-004 con la descripción "Sigue sin encender"
    Entonces recibe el error INCIDENCIA_DUPLICADA
    # decisión 6 y orden de la decisión 3
```

### [US-46] Consultar la cola de incidencias
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R8 (consultar la cola), R10

Como OPERARIO quiero ver las incidencias ordenadas por gravedad y antigüedad para saber qué arreglar primero.

Pantalla: «Cola del operario» en `apps/web` según el wireframe de la épica: una fila por incidencia con gravedad, vehículo, tipo, descripción, estado y botón «Tomar». Solo para el `OPERARIO`, en una ruta distinta del panel (decisión 16).

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar la cola de incidencias   # US-46 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Permisos (R8)   # Origen: ejemplo "Permisos"
    Cuando u1 consulta GET /incidencias
    Entonces recibe el error ROL_NO_AUTORIZADO

  Escenario: CA2 · El gestor tampoco ve la cola (R8)
    Cuando u5 consulta GET /incidencias
    Entonces recibe el error ROL_NO_AUTORIZADO
    # R8: "Solo el OPERARIO ve la cola"

  Escenario: CA3 · Cola de la semilla (R8)
    Cuando u4 consulta GET /incidencias?estado=ABIERTA
    Entonces recibe una sola incidencia: B-060, FRENOS, GRAVE, ABIERTA, "Freno trasero sin respuesta", reportada por u2 el 29-nov-2026

  Escenario: CA4 · La gravedad va antes que la antigüedad (R10)
    Dado que existe una incidencia LEVE de LUCES sobre B-004 creada el 28-nov-2026
    Cuando u4 consulta GET /incidencias?estado=ABIERTA
    Entonces la lista es B-060 y después B-004
    # 28-nov es anterior al 29-nov de B-060, pero GRAVE va primero

  Escenario: CA5 · Con la misma gravedad, por antigüedad (R10)
    Dado que existen dos incidencias LEVE ABIERTAS: B-004 creada el 28-nov-2026 y B-005 creada el 30-nov-2026
    Cuando u4 consulta GET /incidencias?estado=ABIERTA
    Entonces la lista es B-060, B-004 y B-005
    # decisión 7: la más antigua primero (creadaEn menor); en empate, por id

  Escenario: CA6 · Filtro por estado (R8)
    Dado que la incidencia de B-060 está EN_REPARACION y la de B-004 está ABIERTA
    Cuando u4 consulta GET /incidencias?estado=EN_REPARACION
    Entonces la lista contiene solo la de B-060

  Escenario: CA7 · Estado de filtro inválido (R8)
    Cuando u4 consulta GET /incidencias?estado=PENDIENTE
    Entonces recibe el error FILTRO_INVALIDO
    # decisión 9 de la Puerta 1 de E4 (422), como en GET /vehiculos

  Escenario: CA8 · Pantalla de la cola (R10)
    Dado que existen la incidencia de B-060 y una LEVE ABIERTA de LUCES sobre B-004 con "Luz trasera no enciende"
    Cuando u4 abre «Cola del operario»
    Entonces ve primero GRAVE B-060 Frenos «Freno trasero sin respuesta» ABIERTA [Tomar] y después LEVE B-004 Luces «Luz trasera no enciende» ABIERTA [Tomar]

  Escenario: CA9 · Sin filtro se devuelven todas (R8, R10)
    Dado que la incidencia de B-060 está EN_REPARACION y existen una LEVE ABIERTA sobre B-004 creada el 28-nov-2026 y una LEVE RESUELTA sobre B-005 creada el 27-nov-2026
    Cuando u4 consulta GET /incidencias
    Entonces la lista es B-060, B-005 y B-004
    # decisión 10: todas, con el mismo orden (gravedad y luego la más antigua: 27-nov antes que 28-nov)
```

### [US-47] Cambiar el estado de una incidencia
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R8 (cambiar el estado), R9

Como OPERARIO quiero tomar una incidencia y marcarla como resuelta siguiendo su ciclo de vida para que la cola refleje el trabajo real.

Pantalla: el botón «Tomar» de la cola pasa la incidencia a `EN_REPARACION` y muestra «Resolver»; los errores salen con su `code`.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Cambiar el estado de una incidencia   # US-47 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1
    # el estado se cambia con PATCH /api/incidencias/:id y { estado } (decisión 1)

  Escenario: CA1 · Salto (R9)   # Origen: ejemplo "Salto"
    Cuando u4 pasa la incidencia de B-060 de ABIERTA a RESUELTA
    Entonces recibe el error TRANSICION_INVALIDA
    Y la incidencia sigue ABIERTA y B-060 sigue AVERIADO

  Escenario: CA2 · Tomar la incidencia (R9)
    Cuando u4 pasa la incidencia de B-060 de ABIERTA a EN_REPARACION
    Entonces la incidencia queda EN_REPARACION y B-060 sigue AVERIADO

  Escenario: CA3 · Vuelta atrás (R9)
    Dado que la incidencia de B-060 está EN_REPARACION
    Cuando u4 la pasa a ABIERTA
    Entonces recibe el error TRANSICION_INVALIDA y sigue EN_REPARACION

  Escenario: CA4 · Una incidencia resuelta no se reabre (R9)
    Dado que la incidencia de B-060 está RESUELTA
    Cuando u4 la pasa a EN_REPARACION
    Entonces recibe el error TRANSICION_INVALIDA y sigue RESUELTA

  Escenario: CA5 · Mismo estado (R9)
    Cuando u4 pasa la incidencia de B-060 de ABIERTA a ABIERTA
    Entonces recibe el error TRANSICION_INVALIDA
    # decisión 11: el mismo estado no es un avance del ciclo

  Escenario: CA6 · Solo el operario cambia el estado (R8)
    Cuando u1 pasa la incidencia de B-060 de ABIERTA a EN_REPARACION
    Entonces recibe el error ROL_NO_AUTORIZADO
    Y la incidencia sigue ABIERTA
    # u5 (GESTOR) recibe el mismo error

  Escenario: CA7 · Incidencia inexistente (R8)
    Cuando u4 cambia el estado de una incidencia que no existe
    Entonces recibe el error INCIDENCIA_NO_ENCONTRADA
    # decisión 12 de la Puerta 1 de E4 (404); código de diseño que amplía el contrato

  Escenario: CA8 · Botones de la cola (R9)
    Dado que u4 ve la cola con la incidencia de B-060 ABIERTA
    Cuando u4 pulsa [Tomar]
    Entonces la fila pasa a EN_REPARACION y muestra [Resolver]
    Y si la API devuelve un error la pantalla muestra su code y lo lleva a la vista
```

### [US-48] Devolver el vehículo a disponible al resolver la incidencia
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** R11

Como OPERARIO quiero que al resolver la última avería grave el vehículo vuelva a estar disponible, y que el patinete salga cargado si resuelvo la batería, para no tener que hacerlo a mano.

Pantalla: al resolver, la fila sale de la cola abierta y la ficha de la estación muestra el vehículo `DISPONIBLE`.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Devolver el vehículo a disponible al resolver la incidencia   # US-48 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Resolver (R11)   # Origen: ejemplo "Resolver"
    Cuando u4 pasa la incidencia de B-060 a EN_REPARACION y luego a RESUELTA
    Entonces B-060 vuelve a DISPONIBLE en ST-08
    Y la incidencia queda RESUELTA con resueltaEn 09:10

  Escenario: CA2 · Si quedan graves sin resolver sigue averiado (R11)
    Dado que u1 reportó PINCHAZO en B-060 y sigue ABIERTA
    Cuando u4 resuelve la incidencia de FRENOS de B-060
    Entonces B-060 sigue AVERIADO
    Y al resolver también la de PINCHAZO B-060 vuelve a DISPONIBLE en ST-08

  Escenario: CA3 · Resolver una leve no libera el vehículo averiado (R11)
    Dado que u1 reportó LUCES en B-060 y sigue ABIERTA
    Cuando u4 resuelve la incidencia de LUCES de B-060
    Entonces B-060 sigue AVERIADO
    # la de FRENOS (GRAVE) sigue sin resolver

  Escenario: CA4 · Resolver una leve en un vehículo disponible no lo cambia (R11)
    Dado que u1 reportó LUCES en B-004
    Cuando u4 la resuelve
    Entonces B-004 sigue DISPONIBLE en ST-01

  Escenario: CA5 · Resolver la batería deja el patinete al 100 % (R11)
    Dado que u1 reportó BATERIA en P-018 y sigue ABIERTA
    Cuando u4 la pasa a EN_REPARACION y luego a RESUELTA
    Entonces la batería de P-018 pasa de 19 a 100 y P-018 sigue DISPONIBLE
    Y P-018 aparece con reservable verdadero y sin la marca «batería baja»
    # P-018 = 19 % < 20 en la semilla; 100 ≥ 20

  Escenario: CA6 · La batería se recarga aunque siga averiado (R11)
    Dado que P-002 tiene una incidencia FRENOS GRAVE ABIERTA y otra BATERIA
    Cuando u4 resuelve la de BATERIA
    Entonces la batería de P-002 pasa a 100 y P-002 sigue AVERIADO
    # P-002 = 96 % en la semilla (100 − 4 × 1); la avería grave sigue sin resolver

  Escenario: CA7 · Pantalla tras resolver (R11)
    Dado que u4 ve la cola con la incidencia de B-060
    Cuando u4 la resuelve
    Entonces la fila sale de la cola abierta
    Y la ficha de ST-08 muestra B-060 DISPONIBLE

  # Sin escenario (decisión 13 de la Puerta 1 de E4; lo resuelve la spec en la Puerta 2 con la opción más simple):
  # - resolver la última avería grave con el vehículo aún EN_USO
```

### [US-49] Consultar la disponibilidad de la flota en el panel
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** Panel · acceso `GESTOR`, Panel · disponibilidad de flota

Como GESTOR quiero ver de un vistazo qué parte de la flota está disponible para saber cómo está hoy.

Pantalla: «Panel de flota · hoy dd/mm» en `apps/web` según el wireframe de la épica, con los indicadores en una fila (solo para el `GESTOR`, en una ruta distinta de la cola del operario: decisión 16).

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar la disponibilidad de la flota en el panel   # US-49 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Panel semilla (Panel)   # Origen: ejemplo "Panel semilla"
    Cuando u5 consulta GET /panel con los datos semilla
    Entonces la disponibilidad es 100,0 % (79 de 79), hay 0 viajes, 0,00 € de ingresos y 1 incidencia abierta (1 GRAVE)
    Y el top 3 de estaciones está vacío

  Escenario: CA2 · Panel con viaje (Panel)   # Origen: ejemplo "Panel con viaje"
    Dado que u1 desbloquea B-001
    Cuando u5 consulta GET /panel
    Entonces la disponibilidad es 98,7 % (78 de 79) y hay 1 viaje hoy
    # 78 / 79 × 100 = 98,73 → 98,7

  Escenario: CA3 · Un usuario no gestor no ve el panel (Panel)
    Cuando u1 consulta GET /panel
    Entonces recibe el error ROL_NO_AUTORIZADO

  Escenario: CA4 · El operario tampoco (Panel)
    Cuando u4 consulta GET /panel
    Entonces recibe el error ROL_NO_AUTORIZADO

  Escenario: CA5 · Los vehículos averiados no cuentan en el denominador (Panel)
    Dado que u1 reportó PINCHAZO en B-003
    Cuando u5 consulta GET /panel
    Entonces la disponibilidad es 100,0 % (78 de 78)
    # AVERIADO = 2 (B-060, B-003); denominador 80 − 2 = 78; DISPONIBLE = 78; 78 / 78 × 100 = 100,0

  Escenario: CA6 · Un vehículo reservado no cuenta como disponible (Panel)
    Dado que u1 reservó P-002
    Cuando u5 consulta GET /panel
    Entonces la disponibilidad es 98,7 % (78 de 79)
    # 80 − 1 AVERIADO = 79; DISPONIBLE = 79 − 1 RESERVADO = 78; 78 / 79 × 100 = 98,73 → 98,7

  Escenario: CA7 · Pantalla del panel (Panel)
    Dado que u1 desbloqueó B-001
    Cuando u5 abre «Panel de flota»
    Entonces ve «Disponibilidad 98,7 %», «Viajes hoy 1», «Ingresos 0,00 €» e «Incidencias 1 (1 grave)»

  Escenario: CA8 · Flota sin vehículos no averiados (Panel)
    Dado que los 80 vehículos están AVERIADOS
    Cuando u5 consulta GET /panel
    Entonces la disponibilidad es 0,0 %
    # decisión 15: denominador 80 − 80 = 0 → 0,0 %; la API devuelve el número (0) y la pantalla lo formatea con coma
```

### [US-50] Consultar los viajes y los ingresos de hoy en el panel
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** Panel · viajes de hoy, Panel · ingresos de hoy

Como GESTOR quiero ver cuántos viajes y cuántos ingresos hay hoy para seguir la actividad del día.

Pantalla: los indicadores «Viajes hoy» e «Ingresos» del panel de US-49; los ingresos se muestran en euros con coma decimal.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar los viajes y los ingresos de hoy en el panel   # US-50 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1
    Y que ningún usuario tiene bono salvo u2 (BONO_PLUS)

  Escenario: CA1 · Un viaje finalizado cuenta como viaje y no cobra nada si es gratis (Panel)
    Dado que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-01 a las 09:40; son las 09:45
    Cuando u5 consulta GET /panel
    Entonces hay 1 viaje hoy y 0,00 € de ingresos
    # 30 min = bici gratis (US-31 CA1)

  Escenario: CA2 · Ingresos de un viaje con importe (Panel)
    Dado que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-01 a las 09:56; son las 10:00
    Cuando u5 consulta GET /panel
    Entonces hay 1 viaje hoy y 1,00 € de ingresos
    # 46 min: importeCent 100 (US-31 CA3), recargoCent 0

  Escenario: CA3 · Los ingresos suman el recargo (Panel)
    Dado que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-05 a las 13:30; son las 13:35
    Cuando u5 consulta GET /panel
    Entonces hay 1 viaje hoy y 11,00 € de ingresos
    # importeCent 600 + recargoCent 500 = 1100 cent (US-35 CA1)

  Escenario: CA4 · Un viaje en curso cuenta como viaje pero no como ingreso (Panel)
    Dado que u1 desbloqueó B-001 a las 09:10 y sigue en curso
    Cuando u5 consulta GET /panel
    Entonces hay 1 viaje hoy y 0,00 € de ingresos
    # solo suman los préstamos FINALIZADO

  Escenario: CA5 · Un viaje iniciado ayer no cuenta como viaje de hoy (Panel)
    Dado que u1 desbloqueó B-001 el lunes 30-nov-2026 a las 21:55 y lo devolvió en ST-01 el martes 1-dic-2026 a las 00:05
    Cuando u5 consulta GET /panel
    Entonces hay 0 viajes hoy y 3,50 € de ingresos
    # inicio el 30-nov: no es de hoy; fin el 1-dic: sus ingresos sí; 130 min → importeCent 350 (US-34 CA4)

  Escenario: CA6 · Un viaje de ayer no suma nada hoy (Panel)
    Dado que u1 desbloqueó B-001 el lunes 30-nov-2026 a las 10:00 y lo devolvió en ST-01 a las 10:46
    Cuando u5 consulta GET /panel
    Entonces hay 0 viajes hoy y 0,00 € de ingresos

  Escenario: CA7 · Varios viajes de usuarios distintos (Panel)
    Dado que u1 desbloqueó B-001 a las 09:10 y lo devolvió en ST-01 a las 09:56
    Y que u2 desbloqueó B-002 a las 09:10 y lo devolvió en ST-01 a las 10:40; son las 10:45
    Cuando u5 consulta GET /panel
    Entonces hay 2 viajes hoy y 2,00 € de ingresos
    # u1: 1,00 € (46 min); u2 con BONO_PLUS: 1,00 € (90 min, US-32 CA1); 100 + 100 = 200 cent
```

### [US-51] Consultar las incidencias abiertas en el panel
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** Panel · incidencias abiertas

Como GESTOR quiero ver cuántas incidencias hay sin resolver y cuántas son graves para saber si la flota necesita mantenimiento.

Pantalla: el indicador «Incidencias n (m grave)» del panel de US-49.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar las incidencias abiertas en el panel   # US-51 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Semilla (Panel)
    Cuando u5 consulta GET /panel
    Entonces hay 1 incidencia abierta: 1 GRAVE y 0 LEVE

  Escenario: CA2 · Una leve se suma al desglose (Panel)
    Dado que u1 reportó LUCES en B-004
    Cuando u5 consulta GET /panel
    Entonces hay 2 incidencias abiertas: 1 GRAVE y 1 LEVE

  Escenario: CA3 · Una grave se suma al desglose (Panel)
    Dado que u1 reportó PINCHAZO en B-003
    Cuando u5 consulta GET /panel
    Entonces hay 2 incidencias abiertas: 2 GRAVE y 0 LEVE

  Escenario: CA4 · En reparación sigue abierta (Panel)
    Dado que u4 pasó la incidencia de B-060 a EN_REPARACION
    Cuando u5 consulta GET /panel
    Entonces hay 1 incidencia abierta: 1 GRAVE y 0 LEVE

  Escenario: CA5 · Una resuelta no cuenta (Panel)
    Dado que u4 resolvió la incidencia de B-060
    Cuando u5 consulta GET /panel
    Entonces hay 0 incidencias abiertas: 0 GRAVE y 0 LEVE

  Escenario: CA6 · Pantalla del panel (Panel)
    Dado que u1 reportó LUCES en B-004
    Cuando u5 abre «Panel de flota»
    Entonces ve «Incidencias 2 (1 grave)»
```

### [US-52] Consultar las estaciones con más salidas en el panel
Parte de la épica E4 (`docs/epicas/E4.md`)
**Reglas que cubre:** Panel · top 3 estaciones

Como GESTOR quiero ver las 3 estaciones con más salidas de la última semana para saber dónde hay más demanda.

Pantalla: la línea «Top salidas (7 d)» del panel de US-49 con el id y el nombre de cada estación.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar las estaciones con más salidas en el panel   # US-52 · Épica E4

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Orden y límite de 3 (Panel)
    Dado que en los últimos 7 días hubo salidas desde ST-01 (4), ST-06 (3), ST-03 (2) y ST-02 (1)
    Cuando u5 consulta GET /panel
    Entonces el top 3 es ST-01 con 4 salidas, ST-06 con 3 y ST-03 con 2
    Y ST-02 no aparece

  Escenario: CA2 · Las salidas antiguas no cuentan (Panel)
    Dado que hubo 5 salidas desde ST-04 el 20-nov-2026 y 1 desde ST-01 el 30-nov-2026
    Cuando u5 consulta GET /panel
    Entonces el top 3 es solo ST-01 con 1 salida
    # 20-nov queda a 11 días: fuera de los últimos 7

  Escenario: CA3 · Menos de 3 estaciones (Panel)
    Dado que solo hubo salidas desde ST-01 (2) y ST-06 (1) en los últimos 7 días
    Cuando u5 consulta GET /panel
    Entonces el top 3 tiene 2 estaciones: ST-01 y ST-06

  Escenario: CA4 · Cuenta la estación de origen (Panel)
    Dado que u1 salió de ST-01 y devolvió en ST-05 hace 2 días
    Cuando u5 consulta GET /panel
    Entonces el top 3 es solo ST-01 con 1 salida

  Escenario: CA5 · Un préstamo en curso cuenta como salida (Panel)
    Dado que u1 desbloquea B-001 en ST-01 a las 09:10
    Cuando u5 consulta GET /panel
    Entonces el top 3 es solo ST-01 con 1 salida

  Escenario: CA6 · Empate en el tercer puesto (Panel)
    Dado que hubo salidas desde ST-01 (4), ST-06 (3), ST-03 (2) y ST-02 (2)
    Cuando u5 consulta GET /panel
    Entonces el top 3 es ST-01, ST-06 y ST-02
    # decisión 14: a igual número de salidas, id de estación ascendente; ST-02 < ST-03

  Escenario: CA7 · Pantalla del top (Panel)
    Dado que en los últimos 7 días hubo salidas desde ST-01 (3), ST-06 (2) y ST-03 (1)
    Cuando u5 abre «Panel de flota»
    Entonces ve «Top salidas (7 d): ST-01 Ágora · ST-06 Área Deportiva · ST-03 ETSINF»
    # nombres de la semilla de E1; el wireframe de la épica es orientativo

  Escenario: CA8 · Una salida justo a 7 días no cuenta (Panel)
    Dado que hubo 1 salida desde ST-04 el 24-nov-2026 a las 09:10 y 1 desde ST-01 el 24-nov-2026 a las 09:11
    Cuando u5 consulta GET /panel
    Entonces el top 3 es solo ST-01 con 1 salida
    # decisión 14: ventana móvil estrictamente posterior a ahora − 7 días = 24-nov-2026 09:10
```

---

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| Tabla de gravedad | `FRENOS`/`PINCHAZO` = `GRAVE`; `BATERIA`/`LUCES`/`CADENA`/`OTRO` = `LEVE` | US-40 |
| R1 | Descripción obligatoria de 5 a 200 caracteres, recortada antes de contar (`DESCRIPCION_INVALIDA`) | US-41 |
| R2 | `BATERIA` solo en patinetes (`TIPO_NO_APLICABLE`) | US-40 |
| R3 | Sin duplicar tipo y vehículo con una incidencia propia sin resolver (`INCIDENCIA_DUPLICADA`) | US-44, US-45 |
| R4 | Máximo 5 incidencias por usuario y día, resueltas incluidas (`LIMITE_INCIDENCIAS`) | US-45 |
| R5 | `GRAVE` averia el vehículo; cancela la reserva; en uso, `AVERIADO` al devolver | US-42, US-43 |
| R6 | `LEVE` no cambia el estado | US-42 |
| R7 | Titular con `GRAVE` sobre el vehículo del préstamo `EN_CURSO`: `importeCent` 0 y `recargoCent` 0; `excedido` sigue la regla de E2 | US-43 |
| R8 | Solo el `OPERARIO` ve la cola y cambia el estado (`ROL_NO_AUTORIZADO`) | US-46, US-47 |
| R9 | Ciclo `ABIERTA` → `EN_REPARACION` → `RESUELTA` (`TRANSICION_INVALIDA`) | US-47 |
| R10 | Cola por gravedad y luego antigüedad | US-46 |
| R11 | Al resolver: vehículo a `DISPONIBLE` si no quedan graves; batería a 100 % | US-48 |
| Panel · acceso | `GET /panel` solo `GESTOR` (`ROL_NO_AUTORIZADO`) | US-49 |
| Panel · disponibilidad | `DISPONIBLE` ÷ (totales − `AVERIADO`) × 100, 1 decimal | US-49 |
| Panel · viajes de hoy | Préstamos con `inicio` en el día natural | US-50 |
| Panel · ingresos de hoy | `importeCent` + `recargoCent` de `FINALIZADO` con `fin` hoy | US-50 |
| Panel · incidencias abiertas | `ABIERTA` + `EN_REPARACION`, desglose `GRAVE`/`LEVE` | US-51 |
| Panel · top 3 | Estaciones con más salidas en 7 días | US-52 |

Reglas: 18/18 con historia propia (11 reglas R1 a R11, la tabla de gravedad y 6 reglas del panel).

#### Trazabilidad de los ejemplos de la épica (11 filas)

| Caso | Historia y escenario |
|---|---|
| Grave | US-42 CA1 |
| Leve | US-42 CA2 |
| Corta | US-41 CA1 |
| Batería en bici | US-40 CA1 |
| Duplicada | US-44 CA1 |
| En marcha | US-43 CA1 |
| Permisos | US-46 CA1 |
| Salto | US-47 CA1 |
| Resolver | US-48 CA1 |
| Panel semilla | US-49 CA1 |
| Panel con viaje | US-49 CA2 |

Filas de ejemplo cubiertas: 11/11. Los ejemplos llevan los primeros números `CA` de su historia; los escenarios de reglas sin ejemplo van después.

Casos sin escenario por decisión 13 de la Puerta 1 (los resuelve la spec en la Puerta 2): avería grave sobre un vehículo `FUERA_DE_ESTACION` (US-42) y resolver la última grave con el vehículo aún `EN_USO` (US-48).

### Preguntas abiertas
Ninguna. Las 16 dudas del análisis quedaron resueltas en la Puerta 1 de E4 (decisiones 1 a 17 de `.claude/memory/decisiones.md`). Los dos casos sin escenario de la decisión 13 los resuelve la spec en la Puerta 2.
