# Design

## Context

US-12 (PR #88) y US-14 (PR #89), sin fusionar al escribir esto, dejan la capacidad `tareas` con la tabla `tarea` (estado `PENDIENTE`, `ASIGNADA`, `HECHA`, `CANCELADA`), `domain/rebalanceo.ts` (`reservablesDe`, `evaluarReposicion`, `hayTareaAbierta` por estación o vehículo, `siguienteIdTarea`) y `ejecutarRebalanceo(db, ahora)` en `repositorio.ts` (horario e idempotencia ya aplicados). La rama de este change parte de la de US-14. Decisiones de la Puerta 1 de CR2 (1, 4, 9, 13) incorporadas.

## Goals / Non-Goals

**Goals:** generar `RETIRAR` (US-13), `RECOGER` y `RECARGAR` (US-15) con prioridad W6 y la idempotencia W5 por estación o por vehículo.

**Non-Goals:** cancelación W10 (US-21), cola, toma y completado (US-16 a US-20), KPI del panel (US-49), pantalla.

## Decisions

1. **Aritmética entera (decisión 4):** `RETIRAR` si `10 × docksLibres < capacidad`; `cantidad = ⌊(capacidad + 3) ÷ 4⌋ − docksLibres` (equivale a `⌈capacidad ÷ 4⌉`); prioridad `ALTA` solo con `docksLibres` 0. Con las capacidades de la semilla ninguna estación cumple la condición (ST-01: 2 libres de 16; ST-03: 2 de 14; el resto, más), así que la semilla sigue sin generar `RETIRAR`.
2. **`docksLibres` y vehículos presentes:** se reutiliza `vehiculosPresentes` de `domain/estaciones.ts` (los de la tabla con `estacion_id` de la estación, cualquier estado), la misma base que `docksLibres` de US-1. Un `AVERIADO` ocupa dock; los `EN_USO` y `FUERA_DE_ESTACION` no tienen estación.
3. **Funciones puras en `domain/rebalanceo.ts`:** `evaluarRetirada({ capacidad, docksLibres })` → `{ cantidad, prioridad } | null`; `vehiculosARecoger(vehiculos)` (los `FUERA_DE_ESTACION`) y `patinetesARecargar(vehiculos)` (`PATINETE`, `DISPONIBLE`, con estación y batería < 20, con su `estacionId`). La batería nula no se considera baja.
4. **Orden de evaluación y de ids (decidido aquí):** una sola transacción; primero, por cada estación activa en orden de id, `REPONER` y luego `RETIRAR`; después `RECOGER` por vehículo en orden de id y por último `RECARGAR` por vehículo en orden de id. Así los ids `TA-NNNN` son deterministas. Una estación puede generar `REPONER` y `RETIRAR` a la vez (muchos averiados con pocos reservables): las condiciones son independientes y W5 es por tipo.
5. **Idempotencia (W5):** se reutiliza `hayTareaAbierta` con `{ tipo, estacionId }` para `REPONER` y `RETIRAR` y con `{ tipo, vehiculoId }` para `RECOGER` y `RECARGAR`; cada tarea creada se añade a la lista de abiertas de la ejecución. No se modifica el código de la función.
6. **`RECOGER` y vehículos de estaciones inactivas:** `RECOGER` no depende de ninguna estación (el vehículo está en una zona). `RECARGAR` solo mira patinetes en estaciones activas (misma lectura de las estaciones activas que `REPONER`), porque W1 evalúa solo las estaciones activas.
7. **Cambios en escenarios vigentes (el recuento sube porque la semilla tiene 3 patinetes con batería < 20):**
   - `[US-12] CA6`: de 1 a 3 tareas creadas (`REPONER` de ST-07 y `RECARGAR` de P-019 y P-020; P-018 está `EN_USO`).
   - `[US-14] CA9`: de 1 a 3, como estaba previsto (decisión 3 de la Puerta 2 de US-14).
   - `[US-14] CA2`: de 0 a 2 tareas creadas (la `REPONER` no se duplica, pero se crean las 2 `RECARGAR`). El «Entonces» de la historia («no se crea una segunda tarea `REPONER`») sigue siendo cierto.
   - Escenarios Gherkin que no cambian: `[US-12] CA1` a `CA5`, `[US-14] CA1`, `CA3`, `CA4`, `CA5`, `CA6`, `CA7` y `CA10` (comprueban una tarea concreta, el 0 y 0 fuera de horario o el rechazo de rol, que siguen siendo ciertos; `CA10` solo cambia en el test, ver abajo).
   - Tests que cambian de aserción: en `rebalanceo.api.test.ts`, `[US-12] CA4` (con la semilla sin cambios la respuesta ya no es `{0,0}`: ahora cuenta 3 `RECARGAR`; sigue sin haber `REPONER`) y `CA6` (1 → 3); en `rebalanceo.horario.api.test.ts`, `[US-14] CA2` (0 → 2) y `CA9` (1 → 3).
   - **Enmienda tras el `SPEC-DESVIADA` del implementador (Puerta 2, enmienda):** también cambia la forma de afirmar, sin cambiar el escenario, en `[US-12] CA1` y `CA2` (en vez de comparar el listado completo de tareas o su longitud, filtran por `tipo === 'REPONER'`), `[US-14] CA6` (filtra por `REPONER`) y `[US-14] CA10` (`tareasCreadas` 1 → 3 y filtro por `REPONER` para comprobar la `PENDIENTE` de ST-07). El resto de aserciones de esos tests no se relaja. Las historias no cambian.
8. **Datos de los tests (decisión 8 de E1):** `FUERA_DE_ESTACION` de P-017 (zona `Z-01`, `estacion_id` nulo, batería 17) y P-017 `DISPONIBLE` en ST-02 con 17 % se preparan con SQL en el «Dado»; US-20 no existe aún. Las 13 y 12 presencias de ST-02 se preparan moviendo vehículos con SQL.
9. **Sin pantalla:** US-13 y US-15 no muestran ni piden datos; la sección de tareas en «Cola del operario» es de US-16.

## Risks / Trade-offs

- [Este change modifica escenarios de US-12 y US-14 aún sin fusionar] → la rama parte de la de US-14 y las PR #88 y #89 deben fusionarse antes; MODIFIED copia íntegros los requisitos afectados.
- [`RECARGAR` y `REPONER` coinciden en la semilla: un solo proceso crea 3 tareas] → es lo que pide la historia (`[US-14] CA9`); los ids siguen el orden de la decisión 4.
- [Una estación con `REPONER` y `RETIRAR` a la vez] → se acepta (W5 por tipo); sin escenario propio, es un caso raro.
