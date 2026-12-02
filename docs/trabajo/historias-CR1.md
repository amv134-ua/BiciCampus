# Historias del cambio de requisitos CR1 · Zonas y devolución libre

Cambio: CR1 (`docs/epicas/CR1.md`). Parte de las épicas E1, E2 y E3. Las historias existentes (US-1 a US-5, `docs/trabajo/historias-E1.md`) no se renumeran. Las nuevas continúan en US-6.
Decisiones de la Puerta 1 de E1 aplicadas (`.claude/memory/decisiones.md`).

## Impacto

| Historia | Acción | Cambio |
|---|---|---|
| US-1 | Modifica | CA1 a CA7 no cambian. Se añade CA8: un patinete `FUERA_DE_ESTACION` no ocupa dock ni cuenta como disponible (C4; E1 R2, R3). E1 R2 deja de contar como "presentes" a los `FUERA_DE_ESTACION`. |
| US-3 | Modifica | CA1 a CA6 no cambian. Se añaden CA7 (filtro `estado=FUERA_DE_ESTACION`, con `zonaId`), CA8 (`soloDisponibles` excluye al `FUERA_DE_ESTACION`) y CA9 (filtro `estado` con otro valor) (C8; E1 R5). El filtro `estado` se suma a los de E1 R5 (combinables con Y). |
| US-5 | Modifica | CA1 a CA6 no cambian. Se añade CA7: `estado` inválido (C8; E1 R5). El código es `PENDIENTE`. |
| US-2 | Sin cambio | La ficha solo muestra vehículos presentes en la estación. Los `FUERA_DE_ESTACION` no están en ninguna. |
| US-4 | Sin cambio | La batería baja no depende del estado. |
| US-6 | Nueva | Crear una zona (C1). |
| US-7 | Nueva | Devolver un patinete en una zona libre, con recargo de 1,00 € (C2, C4, C5). |
| US-8 | Nueva | Rechazar la devolución libre: prohibida, bici, cuarta en 7 días y orden de validación (C2, C3, C6). |
| US-9 | Nueva | Recoger un vehículo fuera de estación (C7). |
| US-10 | Nueva | Impedir reservar y desbloquear un vehículo fuera de estación (C4; E2 R2). |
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
    # PENDIENTE: ver pregunta 9 (formato del campo zona en la respuesta)

  Escenario: CA8 · Solo disponibles excluye al vehículo fuera de estación (C4)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Cuando se consulta GET /vehiculos?soloDisponibles=true
    Entonces se devuelven 78 vehículos y ni B-060 ni P-017 aparecen
    # 80 vehículos − 1 AVERIADO (B-060) − 1 FUERA_DE_ESTACION (P-017) = 78

  Escenario: CA9 · Filtrar por otro estado (C8)
    Cuando se consulta GET /vehiculos?estado=AVERIADO
    Entonces la respuesta es 200 y se devuelve solo B-060
    # B-060 es el único AVERIADO de la semilla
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
    # PENDIENTE: el CR no da el código; se asume FILTRO_INVALIDO por analogía con la decisión 4 de la Puerta 1 de E1 (pregunta 8)
