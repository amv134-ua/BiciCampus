# Historias del cambio de requisitos CR2 · Rebalanceo y tareas del operario

Cambio: CR2 (`docs/epicas/CR2.md`). Parte de las épicas E1, E2 y E4, y depende de CR1 (`docs/trabajo/historias-CR1.md`, completo y archivado). Las historias existentes (US-1 a US-11) no se renumeran ni se modifican. Las nuevas continúan en US-12 y llegan hasta US-21. La única historia existente que cambia es US-49 (panel de flota de E4, `docs/trabajo/historias-E4.md`), en la sección «Modifica US-49».
Decisiones aplicadas (`.claude/memory/decisiones.md`): Puerta 1 de E1, Puerta 1 de CR1 (en especial la decisión 2: `409` para conflictos de estado y `422` para violaciones de la petición, y la decisión 7: recoger solo `FUERA_DE_ESTACION`) y Puerta 1 de CR2 (16 respuestas).

> **Estado: Puerta 1 de CR2 aprobada (3-dic-2026, ver «Puerta 1 · CR2» en `.claude/memory/decisiones.md`).** No quedan dudas abiertas. Los estados HTTP no se escriben en los criterios (skill `gherkin`, regla 5): los fija la spec según `decisiones.md`.

> **Hilo de P-017 (datos reales de CR1 y CR2).** Se reparte en cuatro escenarios con su propio `Dado`, porque `Cuando` admite una sola acción: paso 1 en US-15 CA2 (devolución libre en Z-01, 17 %, y tarea `RECOGER`), paso 2 en US-20 CA1 (completar con ST-02), paso 3 en US-15 CA3 (P-017 `DISPONIBLE` con 17 % genera `RECARGAR`) y paso 4 en US-20 CA4 (batería 100 %). La devolución libre de partida es la de CR1 `US-7 CA1`: P-017 `EN_USO` desde las 09:40, devuelta a las 09:50 en `Z-01`, batería 20 − ⌊10 / 3⌋ = 17 %.

## Impacto

| Historia | Acción | Cambio |
|---|---|---|
| US-1 | Sin cambio | `docksLibres` ya excluye a los `FUERA_DE_ESTACION` (CR1 CA8). W3 lo usa tal cual. La API de estaciones no expone el número de reservables (decisión 1): se calcula dentro del proceso. Su CA1 a CA8 no cambian. |
| US-2 | Sin cambio | La ficha sigue mostrando solo los vehículos presentes. REPONER y RETIRAR cambian la estación de los vehículos, pero no la regla de lo que muestra la ficha. |
| US-3 | Sin cambio | El filtro `estado=FUERA_DE_ESTACION` (CR1 CA7) ya identifica los vehículos que W4 convierte en tareas `RECOGER`. |
| US-4 | Sin cambio | Define cuándo un patinete es `reservable` (batería < 20 %, E1 R6). W2 reutiliza esa definición: `reservables` = vehículos `DISPONIBLE` con `reservable = true`. |
| US-5 | Sin cambio | Los filtros no cambian. |
| US-6 | Sin cambio | Las zonas no cambian. |
| US-7 | Sin cambio | La devolución libre es el origen del hilo de P-017 (17 %, `FUERA_DE_ESTACION`). No se modifica su texto. |
| US-8 | Sin cambio | El rechazo de devoluciones libres no se toca. |
| US-9 | Sin cambio | La recogida directa (`POST /vehiculos/{id}/recoger`) sigue igual. US-20 la reutiliza al completar una tarea `RECOGER` (W8 "aplica CR1 C7"), con sus mismos códigos y su mismo orden de validación. Efecto cruzado: si el operario recoge un vehículo directamente, la tarea `RECOGER` pendiente pasa a `CANCELADA` (US-21 CA3, por W10). |
| US-10 | Sin cambio | Reservar y desbloquear un vehículo fuera de estación sigue rechazado. |
| US-11 | Sin cambio | El límite de devoluciones libres no se toca. |
| US-12 | Nueva | Generar la tarea `REPONER` cuando los reservables bajan del 25 % (W2, W6). |
| US-13 | Nueva | Generar la tarea `RETIRAR` cuando los docks libres bajan del 10 % (W3, W6). |
| US-14 | Nueva | Ejecutar el proceso de rebalanceo: solo entre 07:00 y 22:00, solo estaciones activas e idempotente (W1, W5). |
| US-15 | Nueva | Generar las tareas `RECOGER` y `RECARGAR` (W4, W5, W6). Incluye los pasos 1 y 3 del hilo de P-017. |
| US-16 | Nueva | Consultar la cola de tareas ordenada por prioridad y antigüedad (W6). |
| US-17 | Nueva | Tomar una tarea, con máximo 3 asignadas a la vez (W7). |
| US-18 | Nueva | Completar una tarea `REPONER` (W8, W9). |
| US-19 | Nueva | Completar una tarea `RETIRAR` (W8, W9). |
| US-20 | Nueva | Completar tareas `RECOGER` y `RECARGAR` (W8). Incluye los pasos 2 y 4 del hilo de P-017. |
| US-21 | Nueva | Cancelar las tareas `PENDIENTE` cuya condición ya no se cumple (W10). |
| US-49 | Modifica | El panel de flota (entregado en `historias-E4.md`) gana los KPI **Tareas abiertas** y **Tiempo medio de resolución** (W11), sin renombrar los campos existentes. Ver la sección «Modifica US-49». |
| (ninguna) | Retira | Ninguna historia queda obsoleta. |

**CR2 no modifica el texto de US-1 a US-11.** Se apoya en ellas (docks libres, `reservable`, `FUERA_DE_ESTACION` y recogida) sin cambiarlas. La única historia existente que cambia es US-49, que se amplía con los dos KPI de W11.

**Tests que dejan de ser válidos:** ninguno. Los escenarios de US-1 a US-11 parten de la semilla de E1 y CR1, y el proceso de rebalanceo no se ejecuta salvo que el test lo pida. Los escenarios de US-49 (CA1 a CA8) siguen valiendo: solo se añaden campos al panel.

