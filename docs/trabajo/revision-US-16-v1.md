# Revisión US-16 · v1

Veredicto del `revisor-independiente` (el orquestador lo guarda porque el revisor no tiene Write). Historia US-16 (agrupa US-17 y US-21) · change `us-16-cola-tomar-cancelar-tareas` · rama `us-16-cola-tomar-cancelar-tareas` · vuelta 1.

## VEREDICTO: APROBADO

Comprobaciones previas: la Puerta 2 consta en `decisiones.md`. La rama es la correcta y el árbol está limpio. Los commits de implementación llevan el prefijo `[US-16]`; el del change y el merge de `main` no lo llevan, y no es un defecto de la implementación.

## Tests y build

- `npm run build` (api y web): OK.
- `npm test`: api 700 pasan / 0 fallan (65 ficheros); web 94 pasan / 0 fallan (10 ficheros).

## Cobertura de criterios

Todos los tests asertan lo que dice su escenario; no hay `.skip`, `.only` ni `.todo`.

- US-16 CA1 a CA8, CA10 y CA11: `apps/api/test/cola-tareas.api.test.ts` (CA1, CA2 y CA8 también en `cola-tareas.domain.test.ts`). CUBIERTO.
- US-17 CA1 a CA7: `cola-tareas.api.test.ts` (CA1, CA5 y CA6 también en dominio). CUBIERTO.
- US-21 CA1 a CA9: `apps/api/test/cancelar-tareas.api.test.ts`. CA3 usa la recogida real con `POST /api/vehiculos/P-017/recoger`; CA8 comprueba `{ tareasCreadas: 3, tareasCanceladas: 1 }`. CUBIERTO.
- Escenarios de la sección MODIFIED (US-12 CA5 y CA6; US-14 CA3, CA4, CA6, CA7 y CA9): los cubren los tests ya existentes, en verde. `git diff -- '*.test.ts' '*.test.tsx'` no tiene ninguna línea eliminada.
- UI (`SeccionTareas.test.tsx`, `errores.test.tsx`): tabla de tareas, «Tomar» y mensajes de error.

## Verificaciones específicas

- Orden y códigos: rol → `ROL_NO_AUTORIZADO` (422) antes del filtro y del id; filtro con `z.enum` (el vacío falla) → `FILTRO_INVALIDO` (422); tomar: id inválido o inexistente → `TAREA_NO_ENCONTRADA` (404) → `TAREA_NO_PENDIENTE` (409) → `CUPO_OPERARIO` (409).
- Atomicidad: `tomarTarea` relee, cuenta las `ASIGNADA` y actualiza dentro de `db.transaction`; un rechazo no escribe nada.
- Cancelar: ignora todo lo que no sea `PENDIENTE` (el `UPDATE` lleva además `AND estado = 'PENDIENTE'`), no actualiza `cantidad` ni `prioridad`, salta las estaciones inactivas, comprueba el horario antes de tocar nada y reutiliza las funciones de creación (`tareaVigente`), todo en una transacción y antes de crear.
- Integridad: `openspec/specs` sin cambios; sin cambios en `package*.json`, `.claude/` ni `.github/`. `tasks.md`: la 4.3 sigue SIN marcar.
- Cambio de una línea en el helper `abrirCola` de `apps/web/src/ColaOperario.test.tsx`: añade una ruta por defecto `GET /api/tareas` → `[]`. No altera ninguna aserción de `[US-46]`, `[US-47]` ni `[US-48]`. Aceptado.

## Hallazgos

- Bloqueantes: ninguno. Mayores: ninguno.
- M1: `estadoTareaValido` está definida en el dominio pero la ruta valida con `z.enum` y no la usa. Código muerto, sin efecto.
- M2: las `RECARGAR` de una estación inactiva no se cancelan (se saltan por `estacionId`). Coherente con `[US-21] CA9`; sin escenario que lo contradiga.
- M3: la casilla 4.3 (prueba manual) sigue pendiente de una persona; debe constar en la PR.

## Informe de seguridad

- Validación de entrada: OK (`zod` para `estado` y para el id de ruta).
- SQL: OK, todas las consultas parametrizadas.
- Autorización por rol: OK, ambos endpoints exigen `OPERARIO`; el cupo y la asignación usan el usuario de la cabecera.
- Web: OK, sin `dangerouslySetInnerHTML` ni `innerHTML`; el id se codifica con `encodeURIComponent`.
- Secretos y ejecución: OK, sin secretos, `eval` ni acceso a ficheros con entrada del usuario.
- Mensajes de error: OK, genéricos y sin trazas.
- Estándares: OK, sin `new Date()` ni `Date.now()` en `domain/rebalanceo.ts`; reglas como funciones puras.
- Dependencias: `npm audit` no ejecutado; el diff no cambia `package-lock.json`.

Spec desviada: ninguna.