```

### [US-6] Crear una zona de devolución
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C1

Como GESTOR quiero crear zonas libres o prohibidas para delimitar dónde se pueden devolver los patinetes.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Crear una zona de devolución   # US-6 · Épica E2 · Cambio CR1

  Antecedentes:
    Dado el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Zonas semilla (C1)
    Cuando se consultan las zonas
    Entonces existen Z-01 Explanada del Ágora (LIBRE), Z-02 Paseo peatonal del Rectorado (PROHIBIDA) y Z-03 Aparcamiento ETSID (LIBRE)
    # PENDIENTE: el CR no define endpoint de consulta ni de creación (pregunta 1)

  Escenario: CA2 · El GESTOR crea una zona (C1)
    Cuando u5 (GESTOR) crea una zona con nombre y tipo LIBRE
    Entonces la zona se crea con un id y tipo LIBRE
    # PENDIENTE: ruta, cuerpo, formato del id y estado HTTP (pregunta 1)

  Escenario: CA3 · Otro rol no puede crear zonas (C1)
    Cuando u1 (USUARIO) intenta crear una zona
    Entonces recibe el error ROL_NO_AUTORIZADO
    Y u4 (OPERARIO) recibe el mismo error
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
    Y el importe es 2,00 € y el recargo 1,00 €, con un total de 3,00 €
    Y la batería de P-017 es 17 %
    # importe = 0,50 + 10 × 0,15 = 2,00 €; recargoCent = 100; total = 300 céntimos
    # batería = 20 − ⌊10 / 3⌋ = 17

  Escenario: CA2 · Bici en zona libre (C2)   # Origen: ejemplo "B-001 en Z-01"
    Dado que u1 tiene B-001 EN_USO
    Cuando u1 devuelve el préstamo indicando la zona Z-01
    Entonces recibe el error DEVOLUCION_LIBRE_NO_PERMITIDA
    Y el préstamo sigue en curso
    # PENDIENTE: el CR no dice expresamente que el préstamo siga en curso en este rechazo (pregunta 6)

  Escenario: CA3 · Devolución libre con BONO_PLUS (C5)   # Origen: ejemplo "u2 en Z-03"
    Dado que u2 (BONO_PLUS) tiene un patinete EN_USO desde las 09:40
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces el importe es 1,00 € y el recargo 1,00 €, con un total de 2,00 €
    # importe = 2,00 € × 50 % = 1,00 € (0,50 + 10 × 0,15 = 2,00 €); recargo = 1,00 € sin descuento

  Escenario: CA4 · El recargo no cuenta para el tope diario (C5)
    Dado que u1 ya ha pagado 6,00 € hoy y tiene un patinete EN_USO desde las 09:40
    Cuando u1 devuelve el préstamo indicando la zona Z-01
    Entonces el importe es 0,00 € y el recargo 1,00 €, con un total de 1,00 €
    # tope diario 6,00 € ya alcanzado: importe = 0; el recargo se suma después y no cuenta para el tope (E3 R3)
```

### [US-8] Rechazar la devolución libre no permitida
Parte de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR1 (`docs/epicas/CR1.md`)
**Reglas que cubre:** C2, C3, C6 (E2 R7, R10) y el orden de validación al devolver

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
    Y el préstamo sigue en curso y P-017 sigue EN_USO

  Escenario: CA2 · Cuarta devolución libre en 7 días (C6)   # Origen: ejemplo "u2 cuarta devolución"
    Dado que u2 ya hizo 3 devoluciones libres en los últimos 7 días
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces recibe el error DEVOLUCION_LIBRE_BLOQUEADA
    # PENDIENTE: ventana de 7 días (móvil de 168 h o días naturales) y qué cuenta como devolución libre (pregunta 5)

  Escenario: CA3 · Tercera devolución libre en 7 días (C6)
    Dado que u2 ya hizo 2 devoluciones libres en los últimos 7 días
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-03
    Entonces la respuesta es 200 y el patinete queda FUERA_DE_ESTACION en Z-03
    # máximo 3 en 7 días: con 2 previas, la actual es la tercera y se permite

  Escenario: CA4 · Bici en zona prohibida: manda la restricción de tipo (orden de validación)
    Dado que u1 tiene B-001 EN_USO
    Cuando u1 devuelve el préstamo indicando la zona Z-02
    Entonces recibe el error DEVOLUCION_LIBRE_NO_PERMITIDA
    # DEVOLUCION_LIBRE_NO_PERMITIDA va antes que ZONA_PROHIBIDA

  Escenario: CA5 · Zona prohibida con el cupo agotado (orden de validación)
    Dado que u2 ya hizo 3 devoluciones libres en los últimos 7 días
    Y que u2 tiene un patinete EN_USO
    Cuando u2 devuelve el préstamo indicando la zona Z-02
    Entonces recibe el error ZONA_PROHIBIDA
    # ZONA_PROHIBIDA va antes que DEVOLUCION_LIBRE_BLOQUEADA

  Escenario: CA6 · Otro titular en una devolución libre (orden de validación)
    Dado que u1 tiene P-017 EN_USO desde las 09:40
    Cuando u2 devuelve el préstamo de u1 indicando la zona Z-02
    Entonces recibe el error NO_ES_TITULAR
    # NO_ES_TITULAR va antes que todas las demás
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

