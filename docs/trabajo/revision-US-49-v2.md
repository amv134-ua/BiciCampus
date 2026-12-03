# Revisión US-49 · v2 (W11 de CR2)

Veredicto del `revisor-independiente` (el orquestador lo guarda porque el revisor no tiene Write). Historia US-49 modificada por CR2 (W11, issue #62) · change `us-49-cr2-kpi-tareas` · rama `us-49-cr2-kpi-tareas` · vuelta 1. La v1 (`docs/trabajo/revision-US-49-v1.md`) es la revisión de la entrega original de US-49 en E4.

## VEREDICTO: APROBADO

La Puerta 2 consta en `decisiones.md`. La rama es la correcta y el árbol estaba limpio. `openspec validate` da el change válido, con un aviso de requisito largo que no bloquea.

## Tests y build (ejecutados por el revisor)

- `npm run build`: OK.
- `npm test`: api 761 pasan / 0 fallan (70 ficheros); web 103 pasan / 0 fallan (10 ficheros).
- Sin `.skip`, `.only` ni `.todo`.

## Cobertura de criterios

| Escenario | Test | Estado |
|---|---|---|
| CA1 modificado (semilla con dos campos a 0) | `panel.api.test.ts`, `[US-49] CA1`, con `toEqual` ampliado | OK |
| CA9 panel semilla sin tareas | `panel-tareas.api.test.ts` | OK |
| CA10 tareas abiertas (2 PENDIENTE + 1 ASIGNADA → 3) | API y dominio | OK |
| CA11 tiempo medio (30 y 60 → 45; 0 sin tareas) | API y dominio | OK |
| CA12 redondeo (30 y 45 → 38) | API y dominio; el dominio añade un caso con segundos que comprueba que se promedia antes de redondear | OK |
| CA13 ventana de 7 días: el límite exacto queda fuera (→ 30) | API y dominio | OK |
| CA15 solo cuentan las HECHA | API y dominio | OK |
| UI Pantalla del panel con los indicadores de tareas | `PanelFlota.test.tsx`: «Tareas abiertas 3», «Tiempo medio de resolución 45 min» y los cuatro indicadores existentes | OK |
| UI Sin tareas | `PanelFlota.test.tsx`: 0 y 0 min | OK |

El CA14 de la historia de CR2 («Pantalla del panel con los KPI de tareas») corresponde a los dos escenarios `UI` de la spec del change; no hay un `CA14` como id propio.

## Verificaciones

- Ventana y redondeo: `fin > ahora − 168 h` (estricto); `floor((2·suma + n·60000) / (2·n·60000))` (enteros, mitad hacia arriba, media antes de redondear); 0 sin tareas `HECHA` válidas. `tareasAbiertas` cuenta solo `PENDIENTE` y `ASIGNADA`.
- Reloj: sin `new Date()` ni `Date.now()` en el dominio; solo `new Date(string)` para parsear; `ahora` llega inyectado.
- Campos existentes del panel sin cambios; control de acceso (solo `GESTOR`) sin cambios; `[US-49] CA3` y `CA4` siguen en verde.
- Tests existentes: `git diff` confirma que el único cambio es añadir `tareasAbiertas` y `tiempoMedioResolucionMin` a `CAMPOS` y al `toEqual` de CA1 en `panel.api.test.ts`, y a `PANEL_BASE` en `PanelFlota.test.tsx`. Ninguna línea borrada, ninguna aserción relajada, ningún `it` renombrado.
- Integridad: la rama no toca `openspec/specs`, `package.json`, `package-lock.json`, `.claude` ni `.github`. `tasks.md`: 1.1, 2.1, 2.2, 3.1 y 4.1 marcadas; la 3.2 sigue SIN marcar.

## Hallazgos

- Bloqueantes: ninguno. Mayores: ninguno.
- M1 · MENOR · `apps/api/test/panel-tareas.api.test.ts` y `apps/api/test/panel.api.test.ts`: colisión del id `[US-49] CA9`. El test de CR2 («panel semilla sin tareas») y el original de E4 («sin usuario identificado») llevan el mismo id. No incumple la spec ni la historia de CR2 (que fija CA9 a CA14) y el implementador no podía renombrar el test original. Recomendación: no rechazar; los nombres difieren; registrar la colisión en la Puerta 3. La corrección limpia sería renumerar el escenario original en la historia y la spec base con un change aparte.
- M2 · MENOR: el aviso de `openspec validate` (requisito largo) viene de la spec delta, no del código. Sin acción.

## Informe de seguridad

- Entrada: OK, no hay entrada nueva.
- SQL: OK, `SELECT` fijo sin entrada del usuario.
- Autorización por rol: OK, solo `GESTOR`, sin cambios.
- Web: OK, números en JSX, sin `dangerouslySetInnerHTML`.
- Secretos y ejecución: OK, ninguno en el diff.
- Mensajes de error: OK, no cambian.
- Dependencias: `package-lock.json` no cambia; `npm audit` no necesario.

Spec desviada: ninguna.
