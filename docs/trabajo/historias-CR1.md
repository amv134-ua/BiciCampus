# Historias del cambio de requisitos CR1 · Zonas y devolución libre

Cambio: CR1 (`docs/epicas/CR1.md`). Parte de las épicas E1, E2 y E3. Las historias existentes (US-1 a US-5, `docs/trabajo/historias-E1.md`) no se renumeran. Las nuevas continúan en US-6 y llegan hasta US-11.
Decisiones de la Puerta 1 de E1 aplicadas (`.claude/memory/decisiones.md`).

> **Estado: Puerta 1 de CR1 aprobada el 2-dic-2026** (registro en `.claude/memory/decisiones.md`, sección "Puerta 1 · CR1"). Las líneas marcadas `# PROPUESTA (decisión n)` se conservan como trazabilidad: corresponden a las 11 decisiones aprobadas (ver "Decisiones aprobadas" al final). Los marcadores de duda originales se han retirado porque sus preguntas quedan resueltas. Los estados HTTP no se escriben en los criterios (skill `gherkin`, regla 5): van a la spec y a `decisiones.md`.

> **Excepción de numeración aprobada en la Puerta 1 de CR1.** La skill `gherkin` (regla 3) pide numeración `CA` consecutiva, sin huecos. En US-8 se rompe a propósito: los escenarios movidos a US-11 dejan su hueco (CA2, CA3, CA5, CA10, CA11, CA12 y CA13) y los que se quedan (CA1, CA4, CA6, CA7, CA8, CA9) conservan su número para no renumerar ni reutilizar identificadores. En el lugar de cada escenario movido hay un comentario `# CAx pasa a US-11 CAy (no se reutiliza el número)`. Es una excepción expresa a la regla 3 de la skill `gherkin`, aprobada para conservar los identificadores originales y su trazabilidad; los tests de US-8 se nombran con esos números (`it('[US-8] CA4 …')`).

## Impacto

| Historia | Acción | Cambio |
|---|---|---|
| US-1 | Modifica | CA1 a CA7 no cambian. Se añade CA8: un patinete `FUERA_DE_ESTACION` no ocupa dock ni cuenta como disponible (C4; E1 R2, R3). E1 R2 deja de contar como "presentes" a los `FUERA_DE_ESTACION`. |
| US-3 | Modifica | CA1 a CA6 no cambian. Se añaden CA7 (filtro `estado=FUERA_DE_ESTACION`, con `zonaId` y `zonaNombre`), CA8 (`soloDisponibles` excluye al `FUERA_DE_ESTACION`), CA9 (filtro `estado` con otro valor) y CA10 (`zonaId` y `zonaNombre` nulos fuera de zona) (C8; E1 R5). El filtro `estado` se suma a los de E1 R5 (combinables con Y). |
| US-5 | Modifica | CA1 a CA6 no cambian. Se añade CA7: `estado` inválido (C8; E1 R5). El código es `FILTRO_INVALIDO` (decisión 8). |
| US-2 | Sin cambio | La ficha solo muestra vehículos presentes en la estación. Los `FUERA_DE_ESTACION` no están en ninguna. |
| US-4 | Sin cambio | La batería baja no depende del estado. |
| US-6 | Nueva | Crear una zona y consultarlas (C1). |
| US-7 | Nueva | Devolver un patinete en una zona libre, con recargo de 1,00 € separado del importe (C2, C4, C5). |
| US-8 | Nueva | Rechazar la devolución libre: prohibida, bici, zona inexistente, petición con zona y estación a la vez o sin ninguna, otro titular y orden de validación (C2, C3). Tiene 6 escenarios (CA1, CA4, CA6 a CA9); el control del límite de C6 pasó a US-11 y sus números no se reutilizan. |
| US-9 | Nueva | Recoger un vehículo fuera de estación (C7), solo si está `FUERA_DE_ESTACION`. |
| US-10 | Nueva | Impedir reservar y desbloquear un vehículo fuera de estación (C4; E2 R2). |
| US-11 | Nueva | Limitar a 3 las devoluciones libres por usuario en 168 h: cuarta rechazada, tercera permitida, ventana móvil y orden frente a la zona prohibida (C6). Escenarios movidos desde US-8. |
| (ninguna) | Retira | Ninguna historia queda obsoleta. |

**Tests que dejan de ser válidos:** ninguno de US-1 a US-5. Sus escenarios parten de la semilla de E1, que no contiene vehículos `FUERA_DE_ESTACION`. Sí hay que ampliar la spec de E1: enum `estado` con `FUERA_DE_ESTACION`, campo `zonaId` en `Vehiculo`, R2, R3 y R5.