---

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| C1 | Entidad `Zona`, creada solo por el GESTOR; tres zonas semilla | US-6 |
| C2 | Devolver con `zonaId`; solo patinetes (`DEVOLUCION_LIBRE_NO_PERMITIDA`) | US-7, US-8 |
| C3 | Zona `PROHIBIDA`: rechazo y el préstamo sigue en curso (`ZONA_PROHIBIDA`) | US-8 |
| C4 | Estado `FUERA_DE_ESTACION`: sin dock, no reservable ni desbloqueable, no disponible | US-1, US-3, US-7, US-10 |
| C5 | Recargo de 1,00 € sin bono ni tope | US-7 |
| C6 | Máximo 3 devoluciones libres por usuario en 7 días (`DEVOLUCION_LIBRE_BLOQUEADA`) | US-8 |
| C7 | El OPERARIO recoge un vehículo hacia una estación | US-9 |
| C8 | El catálogo muestra `FUERA_DE_ESTACION` con zona y admite el filtro `estado` | US-3, US-5 |
| Orden de validación al devolver | `NO_ES_TITULAR` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA` | US-8 (tramo de zona) |

Filas de los ejemplos del CR: u1 en Z-01 (US-7 CA1), u1 en Z-02 (US-8 CA1), B-001 en Z-01 (US-7 CA2), u4 recoge P-017 (US-9 CA1), cuarta devolución de u2 (US-8 CA2), u2 `BONO_PLUS` en Z-03 (US-7 CA3): 6/6.

### Preguntas abiertas
1. Endpoint de crear zona (ruta, cuerpo, formato del id, estado HTTP) y si existe consulta de zonas, p. ej. `GET /zonas`. El CR solo define la entidad. (US-6)
2. Estados HTTP de `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `DEVOLUCION_LIBRE_BLOQUEADA`, `ROL_NO_AUTORIZADO`, `ESTACION_LLENA` y `VEHICULO_NO_DISPONIBLE` en este contexto. Se decide en la spec (409 o 422) y se apunta en `decisiones.md`. (US-6 a US-10)
3. Qué ocurre si la devolución trae `zonaId` y `estacionId` a la vez, ninguno, o una zona que no existe. El CR dice "en lugar de" y no da código para la zona inexistente (por analogía con `ESTACION_NO_OPERATIVA`). (US-7, US-8)
4. Si una devolución libre de un préstamo `excedido` suma 5,00 € (E3 R4) + 1,00 € (C5) = 6,00 € de `recargoCent`. `+= 100` lo sugiere, pero no hay ejemplo. (US-7)
5. Ventana de C6: ¿7 días móviles contados desde el instante de la devolución o días naturales?, ¿cuentan solo las devoluciones aceptadas?, ¿las rechazadas (zona prohibida) no cuentan? (US-8 CA2, CA3)
6. Si los rechazos por `DEVOLUCION_LIBRE_NO_PERMITIDA` y `DEVOLUCION_LIBRE_BLOQUEADA` dejan el préstamo en curso. El CR lo dice solo para `ZONA_PROHIBIDA`. Se asume que sí, por analogía. (US-7 CA2, US-8)
7. Qué hace `recoger` con un vehículo que no está `FUERA_DE_ESTACION` (p. ej. B-001 `DISPONIBLE`) y qué código devuelve. También si `recoger` admite bicis y estaciones inactivas distintas de `ESTACION_NO_OPERATIVA`. (US-9)
8. Código del filtro `estado` inválido. Se asume `FILTRO_INVALIDO` (decisión 4 de E1), a confirmar. (US-5 CA7)
9. Forma de mostrar la zona en el catálogo (`zonaId` y/o nombre) y si un `FUERA_DE_ESTACION` aparece en la ficha de alguna estación (se asume que no). (US-3 CA7)
10. Si el `Prestamo` guarda la zona de destino (`zonaDestinoId`), dado que `estacionDestinoId` es `null` en una devolución libre. (US-7)
11. Si el proceso de mantenimiento (E2 R12) y el cómputo de `excedido` se aplican igual a los vehículos devueltos en zona libre. Se asume que sí, sin cambios. (US-7)
