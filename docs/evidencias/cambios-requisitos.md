# Cambios de requisitos

Cómo entraron CR1 y CR2 en el sistema de agentes. Todo sale del repo (`.claude/memory/decisiones.md`, `docs/trabajo/historias-CR1.md`, `openspec/changes/archive/`, `docs/trabajo/revision-*.md`, PR e issues de GitHub). Lo que no consta se marca como **no medido** o **pendiente**; no se estima nada.

El camino es el mismo que el de una épica (`/ciclo CR<n>`): descarga íntegra en `docs/epicas/`, `analista-requisitos`, Puerta 1, `planificador`, un change de OpenSpec por historia que **modifica** las specs vigentes (no sustituye la épica), Puerta 2, `implementador`, `revisor-independiente`, Puerta 3 y `entregador`. No se rediseñó ningún agente para absorber el cambio; solo se adaptaron `/ciclo` y los agentes para admitir `Modifica` / `Nueva` / `Retira`, ramas `us-<n>-cr<k>-<slug>` y `tipo_pr: cr` (commits `f2a8ada` y `bcff8b7`, 2-dic 19:46 y 19:57).

## CR1 · Zonas y devolución libre

| Dato | Valor |
|---|---|
| Publicación | 2-dic-2026, 17:45 (`docs/epicas/CR1.md`, commit `185b25e`) |
| Quién lo analizó | `analista-requisitos`, orquestado por `/ciclo` → `docs/trabajo/historias-CR1.md` |
| Puerta 1 | Aprobada por una persona el 2-dic-2026 (commit `f2a8ada`, 19:46); sección «Puerta 1 · CR1» de `decisiones.md` con 11 decisiones |
| Planificación | `planificador`: issues de US-1, US-3 y US-5 (#1, #3, #5) y de las nuevas (#6 a #10 y #12) |
| Coste | No medido (`budget.js report` da el coste por sesión, no por CR) |
| Estado | **Completo** el 3-dic-2026: las once historias de CR1 (US-1, US-3 y US-5 modificadas; US-6 a US-11 nuevas) están implementadas, revisadas y fusionadas en `main`; sus issues (#6 a #10 y #12) están cerrados |

### Historias afectadas

Se mantiene la numeración: ninguna historia existente se renumera.

| Historia | Acción | Issue | Cambio |
|---|---|---|---|
| US-1 | Modifica | #1 | Se añade CA8: un patinete `FUERA_DE_ESTACION` no ocupa dock ni cuenta como disponible |
| US-3 | Modifica | #3 | Se añaden CA7 a CA10 (filtro `estado`, `soloDisponibles`, `zonaId` y `zonaNombre`) |
| US-5 | Modifica | #5 | Se añade CA7: `estado` inválido → `FILTRO_INVALIDO` |
| US-2, US-4 | Sin cambio | #2, #4 | La ficha solo muestra vehículos presentes y la batería baja no depende del estado |
| US-6 | Nueva | #6 | Crear y consultar zonas |
| US-7 | Nueva | #7 | Devolver un patinete en zona libre, con recargo de 1,00 € |
| US-8 | Nueva | #8 | Rechazar la devolución libre (6 escenarios: CA1, CA4, CA6 a CA9) |
| US-9 | Nueva | #9 | Recoger un vehículo fuera de estación |
| US-10 | Nueva | #10 | Impedir reservar y desbloquear un vehículo fuera de estación |
| US-11 | Nueva | #12 | Limitar a 3 las devoluciones libres por usuario en 168 h (escenarios movidos desde US-8; el issue es #12 porque #11 lo ocupa una PR) |
| (ninguna) | Retira | — | Ninguna historia queda obsoleta |

Decisión de la Puerta 1: el límite de 3 devoluciones libres pasó de US-8 a US-11; US-8 conserva sus números de CA (con huecos) para no renumerar.

### Changes de OpenSpec y specs afectadas

| Change | Historia | Spec | Tipo | Estado |
|---|---|---|---|---|
| `us-1-listar-estaciones` (change original, ya con CA8 y las zonas en la semilla) | US-1 | `estaciones` | CA8 incorporado en el change original | Archivado 2-dic, PR #11 |
| `us-3-cr1-fuera-de-estacion` | US-3 | `vehiculos` | MODIFIED: «Búsqueda de vehículos con filtros combinables», «Vehículos de la búsqueda ordenados por id» | Archivado 2-dic, PR #15 |
| `us-5-cr1-estado-invalido` | US-5 | `vehiculos` | MODIFIED: «Filtros inválidos rechazados» | Archivado 2-dic, PR #19 |
| `us-6-crear-zona` | US-6 | `zonas` (y `usuarios`) | ADDED: consulta, alta por GESTOR, id y nombre, validación, aparece en la consulta, identificación del usuario demo | Archivado 2-dic, PR #16 |
| `us-7-devolver-en-zona-libre` | US-7 | `devoluciones` | ADDED: devolver en zona libre, solo patinetes, recargo; MODIFIED: cuerpo de la devolución, orden de validación | Archivado 3-dic, PR #67 fusionada |
| `us-8-rechazos-devolucion-libre` | US-8 | `devoluciones` | ADDED: zona debe existir, zona prohibida; MODIFIED: orden de validación | Archivado 3-dic, PR #69 fusionada |
| `us-9-recoger-fuera-de-estacion` | US-9 | `recogida` (nueva) | ADDED: recoger, solo operario, solo fuera de estación, estación operativa y con dock, orden | Archivado 3-dic, PR #70 fusionada |
| `us-10-impedir-reservar-fuera-de-estacion` | US-10 | `reservas`, `prestamos` | MODIFIED: «Solo se reserva un vehículo disponible», «Solo se desbloquea un vehículo disponible» | Archivado 3-dic, PR #72 fusionada |
| `us-11-limitar-devoluciones-libres` | US-11 | `devoluciones` | ADDED: límite de 3 devoluciones libres en 168 h (`DEVOLUCION_LIBRE_BLOQUEADA`); MODIFIED: orden de validación | Archivado 3-dic, PR #75 fusionada |

Las PR se fusionaron el 3-dic en este orden: #67 (US-7), #69 (US-8), #70 (US-9), #75 (US-11) y #72 (US-10). US-7 usó `Refs #7` porque debía fusionarse junto con US-8 (hasta US-8 no se rechaza una zona inexistente o prohibida); #69 cerró #7 y #8. Las de US-9, US-10 y US-11 usaron `Closes` (#9, #10 y #12). La PR #67 dejó anotado un caso sin historia: un patinete devuelto en zona libre con una avería grave abierta (US-40) queda `FUERA_DE_ESTACION`; sigue sin decidir.

### Tests actualizados

- **No se invalidó ningún test existente** (así lo preveía el «Impacto» de `historias-CR1.md`): los escenarios de US-1 a US-5 parten de la semilla, que no tenía vehículos fuera de estación.
- US-3: `apps/api/test/vehiculos.api.test.ts` gana `[US-3] CA7` a `CA10`; el diff solo añade líneas y los CA1 a CA6 quedan intactos (`docs/trabajo/revision-US-3-v2.md`; 42 tests en verde en esa revisión). `vehiculos.domain.test.ts` cubre el filtro `estado` y la zona nula.
- US-5: `[US-5] CA7` (estado inválido, estado vacío, los cinco estados válidos); solo añade 23 líneas (`revision-US-5-v2.md`).
- US-1: `[US-1] CA8` en `apps/api/test/estaciones.api.test.ts`.
- US-6: `[US-6] CA1` a `CA4` en `zonas.api.test.ts`. Veredicto: `docs/trabajo/revision-US-6-v1.md`.
- US-7 a US-11: tests nuevos con su id de historia (US-11: `[US-11] CA1` a `CA7`); los veredictos están en `docs/trabajo/revision-US-7-v1.md` a `revision-US-11-v1.md`, todos APROBADO en la vuelta 1. La revisión de US-10 cuenta 517 tests en verde en su rama.


## CR2 · Rebalanceo y tareas del operario

| Dato | Valor |
|---|---|
| Publicación | 2-dic-2026, 18:15 (`docs/epicas/CR2.md`, commit `b47c51e`, 18:27) |
| Quién lo analizó | `analista-requisitos`: `docs/trabajo/historias-CR2.md` (borrador con 16 dudas abiertas; tras la Puerta 1, el mismo agente retocó el documento: sin `PENDIENTE:`, «Decisiones aprobadas» y W11 como «Modifica US-49») |
| Puerta 1 | Aprobada expresamente por el usuario el 3-dic-2026 («aprobado con estas 16 respuestas»); sección «Puerta 1 · CR2» de `.claude/memory/decisiones.md` |
| Planificación | `planificador`: issues **#78 a #87** creados (US-12 a US-21; todos `historia`, `prioridad:media`, talla y `cr2`) y **#62** (US-49) editado con un comentario de Impacto |
| Estado | **Completo**: las 10 historias nuevas (US-12 a US-21) y el cambio sobre US-49 (W11) están entregados; las PR de `us-18-completar-tareas` y `us-49-cr2-kpi-tareas` están pendientes de fusión |

### Historias afectadas

| Historia | Acción | Issue | Estado |
|---|---|---|---|
| US-12 Generar tareas de reposición | Nueva | #78 | Entregada: PR #88 |
| US-13 Generar tareas de retirada | Nueva | #79 | Entregada: PR #90 (change agrupado con US-15) |
| US-14 Ejecutar el proceso de rebalanceo | Nueva | #80 | Entregada: PR #89 |
| US-15 Generar tareas de recogida y recarga | Nueva | #81 | Entregada: PR #90 |
| US-16 Consultar la cola de tareas | Nueva | #82 | Entregada: PR de `us-16-cola-tomar-cancelar-tareas` (change agrupado con US-17 y US-21) |
| US-17 Tomar una tarea | Nueva | #83 | Entregada: PR de `us-16-cola-tomar-cancelar-tareas` (change agrupado con US-17 y US-21) |
| US-18 Completar una tarea de reposición | Nueva | #84 | Entregada: PR de `us-18-completar-tareas` (change agrupado con US-19 y US-20) |
| US-19 Completar una tarea de retirada | Nueva | #85 | Entregada: PR de `us-18-completar-tareas` (change agrupado con US-19 y US-20) |
| US-20 Completar tareas de recogida y recarga | Nueva | #86 | Entregada: PR de `us-18-completar-tareas` (change agrupado con US-19 y US-20) |
| US-21 Cancelar las tareas pendientes | Nueva | #87 | Entregada: PR de `us-16-cola-tomar-cancelar-tareas` (change agrupado con US-17 y US-21) |
| US-49 Panel de flota (W11: KPI «Tareas abiertas» y «Tiempo medio de resolución») | Modifica | #62 | Entregada: PR de `us-49-cr2-kpi-tareas` (change `2026-12-03-us-49-cr2-kpi-tareas`; `Refs #62`, el issue ya estaba cerrado) |
| US-1 a US-11 | Sin cambio | | |
| (ninguna) | Retira | | |

Las PR #88, #89 y #90 se apoyaban una en otra (la #89 partía de la rama de la #88 y la #90 de la de la #89) y se fusionaron en ese orden el 3-dic-2026 (CI en verde en cada una; para fusionar la #89 y la #90 hubo que traer `main` a su rama, sin conflictos de contenido).

### Changes de OpenSpec abiertos y archivados

| Change | Historias | PR | Qué hace a la spec `tareas` |
|---|---|---|---|
| `us-12-generar-tareas-reposicion` | US-12 | #88 | Nace la capacidad `tareas` (ADDED): proceso de rebalanceo y `REPONER` |
| `us-14-ejecutar-rebalanceo` | US-14 | #89 | MODIFIED «Ejecutar el proceso» y ADDED «Idempotencia» (horario y W5) |
| `us-13-tareas-retirar-recoger-recargar` | US-13 y US-15 | #90 | ADDED `RETIRAR`, `RECOGER` y `RECARGAR`; MODIFIED los dos requisitos anteriores |
| `us-16-cola-tomar-cancelar-tareas` | US-16, US-17 y US-21 | #92 | ADDED cola, tomar y cancelar obsoletas; MODIFIED «Ejecutar el proceso de rebalanceo» (`tareasCanceladas` real); ADDED 2 requisitos a `interfaz-web` |
| `us-18-completar-tareas` | US-18, US-19 y US-20 | (esta PR) | ADDED 4 requisitos a `tareas` (completar `REPONER`, `RETIRAR`, `RECOGER` y `RECARGAR`); ADDED 1 requisito a `interfaz-web` |

Los cuatro primeros están archivados y en `main`; `us-18-completar-tareas` está archivado en su rama (`openspec/changes/archive/2026-12-03-us-18-completar-tareas/`), pendiente de fusión. Un cambio de una línea en el helper `abrirCola` de `apps/web/src/ColaOperario.test.tsx` (ruta por defecto `GET /api/tareas` → `[]`) no altera ninguna aserción.

### Tests actualizados

- **Ocho tests vigentes de US-12 y US-14 cambiaron de aserción** (change `us-13-tareas-retirar-recoger-recargar`, decisión 7 del design y su enmienda): al añadir `RECARGAR`, el proceso con la semilla crea también las tareas de P-018, P-019 y P-020. `[US-12] CA6` pasa de 1 a 3 tareas creadas; `[US-14] CA9` de 1 a 3 (previsto desde la Puerta 2 de US-14) y `[US-14] CA2` de 0 a 2; `[US-12] CA1`, `CA2` y `[US-14] CA6` filtran por `tipo === 'REPONER'`; `[US-12] CA4` y `[US-14] CA10` cambian el recuento. El revisor comprobó que no se relajó ninguna otra aserción (`docs/trabajo/revision-US-13-v1.md`). Las historias no cambiaron.
- La API pasa 663 tests tras el último change; los de la web no se pudieron ejecutar en esta máquina por falta de dependencias (nota en cada PR; lo confirmará el CI).
- **US-18 a US-20 (`us-18-completar-tareas`):** tests nuevos `[US-18] CA1` a `CA15`, `[US-19] CA1` a `CA7`, `[US-20] CA1` a `CA7` y `[US-n] UI …`. Dos cambios en lo existente, ambos sin debilitar aserciones (`docs/trabajo/revision-US-18-v1.md`): el helper `abrir` de `apps/web/src/SeccionTareas.test.tsx` (ahora responde `GET /api/estaciones` con 4 estaciones y recibe el parámetro `usuario`, por defecto `u4`) y el texto de `NO_ES_TITULAR` en `apps/web/src/errores.ts` (ahora genérico: «el préstamo o la tarea»). Veredicto: 748 tests de la API y 101 de la web en verde. Hallazgos menores MENOR-1 (rama `!e.destino` casi inalcanzable en `validarMovimiento`) y MENOR-2 (mensaje genérico de `NO_ES_TITULAR`), aceptados como no bloqueantes.
- **Prueba manual 4.3 de US-18:** la hizo Andrés el 3-dic-2026 con `npm run dev` y pasa (completar una `REPONER` con bicis de otra estación, error a la vista, `RECARGAR` con batería al 100 %, 360 px sin desbordamiento).

- **W11 sobre US-49 (`us-49-cr2-kpi-tareas`):** tests nuevos `[US-49] CA9` a `CA13`, `CA15` y `[US-49] UI` x2 (`panel-tareas.api.test.ts`, `panel-tareas.domain.test.ts`, `PanelFlota.test.tsx`). Único cambio en tests existentes: `CAMPOS` y `toEqual` de `[US-49] CA1` en `apps/api/test/panel.api.test.ts` y `PANEL_BASE` en `apps/web/src/PanelFlota.test.tsx`, solo con los dos campos nuevos (el revisor confirmó que no se borró ni relajó ninguna aserción). Veredicto `docs/trabajo/revision-US-49-v2.md`: APROBADO, 761 tests de la API y 103 de la web en verde. Hallazgos menores M1 (colisión del id `[US-49] CA9` entre el test original de E4 y el de CR2) y M2 (aviso de `openspec validate` por requisito largo en la spec delta), aceptados sin rechazar.
- **Prueba manual 3.2 de W11:** hecha con `npm run dev` a las 16:34 del 3-dic-2026, comunicada por el usuario, todo OK (semilla con Tareas abiertas 0 y Tiempo medio 0 min; rebalanceo con u4 crea 3 `RECARGAR` y el panel pasa a 3; u4 toma y completa TA-0001 en 13 s y quedan 2 abiertas con Tiempo medio 0 min; u1 y u4 no ven el botón del panel; 360 px sin desbordamiento).

### Incidentes del cambio (para el jurado)

- **Estado de `Tarea` mal definido en US-12:** el esquema usaba `EN_CURSO` en lugar de `ASIGNADA` (diccionario de CR2, W5, W7 y W8). La revisión v1 de US-12 lo dio por bueno y lo detectó el `implementador` de US-14 al devolver `SPEC-DESVIADA` en lugar de inventar. Se corrigió en la PR #88 (commit `56bfa70`, con migración de bases locales), revisó `revisor-independiente` (`revision-US-12-v2.md`) y lo aprobó una persona. Lección anotada.
- **Design de US-13 incompleto:** omitió 4 tests vigentes cuyas aserciones también se rompían por el recuento de `RECARGAR`. El `implementador` volvió a devolver `SPEC-DESVIADA`; se amplió el design con aprobación expresa (enmienda de la Puerta 2) y se anotó la lección (grep de todas las aserciones sobre `listarTareas` y `tareasCreadas`).

### Coste

Coste medido con `node .claude/hooks/budget.js report` el 3-dic-2026 a las 13:53 en la máquina de Ivan: **43.84 $ de 50 $ (88 %) · 4 sesiones**. El informe da el coste por sesión, no por cambio de requisitos: no se reparte entre CR2 y el resto, y no se estima. Ver `docs/evidencias/coste.md`.
