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
| Quién lo analizó | **Pendiente**: no hay `docs/trabajo/historias-CR2.md` |
| Puerta 1 | **Pendiente**: no hay sección «Puerta 1 · CR2» en `decisiones.md` |
| Historias afectadas | **Pendiente** (Modifica / Nueva / Retira). Solo consta que `decisiones.md` reserva US-12 a US-21 para el análisis de CR2 y que no existen issues con esos números |
| Changes de OpenSpec | **Pendiente**: ninguno abierto |
| Tests actualizados | **Pendiente** |
| Coste | No medido |
| Estado | **Pendiente** |

Lo que sí consta en el repo sobre CR2:

- La regla W11 (KPI «Tareas abiertas» y «Tiempo medio de resolución» en el panel de E4) obliga a un futuro change que **modifique** la spec `panel`, ya vigente tras el change `us-49-panel-de-flota` (PR #68). El orden de E4 (panel antes que la cola del operario) se eligió por eso.
- La Puerta 2 de US-49 manda comprobar `docs/epicas/CR2.md` antes de decidir `Closes` o `Refs` (W11 añade KPI al panel en un change futuro).
- W8 (`RECOGER` con `estacionId`, CR1 C7) depende de US-9 (recoger fuera de estación), cuya PR #70 ya está fusionada.