**Reglas de E4 afectadas:**
- W11: el panel de indicadores de E4 gana dos KPI, **Tareas abiertas** (`PENDIENTE` + `ASIGNADA`) y **Tiempo medio de resolución** de las tareas `HECHA` en los últimos 7 días, en minutos. Se cubre en la sección «Modifica US-49».
- La cola de tareas del `OPERARIO` (US-16) va como sección dentro de la vista «Cola del operario» de E4, junto a la cola de incidencias (decisión 12).

**Reglas de E2 afectadas:**
- La máquina de estados de vehículos no gana estados. REPONER y RETIRAR (W8) solo cambian la estación de vehículos `DISPONIBLE`. La recarga (W8) cambia la batería de un patinete `DISPONIBLE`.

---

### [US-12] Generar tareas de reposición de vehículos
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario) y de la épica E1 (`docs/epicas/E1.md`)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W2, W6 (prioridad de `REPONER`)

Como OPERARIO quiero que el sistema cree una tarea de reposición cuando una estación se queda con pocos vehículos reservables para saber dónde faltan bicis y patinetes.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Generar tareas de reposición de vehículos   # US-12 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Estación con 2 reservables (W2, W6)   # Origen: ejemplo "ST-07 con 2 reservables"
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea REPONER PENDIENTE para ST-07 con cantidad 4 y prioridad MEDIA
    # reservables ST-07 = B-051 y B-052 = 2; capacidad 12; 25 % × 12 = 3; 2 < 3
    # cantidad = ⌈50 % × 12⌉ − 2 = 6 − 2 = 4; prioridad MEDIA porque reservables ≠ 0 (W6)

  Escenario: CA2 · Estación sin ningún reservable (W2, W6)   # Origen: ejemplo "ST-07 con 0 reservables"
    Dado que B-051 a B-055 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea REPONER PENDIENTE para ST-07 con cantidad 6 y prioridad ALTA
    # P-018 sigue en ST-07 pero con 19 % no es reservable (E1 R6): reservables = 0
    # cantidad = ⌈50 % × 12⌉ − 0 = 6; prioridad ALTA porque no hay ningún reservable (W6)

  Escenario: CA3 · El umbral se compara con el valor exacto (W2)
    Dado que en ST-02 solo están presentes B-011, B-012 y B-013 y los demás vehículos de ST-02 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea REPONER PENDIENTE para ST-02 con cantidad 4 y prioridad MEDIA
    # capacidad 14; 25 % × 14 = 3,5 (valor exacto, sin redondear; la spec lo calcula en enteros: 4 × 3 = 12 < 14); reservables = 3
    # cantidad = ⌈50 % × 14⌉ − 3 = 7 − 3 = 4

  Escenario: CA4 · Con exactamente el 25 % no se crea la tarea (W2)
    Cuando se ejecuta el proceso de rebalanceo con la semilla sin cambios
    Entonces no se crea ninguna tarea REPONER
    # ST-08: capacidad 16; reservables = B-056 a B-059 = 4 (B-060 AVERIADO; P-019 = 10 % y P-020 = 5 % no son reservables)
    # 25 % × 16 = 4; 4 < 4 es falso, no se crea
    # el resto de estaciones activas de la semilla tiene más del 25 % de reservables (p. ej. ST-07: 5 reservables ≥ 3)
```

### [US-13] Generar tareas de retirada de vehículos
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario) y de la épica E1 (`docs/epicas/E1.md`)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W3, W6 (prioridad de `RETIRAR`)

Como OPERARIO quiero que el sistema cree una tarea de retirada cuando una estación se queda casi sin docks libres para saber dónde sobran vehículos.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Generar tareas de retirada de vehículos   # US-13 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Estación con 1 dock libre (W3)   # Origen: ejemplo "ST-02 con 13 vehículos"
    Dado que ST-02 tiene 13 vehículos presentes: B-011 a B-018, P-005 a P-007, B-001 y B-002
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea RETIRAR PENDIENTE para ST-02 con cantidad 3 y prioridad MEDIA
    # capacidad 14; docksLibres = 14 − 13 = 1; 10 % × 14 = 1,4 (en enteros: 10 × 1 = 10 < 14); 1 < 1,4
    # cantidad = ⌈25 % × 14⌉ − 1 = ⌈3,5⌉ − 1 = 4 − 1 = 3; prioridad MEDIA porque docksLibres ≠ 0 (W6)

  Escenario: CA2 · Estación sin docks libres (W3, W6)
    Dado que B-001 a B-006 están en ST-07 (12 vehículos presentes)
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea RETIRAR PENDIENTE para ST-07 con cantidad 3 y prioridad ALTA
    # ST-07 seed: 5 bicis + 1 patinete = 6 presentes; 6 + 6 = 12 = capacidad; docksLibres = 0 < 1,2
    # cantidad = ⌈25 % × 12⌉ − 0 = 3; prioridad ALTA porque no hay ningún dock libre (W6)

  Escenario: CA3 · Con 2 docks libres no se crea la tarea (W3)
    Dado que ST-02 tiene 12 vehículos presentes: B-011 a B-018, P-005 a P-007 y B-001
    Cuando se ejecuta el proceso de rebalanceo
    Entonces no se crea ninguna tarea RETIRAR para ST-02
    # docksLibres = 14 − 12 = 2; 10 % × 14 = 1,4; 2 < 1,4 es falso
```

### [US-14] Ejecutar el proceso de rebalanceo
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W1, W5

Como OPERARIO quiero que el proceso de rebalanceo solo se ejecute en horario de servicio y no duplique tareas para no recibir avisos repetidos ni fuera de horas.