**Reglas de E2 y E3 afectadas** (aún sin historias; `historias-E2.md` y `historias-E3.md` deberán incorporarlas al generarse):
- E2 R2 (estado del vehículo): `FUERA_DE_ESTACION` no es reservable ni desbloqueable. Cubierto por US-10.
- E2 R8 y R9 (estación operativa y con dock): también se aplican a la recogida del operario. Cubierto por US-9.
- E2 R10 (efecto de devolver): devolver con `zonaId` deja el vehículo `FUERA_DE_ESTACION` y no `DISPONIBLE`. Cubierto por US-7. La máquina de estados de E2 gana la transición `EN_USO` → `FUERA_DE_ESTACION` → `DISPONIBLE` (recoger).
- E3 R3 y R4 (tope y recargos): el recargo de 1,00 € no se descuenta con el bono ni cuenta para el tope. Cubierto por US-7. El campo `recargoCent` deja de valer solo 0 o 500.

---

### [US-1] Listar las estaciones con su disponibilidad (modifica: se añade CA8)
Parte de la épica E1 (`docs/epicas/E1.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C4 (E1 R2, R3)

Escenario a añadir a la historia existente. Los CA1 a CA7 siguen igual.

```gherkin
# language: es
Característica: Listar las estaciones con su disponibilidad   # US-1 · Épica E1 · Cambio CR1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA8 · Un patinete fuera de estación no ocupa dock ni es disponible (C4)   # Origen: CR1 ejemplo "Devolución en Z-01"
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Cuando se consulta GET /estaciones
    Entonces ST-06 tiene 2 patinetes disponibles y 4 docks libres
    # patinetes ST-06 = 3 − 1 (P-017) = 2; presentes = 10 bicis + 2 patinetes = 12; docksLibres = 16 − 12 = 4
```

### [US-3] Buscar vehículos con filtros combinables (modifica: se añaden CA7, CA8 y CA9)
Parte de la épica E1 (`docs/epicas/E1.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C4, C8 (E1 R5)

Escenarios a añadir a la historia existente. Los CA1 a CA6 siguen igual.

```gherkin
# language: es
Característica: Buscar vehículos con filtros combinables   # US-3 · Épica E1 · Cambio CR1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA7 · Filtrar por estado FUERA_DE_ESTACION (C8)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Cuando se consulta GET /vehiculos?estado=FUERA_DE_ESTACION
    Entonces la respuesta es 200 y se devuelve solo P-017
    Y P-017 aparece con estado FUERA_DE_ESTACION, zonaId Z-01 y estacionId null
    Y P-017 aparece con zonaNombre "Explanada del Ágora"   # PROPUESTA (decisión 9): zonaId y zonaNombre

  Escenario: CA8 · Solo disponibles excluye al vehículo fuera de estación (C4)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Cuando se consulta GET /vehiculos?soloDisponibles=true
    Entonces se devuelven 78 vehículos y ni B-060 ni P-017 aparecen
    # 80 vehículos − 1 AVERIADO (B-060) − 1 FUERA_DE_ESTACION (P-017) = 78

  Escenario: CA9 · Filtrar por otro estado (C8)
    Cuando se consulta GET /vehiculos?estado=AVERIADO
    Entonces la respuesta es 200 y se devuelve solo B-060
    # B-060 es el único AVERIADO de la semilla

  Escenario: CA10 · Un vehículo en estación no tiene zona (C8)   # PROPUESTA (decisión 9)
    Cuando se consulta GET /vehiculos?tipo=BICI&estacionId=ST-01
    Entonces la respuesta es 200 y B-001 aparece con zonaId null y zonaNombre null
    # los vehículos que no están FUERA_DE_ESTACION no tienen zona
```

### [US-5] Tratar los casos límite de la búsqueda de vehículos (modifica: se añade CA7)
Parte de la épica E1 (`docs/epicas/E1.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C8 (E1 R5)

Escenario a añadir a la historia existente. Los CA1 a CA6 siguen igual.

```gherkin
# language: es
Característica: Tratar los casos límite de la búsqueda de vehículos   # US-5 · Épica E1 · Cambio CR1

  Antecedentes:
    Dado el estado semilla de E1

  Escenario: CA7 · Estado inválido (C8)
    Cuando se consulta GET /vehiculos?estado=ROTO
    Entonces se recibe un error de filtro inválido
    # PROPUESTA (decisión 8): el código es FILTRO_INVALIDO; estados válidos DISPONIBLE, RESERVADO, EN_USO, AVERIADO y FUERA_DE_ESTACION
```

### [US-6] Crear una zona de devolución
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C1

Como GESTOR quiero crear y consultar zonas libres o prohibidas para delimitar dónde se pueden devolver los patinetes.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Crear una zona de devolución   # US-6 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Zonas semilla (C1)
    Cuando se consulta GET /zonas   # PROPUESTA (decisión 1): GET /zonas
    Entonces existen Z-01 Explanada del Ágora (LIBRE), Z-02 Paseo peatonal del Rectorado (PROHIBIDA) y Z-03 Aparcamiento ETSID (LIBRE)

  Escenario: CA2 · El GESTOR crea una zona (C1)
    Cuando u5 (GESTOR) crea una zona con nombre y tipo LIBRE con POST /zonas   # PROPUESTA (decisión 1): POST /zonas con { nombre, tipo }
    Entonces la zona se crea con un id generado por el mecanismo de ids del proyecto y tipo LIBRE
    # PROPUESTA (decisión 1): el id no se fija (no se impone Z-04); lo genera el mecanismo de ids del proyecto

  Escenario: CA3 · Otro rol no puede crear zonas (C1)
    Cuando u1 (USUARIO) intenta crear una zona
    Entonces recibe el error ROL_NO_AUTORIZADO
    Y u4 (OPERARIO) recibe el mismo error

  Escenario: CA4 · La zona creada aparece al consultar las zonas (C1)   # PROPUESTA (decisión 1)
    Dado que u5 (GESTOR) ha creado una zona de nombre "Zona de prueba" y tipo LIBRE
    Cuando se consulta GET /zonas
    Entonces la respuesta incluye las tres zonas semilla y "Zona de prueba" con tipo LIBRE
    # 3 zonas semilla + 1 creada = 4 zonas
```

### [US-7] Devolver un patinete en una zona libre
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C2, C4, C5 (E2 R10; E3 R3, R4)

Como USUARIO quiero devolver un patinete en una zona libre para no depender de que haya un dock libre en la estación.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Devolver un patinete en una zona libre   # US-7 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:50
    Y el estado semilla de E1

  Escenario: CA1 · Devolución libre en Z-01 (C2, C4, C5)   # Origen: ejemplo "u1 devuelve en Z-01"
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo indicando la zona Z-01
    Entonces la respuesta es 200 y P-017 queda FUERA_DE_ESTACION en Z-01
    Y la respuesta indica importeCent 200, recargoCent 100 y totalCent 300   # PROPUESTA: importe y recargo en campos distintos
    Y el importe es 2,00 € y el recargo 1,00 €, con un total de 3,00 €
    Y el préstamo queda FINALIZADO con estacionDestinoId nulo y zonaDestinoId Z-01   # PROPUESTA (decisión 10): exclusión mutua
    Y la batería de P-017 es 17 %
    # importe = 0,50 + 10 × 0,15 = 2,00 €; recargoCent = 100; total = 300 céntimos
    # batería = 20 − ⌊10 / 3⌋ = 17
    # decisión 10 (devuelto en zona): zonaDestinoId con valor y estacionDestinoId nulo; ver la tabla "Estados del préstamo respecto al destino"

  Escenario: CA2 · Bici en zona libre (C2)   # Origen: ejemplo "B-001 en Z-01"
    Dado que u1 tiene B-001 EN_USO
    Cuando u1 devuelve el préstamo indicando la zona Z-01
    Entonces recibe el error DEVOLUCION_LIBRE_NO_PERMITIDA
    Y el préstamo sigue en curso
    Y B-001 sigue EN_USO   # PROPUESTA (decisión 6): un rechazo deja intactos el préstamo y el vehículo

  Escenario: CA3 · Devolución libre con BONO_PLUS (C5)   # Origen: ejemplo "u2 en Z-03"
    Dado que u2 (BONO_PLUS) tiene un patinete EN_USO desde las 09:40
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces la respuesta indica importeCent 100, recargoCent 100 y totalCent 200   # PROPUESTA: importe y recargo en campos distintos
    Y el importe es 1,00 € y el recargo 1,00 €, con un total de 2,00 €
    # importe = 2,00 € × 50 % = 1,00 € (0,50 + 10 × 0,15 = 2,00 €); recargo = 1,00 € sin descuento

  Escenario: CA4 · El recargo no cuenta para el tope diario (C5)
    Dado que u1 ya ha pagado 6,00 € hoy y tiene un patinete EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo indicando la zona Z-01
    Entonces la respuesta indica importeCent 0, recargoCent 100 y totalCent 100   # PROPUESTA: importe y recargo en campos distintos
    Y el importe es 0,00 € y el recargo 1,00 €, con un total de 1,00 €
    # tope diario 6,00 € ya alcanzado: importe = 0; el recargo se suma después y no cuenta para el tope (E3 R3)

  Escenario: CA5 · Devolución libre de un préstamo excedido (C5; E3 R4)   # PROPUESTA (decisión 4)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 13:30
    Y que u1 tiene P-017 EN_USO desde las 09:10 y no tiene otros cargos hoy
    Cuando u1 devuelve el préstamo indicando la zona Z-01
    Entonces la respuesta indica importeCent 600, recargoCent 600 y totalCent 1200
    Y el importe es 6,00 € y el recargo 6,00 €, con un total de 12,00 €
    # 4 h 20 min = 260 min; tarifa 0,50 + 260 × 0,15 = 39,50 €, limitada por el tope diario (E3 R3) a 6,00 €
    # recargoCent = 500 (exceso, E3 R4) + 100 (devolución libre, C5) = 600; el recargo no cuenta para el tope
    # total = 600 + 600 = 1200 céntimos
```

### [US-8] Rechazar la devolución libre no permitida
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C2, C3 (E2 R7, R10) y el orden de validación al devolver (tramos de petición, titular, tipo de vehículo y zona). El control de C6 (límite de devoluciones libres) está en US-11.
Orden aprobado (decisión 3): validación de la petición (exactamente uno de `zonaId` o `estacionId`) → `NO_ES_TITULAR` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_NO_ENCONTRADA` → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA`. Respeta el orden del CR1 e inserta `ZONA_NO_ENCONTRADA`. El último tramo (`DEVOLUCION_LIBRE_BLOQUEADA`) se verifica en US-11.
Tamaño: 6 escenarios (CA1, CA4, CA6, CA7, CA8 y CA9). Los escenarios del cómputo de las devoluciones libres previas (antes CA2, CA3, CA5, CA10 a CA13) pasaron a US-11; sus números no se reutilizan ni se desplazan (excepción de numeración aprobada: ver la nota al principio del documento).

Como USUARIO quiero recibir un error claro cuando mi devolución libre no es válida para saber qué debo corregir sin perder mi préstamo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Rechazar la devolución libre no permitida   # US-8 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:50
    Y el estado semilla de E1

  Escenario: CA1 · Zona prohibida (C3)   # Origen: ejemplo "u1 en Z-02"
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo indicando la zona Z-02
    Entonces recibe el error ZONA_PROHIBIDA
    Y P-017 sigue EN_USO y el préstamo sigue en curso con estacionDestinoId nulo y zonaDestinoId nulo   # PROPUESTA (decisión 10): un rechazo no fija ningún destino
    # decisión 10: "devuelto en estación" (estacionDestinoId con valor y zonaDestinoId nulo) es un caso de E2 y no tiene criterio aquí

  # CA2 pasa a US-11 CA1 (no se reutiliza el número)

  # CA3 pasa a US-11 CA2 (no se reutiliza el número)

  Escenario: CA4 · Bici en zona prohibida: manda la restricción de tipo (orden de validación)
    Dado que u1 tiene B-001 EN_USO
    Cuando u1 devuelve el préstamo indicando la zona Z-02
    Entonces recibe el error DEVOLUCION_LIBRE_NO_PERMITIDA
    Y el préstamo sigue en curso y B-001 sigue EN_USO   # PROPUESTA (decisión 6)
    # DEVOLUCION_LIBRE_NO_PERMITIDA va antes que ZONA_PROHIBIDA

  # CA5 pasa a US-11 CA3 (no se reutiliza el número)

  Escenario: CA6 · Otro titular en una devolución libre (orden de validación)
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u2 devuelve el préstamo de u1 indicando la zona Z-02
    Entonces recibe el error NO_ES_TITULAR
    Y el préstamo de u1 sigue en curso y P-017 sigue EN_USO   # PROPUESTA (decisión 6)
    # NO_ES_TITULAR va antes que todas las demás

  Escenario: CA7 · Zona inexistente (decisión 3)   # PROPUESTA (decisión 3)
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo indicando la zona Z-99
    Entonces recibe el error ZONA_NO_ENCONTRADA
    Y el préstamo sigue en curso y P-017 sigue EN_USO
    # estado HTTP 404 aprobado como decisión de diseño (precedente ESTACION_NO_ENCONTRADA); va a la spec y a decisiones.md, no al criterio
    # orden: DEVOLUCION_LIBRE_NO_PERMITIDA → ZONA_NO_ENCONTRADA → ZONA_PROHIBIDA (la zona debe existir para saber su tipo)

  Escenario: CA8 · Zona y estación a la vez (decisión 3)   # PROPUESTA (decisión 3)
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo indicando a la vez la zona Z-01 y la estación ST-02
    Entonces recibe un error de validación de la petición
    Y el préstamo sigue en curso y P-017 sigue EN_USO
    # exactamente uno de zonaId o estacionId; sin código de épica: error de validación de la entrada (zod)

  Escenario: CA9 · Ni zona ni estación (decisión 3)   # PROPUESTA (decisión 3)
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo sin indicar zona ni estación
    Entonces recibe un error de validación de la petición
    Y el préstamo sigue en curso y P-017 sigue EN_USO
    # mismo error de validación que CA8

  # CA10 pasa a US-11 CA4 (no se reutiliza el número)

  # CA11 pasa a US-11 CA5 (no se reutiliza el número)

  # CA12 pasa a US-11 CA6 (no se reutiliza el número)

  # CA13 pasa a US-11 CA7 (no se reutiliza el número)
```

### [US-9] Recoger un vehículo fuera de estación
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C7 (E2 R8, R9)

Como OPERARIO quiero recoger un vehículo que está fuera de estación para devolverlo a una estación y que vuelva a estar disponible.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Recoger un vehículo fuera de estación   # US-9 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:50
    Y el estado semilla de E1

  Escenario: CA1 · Recogida hacia ST-02 (C7)   # Origen: ejemplo "u4 recoge P-017"
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01 con batería 17 %
    Cuando u4 recoge P-017 con POST /vehiculos/P-017/recoger indicando ST-02
    Entonces P-017 queda DISPONIBLE en ST-02
    Y P-017 sigue con reservable = false y la marca "batería baja"
    # 17 < 20 (E1 R6 y E2 R5): aunque DISPONIBLE, no es reservable

  Escenario: CA2 · Otro rol no puede recoger (C7)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Cuando u1 (USUARIO) recoge P-017 indicando ST-02
    Entonces recibe el error ROL_NO_AUTORIZADO

  Escenario: CA3 · Estación llena (C7; E2 R9)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Y que ST-07 tiene 12 vehículos presentes
    Cuando u4 recoge P-017 indicando ST-07
    Entonces recibe el error ESTACION_LLENA
    Y P-017 sigue FUERA_DE_ESTACION en Z-01
    # capacidad ST-07 = 12; docksLibres = 12 − 12 = 0

  Escenario: CA4 · Estación no operativa (C7; E2 R8)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Cuando u4 recoge P-017 indicando ST-09
    Entonces recibe el error ESTACION_NO_OPERATIVA
    # ST-09 tiene activa = false; el CR indica que aplican E2 R8–R9 sobre la estación

  Escenario: CA5 · Recoger un vehículo que no está fuera de estación (C7)   # PROPUESTA (decisión 7)
    Dado que B-001 está DISPONIBLE en ST-01
    Cuando u4 recoge B-001 con POST /vehiculos/B-001/recoger indicando ST-02
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y B-001 sigue DISPONIBLE en ST-01
    # solo se recogen vehículos FUERA_DE_ESTACION
    # orden de validación de recoger: ROL_NO_AUTORIZADO → VEHICULO_NO_DISPONIBLE → ESTACION_NO_OPERATIVA → ESTACION_LLENA
```

### [US-10] Impedir reservar un vehículo fuera de estación
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C4 (E2 R2)

Como USUARIO quiero que un patinete dejado fuera de estación no se pueda reservar ni desbloquear para no perder el tiempo con uno que no está a mi alcance.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Impedir reservar un vehículo fuera de estación   # US-10 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:55
    Y el estado semilla de E1
    Y que P-017 está FUERA_DE_ESTACION en la zona Z-01

  Escenario: CA1 · Reservar (C4)
    Cuando u2 reserva P-017
    Entonces recibe el error VEHICULO_NO_DISPONIBLE

  Escenario: CA2 · Desbloquear (C4)
    Cuando u2 desbloquea P-017
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
```

### [US-11] Limitar las devoluciones libres por usuario
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C6 (E2 R10)
Identificador: US-11 por numeración global continua (el último existente es US-10 y `docs/trabajo/historias-CR2.md` no existe); si CR2 generase historias antes de aprobar esta, habría que revisar el número.
Rol: USUARIO, porque es quien devuelve el patinete y quien recibe el bloqueo; el límite es fijo (C6) y no lo gestiona ningún otro rol.
Depende de: US-7 (devolución libre aceptada, que es lo que se cuenta) y del orden de validación de US-8 (`ZONA_PROHIBIDA` va antes que `DEVOLUCION_LIBRE_BLOQUEADA`).
Tamaño: 7 escenarios, todos del mismo bloque de reglas (C6); ligeramente por encima de la señal de alarma de ~6, aceptado porque los casos límite de la ventana no se pueden separar sin perder cobertura.
Origen: los escenarios proceden de US-8 (CA2, CA3, CA5, CA10 a CA13). Ventana aprobada (decisión 5): una devolución anterior cuenta si su instante de finalización es estrictamente posterior al límite (ahora − 168 horas).

Como USUARIO quiero que se me avise cuando he agotado mis 3 devoluciones libres en las últimas 168 horas para saber que debo devolver en una estación sin perder mi préstamo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Limitar las devoluciones libres por usuario   # US-11 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:50
    Y el estado semilla de E1

  Escenario: CA1 · Cuarta devolución libre en las últimas 168 horas (C6)   # Origen: ejemplo "u2 cuarta devolución"
    # Origen: antes US-8 CA2
    Dado que u2 ya hizo 3 devoluciones libres aceptadas dentro de las últimas 168 horas
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces recibe el error DEVOLUCION_LIBRE_BLOQUEADA
    Y el préstamo de u2 sigue en curso y el patinete sigue EN_USO   # PROPUESTA (decisión 6)
    # PROPUESTA (decisión 5): ventana = últimas 168 h hasta el reloj (desde el 24-nov a las 09:50); el escenario fija las tres anteriores:
    #   las 3 devoluciones libres aceptadas de u2 son del 30-nov 10:00, 28-nov 18:00 y 26-nov 09:00, todas posteriores al 24-nov 09:50
    #   una devolución anterior cuenta si su instante de finalización es estrictamente posterior al límite (ahora − 168 horas)

  Escenario: CA2 · Tercera devolución libre en las últimas 168 horas (C6)
    # Origen: antes US-8 CA3
    Dado que u2 ya hizo 2 devoluciones libres dentro de las últimas 168 horas
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces la respuesta es 200 y el patinete queda FUERA_DE_ESTACION en Z-03
    # máximo 3 en las últimas 168 horas: con 2 previas, la actual es la tercera y se permite
    # PROPUESTA (decisión 5): las 2 previas son del 30-nov 10:00 y 28-nov 18:00, dentro de las 168 h

  Escenario: CA3 · Zona prohibida con el cupo agotado (orden de validación)
    # Origen: antes US-8 CA5
    Dado que u2 ya hizo 3 devoluciones libres dentro de las últimas 168 horas
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-02
    Entonces recibe el error ZONA_PROHIBIDA
    Y el préstamo de u2 sigue en curso y el patinete sigue EN_USO   # PROPUESTA (decisión 6)
    # ZONA_PROHIBIDA va antes que DEVOLUCION_LIBRE_BLOQUEADA

  Escenario: CA4 · Una devolución libre anterior fuera de las 168 h no cuenta (C6)   # PROPUESTA (decisión 5)
    # Origen: antes US-8 CA10
    Dado que u2 hizo 3 devoluciones libres aceptadas: el 30-nov a las 10:00, el 28-nov a las 18:00 y el 23-nov a las 09:00
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces la respuesta es 200 y el patinete queda FUERA_DE_ESTACION en Z-03
    # 1-dic 09:50 − 168 h = 24-nov 09:50; la del 23-nov 09:00 queda fuera; cuentan 2 y la actual es la tercera
    # una devolución anterior cuenta si su instante de finalización es estrictamente posterior al límite (ahora − 168 horas)

  Escenario: CA5 · Una devolución libre anterior en el instante límite de 168 h no cuenta (C6)   # PROPUESTA (decisión 5)
    # Origen: antes US-8 CA11
    Dado que u2 hizo 3 devoluciones libres aceptadas: el 30-nov a las 10:00, el 28-nov a las 18:00 y el 24-nov a las 09:50
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces la respuesta es 200 y el patinete queda FUERA_DE_ESTACION en Z-03
    # límite: una devolución anterior cuenta si su instante de finalización es estrictamente posterior al límite (ahora − 168 horas); la de exactamente 168 h (24-nov 09:50) no cuenta
    # cuentan 2 y la actual es la tercera

  Escenario: CA6 · Una devolución libre anterior un minuto dentro de las 168 h sí cuenta (C6)   # PROPUESTA (decisión 5)
    # Origen: antes US-8 CA12
    Dado que u2 hizo 3 devoluciones libres aceptadas: el 30-nov a las 10:00, el 28-nov a las 18:00 y el 24-nov a las 09:51
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces recibe el error DEVOLUCION_LIBRE_BLOQUEADA
    Y el préstamo sigue en curso y el patinete sigue EN_USO
    # 24-nov 09:51 es posterior a 24-nov 09:50 (167 h 59 min antes): cuentan 3 y la cuarta se rechaza
    # una devolución anterior cuenta si su instante de finalización es estrictamente posterior al límite (ahora − 168 horas)

  Escenario: CA7 · Las devoluciones rechazadas no cuentan para el límite (C6)   # PROPUESTA (decisión 5)
    # Origen: antes US-8 CA13
    Dado que u2 hizo 2 devoluciones libres aceptadas dentro de las últimas 168 horas
    Y que u2 intentó devolver en la zona Z-02 y fue rechazada con ZONA_PROHIBIDA
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces la respuesta es 200 y el patinete queda FUERA_DE_ESTACION en Z-03
    # solo cuentan las devoluciones libres aceptadas: 2 aceptadas + la actual = 3
```

---

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| C1 | Entidad `Zona`, creada solo por el GESTOR; tres zonas semilla | US-6 |
| C2 | Devolver con `zonaId`; solo patinetes (`DEVOLUCION_LIBRE_NO_PERMITIDA`) | US-7, US-8 |
| C3 | Zona `PROHIBIDA`: rechazo y el préstamo sigue en curso (`ZONA_PROHIBIDA`) | US-8 |
| C4 | Estado `FUERA_DE_ESTACION`: sin dock, no reservable ni desbloqueable, no disponible | US-1, US-3, US-7, US-10 |
| C5 | Recargo de 1,00 € sin bono ni tope; `importeCent` y `recargoCent` separados | US-7 |
| C6 | Máximo 3 devoluciones libres por usuario en 7 días = 168 h móviles (`DEVOLUCION_LIBRE_BLOQUEADA`) | US-11 |
| C7 | El OPERARIO recoge un vehículo `FUERA_DE_ESTACION` hacia una estación | US-9 |
| C8 | El catálogo muestra `FUERA_DE_ESTACION` con zona y admite el filtro `estado` | US-3, US-5 |
| Orden de validación al devolver | `NO_ES_TITULAR` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA`. Aprobado (decisión 3): validación de la petición antes de todo e inserción de `ZONA_NO_ENCONTRADA` entre `DEVOLUCION_LIBRE_NO_PERMITIDA` y `ZONA_PROHIBIDA` | US-8 (petición, titular, tipo y zona); US-11 (`ZONA_PROHIBIDA` antes de `DEVOLUCION_LIBRE_BLOQUEADA`, y el bloqueo en sí) |
| Orden de validación al recoger (aprobado, decisión 7) | `ROL_NO_AUTORIZADO` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA` | US-9 |

Filas de los ejemplos del CR: u1 en Z-01 (US-7 CA1), u1 en Z-02 (US-8 CA1), B-001 en Z-01 (US-7 CA2), u4 recoge P-017 (US-9 CA1), cuarta devolución de u2 (US-11 CA1, antes US-8 CA2), u2 `BONO_PLUS` en Z-03 (US-7 CA3): 6/6.

### Decisiones aprobadas (Puerta 1 · CR1, 2-dic-2026)

Las 11 preguntas abiertas originales se conservan con su texto y cada una remite a la decisión aprobada que la resuelve.

1. Endpoint de crear zona (ruta, cuerpo, formato del id, estado HTTP) y si existe consulta de zonas, p. ej. `GET /zonas`. El CR solo define la entidad. (US-6) → **Resuelta · decisión 1 aprobada:** `POST /zonas` con `{ nombre, tipo }` y `GET /zonas`; el id lo genera el mecanismo de ids del proyecto (US-6 CA1, CA2, CA4).
2. Estados HTTP de `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `DEVOLUCION_LIBRE_BLOQUEADA`, `ROL_NO_AUTORIZADO`, `ESTACION_LLENA` y `VEHICULO_NO_DISPONIBLE` en este contexto. Se decide en la spec (409 o 422) y se apunta en `decisiones.md`. (US-6 a US-10) → **Resuelta · decisión 2 aprobada:** `409` para conflictos de estado y `422` para violaciones de la petición; no se escriben en los criterios.
3. Qué ocurre si la devolución trae `zonaId` y `estacionId` a la vez, ninguno, o una zona que no existe. El CR dice "en lugar de" y no da código para la zona inexistente (por analogía con `ESTACION_NO_OPERATIVA`). (US-7, US-8) → **Resuelta · decisión 3 aprobada:** exactamente uno de `zonaId` o `estacionId`; zona inexistente → `ZONA_NO_ENCONTRADA` (HTTP 404, decisión de diseño añadida al contrato) (US-8 CA7, CA8, CA9).
4. Si una devolución libre de un préstamo `excedido` suma 5,00 € (E3 R4) + 1,00 € (C5) = 6,00 € de `recargoCent`. `+= 100` lo sugiere, pero no hay ejemplo. (US-7) → **Resuelta · decisión 4 aprobada:** `recargoCent = 500 + 100 = 600`, separado del `importeCent` (US-7 CA1 a CA5).
5. Ventana de C6: ¿7 días móviles contados desde el instante de la devolución o días naturales?, ¿cuentan solo las devoluciones aceptadas?, ¿las rechazadas (zona prohibida) no cuentan? (US-8 CA2, CA3) → **Resuelta · decisión 5 aprobada:** ventana móvil de 168 h; cuenta una devolución aceptada cuyo instante de finalización es estrictamente posterior a (ahora − 168 horas); las rechazadas no cuentan (US-11 CA1 a CA7).
6. Si los rechazos por `DEVOLUCION_LIBRE_NO_PERMITIDA` y `DEVOLUCION_LIBRE_BLOQUEADA` dejan el préstamo en curso. El CR lo dice solo para `ZONA_PROHIBIDA`. Se asume que sí, por analogía. (US-7 CA2, US-8) → **Resuelta · decisión 6 aprobada:** cualquier devolución rechazada deja intactos el préstamo y el vehículo.
7. Qué hace `recoger` con un vehículo que no está `FUERA_DE_ESTACION` (p. ej. B-001 `DISPONIBLE`) y qué código devuelve. También si `recoger` admite bicis y estaciones inactivas distintas de `ESTACION_NO_OPERATIVA`. (US-9) → **Resuelta · decisión 7 aprobada:** `recoger` solo sobre `FUERA_DE_ESTACION` (si no, `VEHICULO_NO_DISPONIBLE`); orden `ROL_NO_AUTORIZADO` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA` (US-9 CA5).
8. Código del filtro `estado` inválido. Se asume `FILTRO_INVALIDO` (decisión 4 de E1), a confirmar. (US-5 CA7) → **Resuelta · decisión 8 aprobada:** `FILTRO_INVALIDO` (422); estados válidos `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO`, `FUERA_DE_ESTACION` (US-5 CA7).
9. Forma de mostrar la zona en el catálogo (`zonaId` y/o nombre) y si un `FUERA_DE_ESTACION` aparece en la ficha de alguna estación (se asume que no). (US-3 CA7) → **Resuelta · decisión 9 aprobada:** `zonaId` y `zonaNombre`, nulos si el vehículo no está fuera de estación (US-3 CA7, CA10).
10. Si el `Prestamo` guarda la zona de destino (`zonaDestinoId`), dado que `estacionDestinoId` es `null` en una devolución libre. (US-7) → **Resuelta · decisión 10 aprobada:** `zonaDestinoId` en `Prestamo`, con los tres estados de la tabla siguiente (US-7 CA1; US-8 CA1).
11. Si el proceso de mantenimiento (E2 R12) y el cómputo de `excedido` se aplican igual a los vehículos devueltos en zona libre. Se asume que sí, sin cambios. (US-7) → **Resuelta · decisión 11 aprobada:** `excedido` y el mantenimiento (E2 R12) se aplican igual a las devoluciones libres (US-7 CA5).

Nota de referencias: tras mover el control de C6, la pregunta 5 afecta ahora a US-11 CA1 y CA2 (antes US-8 CA2 y CA3), y la pregunta 2 también alcanza a US-11 (`DEVOLUCION_LIBRE_BLOQUEADA`). La pregunta 10 se propone resolver con la tabla "Estados del préstamo respecto al destino (decisión 10)".

### Detalle de las decisiones aprobadas

Decisiones aprobadas el 2-dic-2026 en la Puerta 1 de CR1 (registro en `decisiones.md`). Cada fila indica qué criterios las reflejan.

| Pregunta | Decisión aprobada | Criterios |
|---|---|---|
| 1 | `POST /zonas` con `{ nombre, tipo }` y `GET /zonas`; el id lo genera el mecanismo de ids del proyecto, sin imponer `Z-04` | US-6 CA1, CA2, CA4 |
| 2 | `409` para conflictos de estado, `422` para violaciones de la petición, `404` para `ZONA_NO_ENCONTRADA`; no se escriben en los criterios (ver "Decisiones de diseño que amplían el contrato") | spec y `decisiones.md` |
| 3 | Exactamente uno de `zonaId` o `estacionId` (ambos y ninguno son error de validación); zona inexistente → `ZONA_NO_ENCONTRADA` (código nuevo, 404) | US-8 CA7, CA8, CA9 |
| 4 | `recargoCent = 500 + 100 = 600`, separado del `importeCent` limitado por el tope | US-7 CA1 a CA5 |
| 5 | Ventana móvil de 168 h: una devolución anterior cuenta si su instante de finalización es estrictamente posterior al límite (ahora − 168 horas), así que la de exactamente 168 h no cuenta; solo cuentan las devoluciones libres aceptadas | US-11 CA1 a CA7 |
| 6 | Cualquier devolución rechazada deja intactos el préstamo y el vehículo | US-7 CA2; US-8 CA1, CA4, CA6 a CA9; US-11 CA1, CA3, CA6 |
| 7 | `recoger` solo sobre `FUERA_DE_ESTACION` (si no, `VEHICULO_NO_DISPONIBLE`); orden `ROL_NO_AUTORIZADO` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA` | US-9 CA5 |
| 8 | `FILTRO_INVALIDO` (422); estados válidos `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO`, `FUERA_DE_ESTACION` | US-5 CA7 |
| 9 | `zonaId` y `zonaNombre`, nulos si el vehículo no está fuera de estación | US-3 CA7, CA10 |
| 10 | `zonaDestinoId` en `Prestamo`, con exclusión mutua con `estacionDestinoId` (tabla siguiente) | US-7 CA1; US-8 CA1 |
| 11 | `excedido` y el mantenimiento (E2 R12) se aplican igual a las devoluciones libres | US-7 CA5 |

#### Estados del préstamo respecto al destino (decisión 10)

| Estado del préstamo | `estacionDestinoId` | `zonaDestinoId` | Criterio |
|---|---|---|---|
| En curso | null | null | US-8 CA1 (rechazo: el préstamo sigue en curso) |
| Devuelto en estación | con valor | null | Caso de E2; solo anotado, sin criterio en CR1 |
| Devuelto en zona | null | con valor | US-7 CA1 |

#### Decisiones de diseño que amplían el contrato (aprobadas)

- `ZONA_NO_ENCONTRADA` usa HTTP 404 por coherencia con `ESTACION_NO_ENCONTRADA` (decisión 2 de la Puerta 1 de E1). Es una decisión de diseño añadida al contrato y **no** un código especificado directamente por CR1. E0 dice que los errores de negocio son 409/422, así que el 404 es una excepción apoyada solo en ese precedente.
- Aprobado: 409 para los conflictos de estado (p. ej. `DEVOLUCION_LIBRE_BLOQUEADA`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`) y 422 para las violaciones de la petición (p. ej. zona y estación a la vez o ninguna, `FILTRO_INVALIDO`), según la fila de la pregunta 2 de la tabla anterior.
- Los estados HTTP siguen sin escribirse en los criterios Gherkin (skill `gherkin`, regla 5): van a la spec y a `decisiones.md` cuando una persona los apruebe.

Efecto de la aprobación: US-3 pasa de 9 a 10 criterios, US-6 de 3 a 4, US-7 de 4 a 5, US-8 queda en 6 criterios (CA1, CA4, CA6 a CA9; antes 13), se crea US-11 con 7 criterios (movidos de US-8) y US-9 pasa de 4 a 5. Hay que volver a ejecutar el planificador (cuerpos de #6 a #11 y comentarios de #1, #3 y #5).