Ejecución: `POST /api/rebalanceo/ejecutar`, permitida a `OPERARIO` y `GESTOR`. Responde con el número de tareas creadas y canceladas. El horario de servicio es de 07:00 a 22:00, con las 07:00 dentro y las 22:00 fuera.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Ejecutar el proceso de rebalanceo   # US-14 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Dos ejecuciones seguidas no duplican tareas (W5)   # Origen: ejemplo "Dos ejecuciones seguidas"
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta dos veces seguidas el proceso de rebalanceo
    Entonces hay una sola tarea REPONER para ST-07 y sigue PENDIENTE
    # una tarea por estación y tipo: la segunda ejecución encuentra la primera abierta y no crea otra

  Escenario: CA2 · Una tarea ASIGNADA también impide crear otra (W5)
    Dado que u4 tiene ASIGNADA una tarea REPONER para ST-07
    Y que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces no se crea una segunda tarea REPONER para ST-07
    # W5: abierta = PENDIENTE o ASIGNADA

  Escenario: CA3 · Ejecución después de las 22:00 (W1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 23:00
    Y que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la respuesta indica 0 tareas creadas y 0 tareas canceladas
    Y no existe ninguna tarea
    # 23:00 queda fuera de 07:00 a 22:00; sin las 3 EN_USO ST-07 tendría 5 reservables y no habría tarea, por eso se fuerza la condición
    # fuera de horario no es un error: responde sin acción

  Escenario: CA4 · Ejecución antes de las 07:00 (W1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 06:59
    Y que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la respuesta indica 0 tareas creadas y 0 tareas canceladas
    Y no existe ninguna tarea
    # 06:59 queda fuera de 07:00 a 22:00

  Escenario: CA5 · Una estación inactiva no genera tareas (W1)
    Cuando se ejecuta el proceso de rebalanceo con la semilla sin cambios
    Entonces no existe ninguna tarea para ST-09
    # ST-09: activa = false, capacidad 8, 0 vehículos; 0 reservables < 25 % × 8 = 2 generaría un REPONER si se evaluase; W1 solo evalúa las estaciones activas

  Escenario: CA6 · A las 07:00 en punto el proceso se ejecuta (W1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 07:00
    Y que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea REPONER PENDIENTE para ST-07
    # el horario es [07:00, 22:00): las 07:00 están dentro

  Escenario: CA7 · A las 22:00 en punto el proceso no se ejecuta (W1)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 22:00
    Y que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la respuesta indica 0 tareas creadas y 0 tareas canceladas
    Y no existe ninguna tarea
    # el horario es [07:00, 22:00): las 22:00 están fuera

  Escenario: CA8 · Un USUARIO no puede ejecutar el proceso (W1)
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando u1 (USUARIO) ejecuta el proceso de rebalanceo
    Entonces recibe el error ROL_NO_AUTORIZADO
    Y no existe ninguna tarea

  Escenario: CA9 · Un GESTOR puede ejecutar el proceso y recibe el recuento (W1)
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando u5 (GESTOR) ejecuta el proceso de rebalanceo
    Entonces la respuesta indica 3 tareas creadas y 0 tareas canceladas
    # creadas: REPONER de ST-07 (2 reservables < 3) y RECARGAR de P-019 y P-020 (P-018 está EN_USO, no genera RECARGAR); ST-08 con 4 reservables no genera REPONER (US-12 CA4)

  Escenario: CA10 · Una tarea HECHA no impide crear otra (W5)
    Dado que existe una tarea REPONER HECHA para ST-07
    Y que B-053, B-054, B-055 y P-018 están EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea REPONER PENDIENTE para ST-07
    # W5: solo bloquean las tareas abiertas (PENDIENTE y ASIGNADA); la condición persiste
```

### [US-15] Generar tareas de recogida y de recarga
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario) y de la épica E1 (`docs/epicas/E1.md`)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W4, W5 (por vehículo), W6 (prioridad `BAJA`)
Depende de: CR1 C4 y C7 (`FUERA_DE_ESTACION`) y E1 R6 (batería < 20 %).

Como OPERARIO quiero que el sistema cree una tarea por cada vehículo tirado y por cada patinete con poca batería para saber qué recoger y qué recargar.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Generar tareas de recogida y de recarga   # US-15 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Patinetes con batería baja (W4, W6)   # Origen: ejemplo "P-018 (19 %) genera RECARGAR; P-017 (20 %) no"
    Cuando se ejecuta el proceso de rebalanceo con la semilla sin cambios
    Entonces existe una tarea RECARGAR PENDIENTE para P-018 con prioridad BAJA
    Y no existe ninguna tarea RECARGAR para P-017
    Y también existen tareas RECARGAR para P-019 y P-020 y no hay más de 3 tareas RECARGAR
    # P-018 = 19 < 20; P-017 = 20, no es < 20 (E1 R6)
    # P-019 = 10 < 20 y P-020 = 5 < 20; P-001 a P-016 van de 100 a 40, todos ≥ 20: 3 tareas RECARGAR

  Escenario: CA2 · Hilo de P-017, paso 1: vehículo tirado en Z-01 (W4, W6)   # Origen: CR1 ejemplo "Devolución en Z-01"
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 10:00
    Y que u1 devolvió P-017 en la zona Z-01 a las 09:50 y P-017 está FUERA_DE_ESTACION con batería 17 %
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea RECOGER PENDIENTE para P-017 con prioridad BAJA y estacionId nulo
    Y no existe ninguna tarea RECARGAR para P-017
    # batería = 20 − ⌊10 / 3⌋ = 17 (CR1 US-7 CA1: P-017 EN_USO de 09:40 a 09:50)
    # estacionId siempre nulo en RECOGER: P-017 está en una zona
    # no hay RECARGAR: P-017 no está DISPONIBLE en estación, está FUERA_DE_ESTACION (W4)

  Escenario: CA3 · Hilo de P-017, paso 3: patinete recogido con 17 % (W4, W6)
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 10:20
    Y que P-017 está DISPONIBLE en ST-02 con batería 17 % tras la recogida de CA1 de US-20
    Cuando se ejecuta el proceso de rebalanceo
    Entonces existe una tarea RECARGAR PENDIENTE para P-017 con prioridad BAJA y estacionId ST-02
    Y no se crea otra tarea RECOGER para P-017
    # 17 < 20 y DISPONIBLE en estación (W4); P-017 ya no es FUERA_DE_ESTACION
    # RECARGAR guarda la estación del patinete (ST-02)

  Escenario: CA4 · Un patinete con batería baja que no está en estación no genera recarga (W4)
    Dado que P-019 está EN_USO
    Cuando se ejecuta el proceso de rebalanceo
    Entonces no existe ninguna tarea RECARGAR para P-019
    Y sí existe una tarea RECARGAR para P-018 y para P-020
    # W4: RECARGAR solo para patinetes DISPONIBLES en estación; P-019 EN_USO no lo es; P-018 (19 %) y P-020 (5 %) sí

  Escenario: CA5 · Dos ejecuciones no duplican la recarga de un mismo patinete (W5)
    Cuando se ejecuta dos veces seguidas el proceso de rebalanceo con la semilla sin cambios
    Entonces hay una sola tarea RECARGAR para P-018
    # W5: no se crea otra tarea del mismo tipo para el mismo vehículo si ya hay una abierta
```

### [US-16] Consultar la cola de tareas por urgencia
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W6 (orden de la cola)

Como OPERARIO quiero ver las tareas ordenadas por urgencia para atender primero las más importantes.

Consulta: `GET /tareas?estado`, solo para `OPERARIO`. Sin `estado` devuelve las tareas abiertas (`PENDIENTE` y `ASIGNADA`). Orden: prioridad (`ALTA`, `MEDIA`, `BAJA`), luego `creadaEn` ascendente y, en el empate, el id.
Pantalla: sección de tareas dentro de la vista «Cola del operario», junto a la cola de incidencias.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Consultar la cola de tareas por urgencia   # US-16 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Orden por prioridad (W6)
    Dado que existen estas tareas PENDIENTE, creadas en este orden: RECARGAR de P-018 (BAJA, 08:00), RETIRAR de ST-02 (MEDIA, 08:30) y REPONER de ST-07 (ALTA, 08:45)
    Cuando u4 consulta GET /tareas
    Entonces las tareas aparecen en este orden: REPONER de ST-07, RETIRAR de ST-02, RECARGAR de P-018
    # ALTA antes que MEDIA y MEDIA antes que BAJA, aunque la ALTA sea la más reciente

  Escenario: CA2 · Misma prioridad: la más antigua primero (W6)
    Dado que existen dos tareas PENDIENTE de prioridad MEDIA: RETIRAR de ST-02 creada a las 08:30 y REPONER de ST-05 creada a las 08:10
    Cuando u4 consulta GET /tareas
    Entonces aparece primero REPONER de ST-05 y después RETIRAR de ST-02
    # antigüedad = creadaEn ascendente: 08:10 es anterior a 08:30

  Escenario: CA3 · Sin filtro solo salen las tareas abiertas (W6)
    Dado que existen una tarea PENDIENTE, una ASIGNADA, una HECHA y una CANCELADA
    Cuando u4 consulta GET /tareas
    Entonces aparecen solo la tarea PENDIENTE y la tarea ASIGNADA

  Escenario: CA4 · Filtrar por estado HECHA (W6)
    Dado que existen una tarea PENDIENTE y una tarea HECHA
    Cuando u4 consulta GET /tareas con estado HECHA
    Entonces aparece solo la tarea HECHA

  Escenario: CA5 · Un estado que no existe (W6)
    Cuando u4 consulta GET /tareas con estado PAUSADA
    Entonces recibe el error FILTRO_INVALIDO

  Escenario: CA6 · Un USUARIO no ve la cola de tareas (W6)
    Cuando u1 (USUARIO) consulta GET /tareas
    Entonces recibe el error ROL_NO_AUTORIZADO

  Escenario: CA7 · Un GESTOR tampoco la ve (W6)
    Cuando u5 (GESTOR) consulta GET /tareas
    Entonces recibe el error ROL_NO_AUTORIZADO
    # solo el OPERARIO consulta la cola de tareas

  Escenario: CA8 · Misma prioridad y misma hora: desempata el id (W6)
    Dado que existen dos tareas PENDIENTE de prioridad MEDIA creadas a las 08:30 exactas
    Cuando u4 consulta GET /tareas
    Entonces aparece primero la tarea de menor id

  Escenario: CA9 · Pantalla de la cola del operario (W6)
    Dado que existen estas tareas PENDIENTE: RECARGAR de P-018 (BAJA) y REPONER de ST-07 (ALTA)
    Cuando u4 abre «Cola del operario»
    Entonces ve la sección de tareas con REPONER de ST-07 antes que RECARGAR de P-018
    Y la cola de incidencias sigue visible
```

### [US-17] Tomar una tarea
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W7

Como OPERARIO quiero tomar una tarea pendiente para que quede asignada a mí y nadie más la haga.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Tomar una tarea   # US-17 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Cuarta tarea asignada (W7)   # Origen: ejemplo "u4 ya tiene 3 tareas ASIGNADA"
    Dado que u4 ya tiene 3 tareas ASIGNADA
    Y que existe una tarea REPONER PENDIENTE para ST-07
    Cuando u4 toma la tarea REPONER de ST-07
    Entonces recibe el error CUPO_OPERARIO
    Y la tarea sigue PENDIENTE
    # un rechazo deja la tarea intacta

  Escenario: CA2 · Un USUARIO no puede tomar tareas (W7)   # Origen: ejemplo "u1 intenta tomar una"
    Dado que existe una tarea REPONER PENDIENTE para ST-07
    Cuando u1 (USUARIO) toma la tarea REPONER de ST-07
    Entonces recibe el error ROL_NO_AUTORIZADO
    Y la tarea sigue PENDIENTE

  Escenario: CA3 · Un GESTOR tampoco puede tomar tareas (W7)
    Dado que existe una tarea REPONER PENDIENTE para ST-07
    Cuando u5 (GESTOR) toma la tarea REPONER de ST-07
    Entonces recibe el error ROL_NO_AUTORIZADO
    # W7: solo el OPERARIO toma tareas

  Escenario: CA4 · Tomar una tarea pendiente (W7)
    Dado que existe una tarea REPONER PENDIENTE para ST-07
    Cuando u4 toma la tarea REPONER de ST-07
    Entonces la tarea queda ASIGNADA con asignadaA u4

  Escenario: CA5 · El cupo solo cuenta las tareas ASIGNADA (W7)
    Dado que u4 tiene 2 tareas ASIGNADA y 3 tareas HECHA
    Y que existe una tarea REPONER PENDIENTE para ST-07
    Cuando u4 toma la tarea REPONER de ST-07
    Entonces la tarea queda ASIGNADA con asignadaA u4
    # asignadas = 2 antes y 3 después ≤ 3; las HECHA no cuentan ("máximo 3 tareas asignadas a la vez")

  Escenario: CA6 · Una tarea que no está PENDIENTE no se puede tomar (W7)
    Dado que u4 tiene ASIGNADA una tarea REPONER para ST-07
    Cuando u4 toma la tarea REPONER de ST-07
    Entonces recibe el error TAREA_NO_PENDIENTE
    Y la tarea sigue ASIGNADA a u4

  Escenario: CA7 · Una tarea que no existe (W7)
    Cuando u4 toma una tarea que no existe
    Entonces recibe el error TAREA_NO_ENCONTRADA
```

### [US-18] Completar una tarea de reposición
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario) y de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W8 (`REPONER`), W9

Como OPERARIO quiero completar una tarea de reposición indicando de qué estación saco los vehículos para dejar anotado el movimiento y que la estación vuelva a tener vehículos.

Solo completa la tarea el operario al que está asignada. Orden de validación: rol, tarea, petición, vehículos y docks. Cualquier rechazo deja la tarea y los vehículos intactos.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Completar una tarea de reposición   # US-18 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Reponer ST-07 con 4 bicis de ST-01 (W8)   # Origen: ejemplo "u4 completa con 4 bicis de ST-01"
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Y que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-001, B-002, B-003 y B-004
    Entonces la tarea queda HECHA
    Y B-001 a B-004 quedan DISPONIBLE en ST-07
    Y ST-07 tiene 6 vehículos y ST-01 tiene 6 bicis
    # ST-07 antes: B-051 y B-052 = 2 presentes; 2 + 4 = 6 (la épica da 6, lo que exige que P-018 no esté presente: por eso EN_USO en el Dado)
    # ST-01: 10 bicis − 4 = 6 bicis (sus 4 patinetes siguen)

  Escenario: CA2 · La estación de destino no tiene docks para todos (W8, W9)   # Origen: ejemplo "ST-07 con 11 vehículos"
    Dado que ST-07 tiene 11 vehículos presentes: B-051 a B-055, P-018 y B-001 a B-005
    Y que u4 tiene ASIGNADA una tarea REPONER de ST-07
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-006 y B-007
    Entonces recibe el error ESTACION_LLENA
    Y la tarea sigue ASIGNADA y B-006 y B-007 siguen en ST-01
    # 11 + 2 = 13 > capacidad 12; ST-07 seed 6 presentes + B-001 a B-005 = 11
    # W10 no toca las ASIGNADA, así que la tarea sigue aunque la estación ya no necesite reposición

  Escenario: CA3 · Reponer con 2 vehículos aunque la cantidad sea 4 (W9)
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Y que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-001 y B-002
    Entonces la tarea queda HECHA y ST-07 tiene 4 vehículos
    # W9 exige "al menos 1 vehículo" y no cantidad; 2 presentes + 2 = 4 ≤ 12: se puede mover menos que `cantidad`

  Escenario: CA4 · Sin ningún vehículo (W9)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds vacío
    Entonces recibe el error VEHICULOS_INSUFICIENTES
    Y la tarea sigue ASIGNADA

  Escenario: CA5 · Un vehículo que no está en la estación de origen (W9)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-020
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y B-020 sigue en ST-03
    # B-020 es de ST-03 (B-019 a B-027), no de ST-01

  Escenario: CA6 · Un vehículo que no está DISPONIBLE (W8)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-08 y vehiculoIds B-060
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y B-060 sigue AVERIADO en ST-08
    # B-060 es el único AVERIADO de la semilla; W8 solo mueve vehículos DISPONIBLE

  Escenario: CA7 · Reponer con más vehículos que la cantidad (W9)
    Dado que B-053, B-054, B-055 y P-018 están EN_USO
    Y que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-001, B-002, B-003, B-004 y B-005
    Entonces la tarea queda HECHA y ST-07 tiene 7 vehículos
    # 2 presentes + 5 = 7 ≤ capacidad 12; se puede mover más que `cantidad` mientras haya docks

  Escenario: CA8 · Ids de vehículo repetidos (W9)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-001 y B-001
    Entonces recibe el error PETICION_INVALIDA
    Y la tarea sigue ASIGNADA y B-001 sigue en ST-01

  Escenario: CA9 · El origen es la misma estación de la tarea (W9)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u4 completa la tarea con origenId ST-07 y vehiculoIds B-051
    Entonces recibe el error PETICION_INVALIDA
    Y la tarea sigue ASIGNADA y B-051 sigue en ST-07

  Escenario: CA10 · Completar una tarea que no está ASIGNADA (W8)
    Dado que existe una tarea REPONER PENDIENTE para ST-07
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-001
    Entonces recibe el error TAREA_NO_ASIGNADA
    Y la tarea sigue PENDIENTE y B-001 sigue en ST-01

  Escenario: CA11 · Otro operario no puede completar una tarea ajena (W8)
    Dado que existe un segundo OPERARIO distinto de u4
    Y que ese operario tiene ASIGNADA una tarea REPONER de ST-07
    Cuando u4 completa la tarea con origenId ST-01 y vehiculoIds B-001
    Entonces recibe el error NO_ES_TITULAR
    Y la tarea sigue ASIGNADA al otro operario y B-001 sigue en ST-01
    # la semilla solo tiene un OPERARIO (u4); el test crea un segundo

  Escenario: CA12 · Un USUARIO no puede completar tareas (W8)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07 con cantidad 4
    Cuando u1 (USUARIO) completa la tarea con origenId ST-01 y vehiculoIds B-001
    Entonces recibe el error ROL_NO_AUTORIZADO
    Y la tarea sigue ASIGNADA a u4
```

### [US-19] Completar una tarea de retirada
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario) y de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W8 (`RETIRAR`), W9

Como OPERARIO quiero completar una tarea de retirada indicando a qué estación llevo los vehículos para liberar docks en la estación llena.

Mismas reglas de titularidad, orden de validación y rechazos intactos que US-18.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Completar una tarea de retirada   # US-19 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1
    Y que ST-02 tiene 13 vehículos presentes: B-011 a B-018, P-005 a P-007, B-001 y B-002
    Y que u4 tiene ASIGNADA una tarea RETIRAR de ST-02 con cantidad 3

  Escenario: CA1 · Retirar 3 vehículos de ST-02 hacia ST-05 (W8)
    Cuando u4 completa la tarea con destinoId ST-05 y vehiculoIds B-001, B-002 y B-011
    Entonces la tarea queda HECHA
    Y B-001, B-002 y B-011 quedan DISPONIBLE en ST-05
    Y ST-02 tiene 10 vehículos y ST-05 tiene 11 vehículos
    # ST-02: 13 − 3 = 10; ST-05 seed 6 bicis + 2 patinetes = 8; 8 + 3 = 11 ≤ capacidad 12

  Escenario: CA2 · La estación de destino no tiene docks para todos (W8, W9)
    Dado que ST-04 tiene 11 vehículos presentes: B-028 a B-034, P-011, P-012, B-003 y B-004
    Cuando u4 completa la tarea con destinoId ST-04 y vehiculoIds B-001, B-002 y B-011
    Entonces recibe el error ESTACION_LLENA
    Y la tarea sigue ASIGNADA y B-001, B-002 y B-011 siguen en ST-02
    # ST-04 seed 7 + 2 = 9 presentes; + B-003 y B-004 = 11; 11 + 3 = 14 > capacidad 12

  Escenario: CA3 · Sin ningún vehículo (W9)
    Cuando u4 completa la tarea con destinoId ST-05 y vehiculoIds vacío
    Entonces recibe el error VEHICULOS_INSUFICIENTES
    Y la tarea sigue ASIGNADA

  Escenario: CA4 · Un vehículo que no está en la estación de la tarea (W9)
    Cuando u4 completa la tarea con destinoId ST-05 y vehiculoIds B-019
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y B-019 sigue en ST-03
    # B-019 es de ST-03 (B-019 a B-027), no de ST-02

  Escenario: CA5 · Ids de vehículo repetidos (W9)
    Cuando u4 completa la tarea con destinoId ST-05 y vehiculoIds B-001 y B-001
    Entonces recibe el error PETICION_INVALIDA
    Y la tarea sigue ASIGNADA y B-001 sigue en ST-02

  Escenario: CA6 · El destino es la misma estación de la tarea (W9)
    Cuando u4 completa la tarea con destinoId ST-02 y vehiculoIds B-001
    Entonces recibe el error PETICION_INVALIDA
    Y la tarea sigue ASIGNADA y B-001 sigue en ST-02
```

### [US-20] Completar tareas de recogida y de recarga
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario) y de la épica E2 (`docs/epicas/E2.md`)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W8 (`RECOGER` y `RECARGAR`)
Depende de: US-9 (la recogida aplica CR1 C7) y de US-15 (que crea ambas tareas).

Como OPERARIO quiero completar las tareas de recogida y de recarga para devolver un patinete tirado a una estación y dejarlo cargado.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Completar tareas de recogida y de recarga   # US-20 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 10:10
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Hilo de P-017, paso 2: recoger hacia ST-02 (W8; CR1 C7)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01 con batería 17 %
    Y que u4 tiene ASIGNADA una tarea RECOGER para P-017
    Cuando u4 completa la tarea con estacionId ST-02
    Entonces la tarea queda HECHA
    Y P-017 queda DISPONIBLE en ST-02 con batería 17 %
    Y P-017 tiene reservable = false y la marca "batería baja"
    # batería 17 = 20 − ⌊10 / 3⌋ (CR1 US-7 CA1); 17 < 20 (E1 R6): DISPONIBLE pero no reservable (igual que CR1 US-9 CA1)
    # ST-02: 11 presentes + P-017 = 12; docksLibres = 14 − 12 = 2

  Escenario: CA2 · Recoger hacia una estación llena (W8; CR1 C7)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Y que ST-07 tiene 12 vehículos presentes con B-001 a B-006
    Y que u4 tiene ASIGNADA una tarea RECOGER para P-017
    Cuando u4 completa la tarea con estacionId ST-07
    Entonces recibe el error ESTACION_LLENA
    Y P-017 sigue FUERA_DE_ESTACION en Z-01 y la tarea sigue ASIGNADA
    # ST-07 seed 6 presentes + 6 = 12 = capacidad; docksLibres = 0

  Escenario: CA3 · Recoger hacia una estación no operativa (W8; CR1 C7)
    Dado que P-017 está FUERA_DE_ESTACION en la zona Z-01
    Y que u4 tiene ASIGNADA una tarea RECOGER para P-017
    Cuando u4 completa la tarea con estacionId ST-09
    Entonces recibe el error ESTACION_NO_OPERATIVA
    Y P-017 sigue FUERA_DE_ESTACION en Z-01 y la tarea sigue ASIGNADA
    # ST-09 tiene activa = false; se mantiene el código de CR1 C7 (US-9 CA4)

  Escenario: CA4 · Hilo de P-017, paso 4: recargar al 100 % (W8)
    Dado que P-017 está DISPONIBLE en ST-02 con batería 17 %
    Y que u4 tiene ASIGNADA una tarea RECARGAR para P-017
    Cuando u4 completa la tarea
    Entonces la tarea queda HECHA
    Y P-017 tiene batería 100 %, reservable = true y no tiene la marca "batería baja"
    # W8: RECARGAR pone la batería al 100 %; 100 ≥ 20 (E1 R6)

  Escenario: CA5 · Recargar un patinete que ya no está DISPONIBLE en estación (W8)
    Dado que P-019 está EN_USO con batería 10 %
    Y que u4 tiene ASIGNADA una tarea RECARGAR para P-019
    Cuando u4 completa la tarea
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y la tarea sigue ASIGNADA y P-019 sigue con batería 10 %

  Escenario: CA6 · Recoger un vehículo que ya no está FUERA_DE_ESTACION (W8; CR1 C7)
    Dado que P-017 está DISPONIBLE en ST-02 con batería 17 %
    Y que u4 tiene ASIGNADA una tarea RECOGER para P-017
    Cuando u4 completa la tarea con estacionId ST-02
    Entonces recibe el error VEHICULO_NO_DISPONIBLE
    Y la tarea sigue ASIGNADA
    # CR1 decisión 7: solo se recoge FUERA_DE_ESTACION; las ASIGNADA no las cancela W10
```

### [US-21] Cancelar las tareas pendientes que ya no hacen falta
Parte de la épica E4 (`docs/epicas/E4.md`, cola del operario)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W10

Como OPERARIO quiero que desaparezcan de mi cola las tareas pendientes que ya no son necesarias para no hacer un viaje inútil.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Cancelar las tareas pendientes que ya no hacen falta   # US-21 · Épica E4 · Cambio CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:00
    Y el estado semilla de E1 y las zonas semilla de CR1

  Escenario: CA1 · Los reservables superan el 25 % (W10)   # Origen: ejemplo "varios usuarios devuelven bicis en ST-07"
    Dado que existe una tarea REPONER PENDIENTE para ST-07 creada con B-051 y B-052 reservables
    Y que varios usuarios devuelven B-053 y B-054 en ST-07
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la tarea REPONER de ST-07 pasa a CANCELADA
    # reservables = B-051 a B-054 = 4; 25 % × 12 = 3; 4 no es < 3, la condición ya no se cumple
    # con exactamente 3 reservables (= 25 %) tampoco se cumple (W2: "menos del 25 %")

  Escenario: CA2 · Las tareas ASIGNADA no se tocan (W10)
    Dado que u4 tiene ASIGNADA una tarea REPONER de ST-07
    Y que B-053 y B-054 han sido devueltas en ST-07 y ya hay 4 reservables
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la tarea REPONER de ST-07 sigue ASIGNADA a u4

  Escenario: CA3 · Tarea RECOGER cuyo vehículo ya fue recogido (W10)
    Dado que existe una tarea RECOGER PENDIENTE para P-017
    Y que u4 ha recogido P-017 directamente hacia ST-02 con POST /vehiculos/P-017/recoger
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la tarea RECOGER de P-017 pasa a CANCELADA
    # P-017 ya no está FUERA_DE_ESTACION: la condición de W4 ya no se cumple

  Escenario: CA4 · Tarea RETIRAR cuando vuelven a quedar docks libres (W10)
    Dado que existe una tarea RETIRAR PENDIENTE para ST-02 creada con 13 vehículos presentes
    Y que ahora ST-02 tiene 11 vehículos presentes
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la tarea RETIRAR de ST-02 pasa a CANCELADA
    # docksLibres = 14 − 11 = 3; 10 % × 14 = 1,4; 3 no es < 1,4

  Escenario: CA5 · Si la condición sigue cumpliéndose, la tarea PENDIENTE no se actualiza (W10)
    Dado que existe una tarea REPONER PENDIENTE para ST-07 con cantidad 6 y prioridad ALTA, creada con 0 reservables
    Y que B-051 y B-052 han sido devueltas en ST-07 y ya hay 2 reservables
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la tarea REPONER de ST-07 sigue PENDIENTE con cantidad 6 y prioridad ALTA
    # reservables = 2 < 3: la condición se cumple, así que no se cancela
    # recalculada daría cantidad = 6 − 2 = 4 y prioridad MEDIA, pero no se actualiza: se deja como se creó

  Escenario: CA6 · Fuera de horario no se cancela nada (W1, W10)
    Dado que existe una tarea REPONER PENDIENTE para ST-07 creada con B-051 y B-052 reservables
    Y que el reloj está fijado en el martes 1-dic-2026 a las 23:00
    Y que varios usuarios devuelven B-053 y B-054 en ST-07
    Cuando se ejecuta el proceso de rebalanceo
    Entonces la respuesta indica 0 tareas creadas y 0 tareas canceladas
    Y la tarea REPONER de ST-07 sigue PENDIENTE
    # el proceso no corre a las 23:00 (W1): la tarea obsoleta sigue visible hasta el siguiente proceso
```

### Modifica US-49 · Consultar la disponibilidad de la flota en el panel
Parte de la épica E4 (`docs/epicas/E4.md`), historia entregada en `docs/trabajo/historias-E4.md` (US-49)
Cambio: CR2 (`docs/epicas/CR2.md`)
**Reglas que cubre:** W11
Acción: Modifica. Los escenarios CA1 a CA8 de US-49 no cambian. Se añaden CA9 a CA14. El panel conserva todos sus campos y ganan dos: Tareas abiertas y Tiempo medio de resolución. Solo el `GESTOR` ve el panel (US-49 CA3 y CA4).

Como GESTOR quiero ver cuántas tareas de rebalanceo siguen abiertas y cuánto se tarda en resolverlas para saber si la operación de campo va al día.

Pantalla: «Panel de flota · hoy dd/mm» de US-49, con dos indicadores nuevos en la misma fila: «Tareas abiertas» y «Tiempo medio de resolución» (en minutos).

**Criterios de aceptación (añadidos a US-49)**
```gherkin
# language: es
Característica: Consultar la disponibilidad de la flota en el panel   # US-49 · Épica E4 · Modificada por CR2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA9 · Panel semilla sin tareas (W11)
    Cuando u5 consulta GET /panel con los datos semilla
    Entonces Tareas abiertas es 0 y Tiempo medio de resolución es 0
    Y siguen la disponibilidad 100,0 % (79 de 79), 0 viajes, 0,00 € de ingresos y 1 incidencia abierta (1 GRAVE)
    # sin tareas HECHA el tiempo medio es 0; los campos existentes no cambian

  Escenario: CA10 · Tareas abiertas cuenta PENDIENTE y ASIGNADA (W11)
    Dado que existen 2 tareas PENDIENTE, 1 ASIGNADA, 1 HECHA y 1 CANCELADA
    Cuando u5 consulta GET /panel
    Entonces Tareas abiertas es 3
    # 2 PENDIENTE + 1 ASIGNADA = 3; HECHA y CANCELADA no cuentan

  Escenario: CA11 · Tiempo medio de resolución (W11)
    Dado que hay dos tareas HECHA: una creada a las 08:00 y hecha a las 08:30, y otra creada a las 08:00 y hecha a las 09:00
    Cuando u5 consulta GET /panel
    Entonces Tiempo medio de resolución es 45
    # 30 min y 60 min; (30 + 60) / 2 = 45; se mide de creadaEn a hechaEn

  Escenario: CA12 · El tiempo medio se redondea con la mitad hacia arriba (W11)
    Dado que hay dos tareas HECHA: una creada a las 08:00 y hecha a las 08:30, y otra creada a las 08:00 y hecha a las 08:45
    Cuando u5 consulta GET /panel
    Entonces Tiempo medio de resolución es 38
    # 30 y 45 min; (30 + 45) / 2 = 37,5 → 38 (la mitad sube); minutos enteros

  Escenario: CA13 · Solo cuentan las tareas HECHA de los últimos 7 días (W11)
    Dado que hay dos tareas HECHA: una creada el 24-nov a las 08:10 y hecha el 24-nov a las 09:10, y otra creada el 24-nov a las 08:41 y hecha el 24-nov a las 09:11
    Cuando u5 consulta GET /panel
    Entonces Tiempo medio de resolución es 30
    # ahora − 168 h = martes 24-nov-2026 09:10; la ventana es estrictamente posterior: la primera (hechaEn 09:10) queda fuera
    # solo cuenta la segunda: 09:11 − 08:41 = 30 min

  Escenario: CA14 · Pantalla del panel con los KPI de tareas (W11)
    Dado que hay 3 tareas abiertas y dos tareas HECHA de 30 y 60 minutos en los últimos 7 días
    Cuando u5 abre «Panel de flota»
    Entonces ve «Tareas abiertas 3» y «Tiempo medio de resolución 45 min»
    Y siguen visibles «Disponibilidad», «Viajes hoy», «Ingresos» e «Incidencias»
```

---

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| W1 | El proceso solo se ejecuta entre 07:00 y 22:00 y solo evalúa las estaciones activas | US-14, US-21 CA6 |
| W2 | `REPONER` si los reservables son < 25 % de la capacidad; `cantidad` = ⌈50 % × capacidad⌉ − reservables | US-12 |
| W3 | `RETIRAR` si `docksLibres` < 10 % de la capacidad; `cantidad` = ⌈25 % × capacidad⌉ − `docksLibres` | US-13 |
| W4 | `RECOGER` por cada vehículo `FUERA_DE_ESTACION`; `RECARGAR` por cada patinete `DISPONIBLE` en estación con batería < 20 % | US-15 |
| W5 | Idempotencia: no se crea tarea si hay otra abierta del mismo tipo para la misma estación o vehículo | US-14, US-15 |
| W6 | Prioridad `ALTA`, `MEDIA` o `BAJA`; cola ordenada por prioridad y antigüedad | US-12, US-13, US-15, US-16 |
| W7 | El `OPERARIO` toma una tarea; máximo 3 asignadas a la vez (`ROL_NO_AUTORIZADO`, `CUPO_OPERARIO`) | US-17 |
| W8 | Completar la tarea: `REPONER`, `RETIRAR`, `RECOGER` (CR1 C7) y `RECARGAR` | US-18, US-19, US-20 |
| W9 | `REPONER` y `RETIRAR` necesitan al menos 1 vehículo, en la estación de origen y con docks libres en el destino | US-18, US-19 |
| W10 | Las tareas `PENDIENTE` cuya condición ya no se cumple pasan a `CANCELADA`; las `ASIGNADA` no | US-21 |
| W11 | Panel de E4: KPI "Tareas abiertas" y "Tiempo medio de resolución" (7 días, en minutos) | Modifica US-49 (CA9 a CA14) |

Filas de los ejemplos del CR2: 1 `ST-07` con 2 y con 0 reservables (US-12 CA1 y CA2), 2 `ST-02` con 13 vehículos (US-13 CA1), 3 dos ejecuciones (US-14 CA1), 4 P-018 y P-017 (US-15 CA1), 5 completar con 4 bicis (US-18 CA1), 6 `ESTACION_LLENA` (US-18 CA2), 7 cupo y rol (US-17 CA1 y CA2), 8 tarea cancelada (US-21 CA1): 8/8.
Reglas: 11/11 con historia.

### Decisiones aprobadas
La Puerta 1 de CR2 se aprobó el 3-dic-2026 con 16 respuestas, registradas en la sección «Puerta 1 · CR2» de `.claude/memory/decisiones.md`. Resumen:
- Reservables = `DISPONIBLE` con `reservable = true`, calculado en el proceso; la API de estaciones no cambia (1). Aritmética entera y `cantidad` entera positiva (4).
- Proceso: `POST /api/rebalanceo/ejecutar` para `OPERARIO` y `GESTOR`; fuera de `[07:00, 22:00)` responde sin acción, con 0 creadas y 0 canceladas (2, 3).
- Completar: códigos de W9 y orden rol, tarea, petición, vehículos, docks; menos o más vehículos que `cantidad` vale; ids repetidos u origen igual a la tarea dan `PETICION_INVALIDA`; solo completa el titular (`NO_ES_TITULAR`); nuevos `TAREA_NO_PENDIENTE`, `TAREA_NO_ASIGNADA` y `TAREA_NO_ENCONTRADA` (5, 6, 8).
- Todo rechazo deja tarea y vehículos intactos; `RECARGAR` y `RECOGER` obsoletas dan `VEHICULO_NO_DISPONIBLE`; `RECOGER` mantiene `ESTACION_NO_OPERATIVA` (7, 10, 11).
- Campos: `RECOGER` con `estacionId` nulo; `RECARGAR` guarda la estación (9).
- Cola: `GET /api/tareas?estado`, solo `OPERARIO`, abiertas por defecto, `FILTRO_INVALIDO`, orden por prioridad, `creadaEn` e id, dentro de «Cola del operario» (12).
- Solo bloquean las tareas abiertas; una `PENDIENTE` vigente no se actualiza; las obsoletas se cancelan en el siguiente proceso (13, 14, 16).
- W11: modifica US-49 con los KPI de tareas; 0 sin tareas `HECHA`, minutos enteros con la mitad hacia arriba, ventana estrictamente posterior a ahora − 168 h, de `creadaEn` a `hechaEn`, solo `GESTOR` (15).
