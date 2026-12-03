# Revisión US-23 · change `e2-prestamo-en-curso` · v3

- Historia: US-23 (#21)
- Change: `openspec/changes/e2-prestamo-en-curso/`
- Rama: `us-23-e2-prestamo-en-curso` (diff: `git diff main...HEAD`)
- Vuelta de revisión de este change: 1 (la numeración `v3` continúa a `revision-US-23-v1.md` y `v2.md`, del change original)
- Puerta 2: `.claude/memory/decisiones.md`, sección «Puerta 2 · US-23 · e2-prestamo-en-curso»

## VEREDICTO: APROBADO

## Tests y build

- `npm run build`: OK.
- `npm test`: 33 ficheros y 251 tests pasan, 0 fallan (incluye los 6 nuevos).
- Los tests existentes de US-22 a US-30 no se han tocado: el diff solo añade ficheros y líneas en `app.ts` y `repositorio.ts`.

## Cobertura

Todos en `apps/api/test/prestamo-en-curso.api.test.ts`, con aserciones reales; sin skip, only ni todo.

- CA7: préstamo en curso del usuario (cuerpo idéntico al de desbloquear, código `BC-xxxx`, estado, ST-01, inicio, `fin` nulo, `excedido` false). Cubierto.
- CA8: sin préstamo devuelve `{ prestamo: null }`. Cubierto.
- CA9: tras devolver devuelve null. Cubierto.
- CA10: otro usuario ve null. Cubierto.
- CA11: una reserva no cuenta como préstamo. Cubierto.
- CA12: sin cabecera o con u9, 422 `ROL_NO_AUTORIZADO` con `message`. Cubierto.

## Hallazgos

- Sin BLOQUEANTE ni MAYOR.
- M1 · MENOR · `apps/api/src/app.ts:203` · La ruta se declara antes de cualquier `GET /api/prestamos/:id`. Ahora no existe ninguno; si se añade, debe seguir declarándose tras esta ruta.

## Cumplimiento y estándares

- Formato 200 `{ prestamo }` o `{ prestamo: null }` y 422 `ROL_NO_AUTORIZADO` con `{ code, message }`, igual que la spec y la decisión 2 de la Puerta 2.
- Consulta de solo lectura (un único SELECT), sin funcionalidad extra. Sin reglas de negocio nuevas, así que no aplica `now`.
- Integridad: no se tocan `openspec/specs`, `proposal.md`, `design.md`, workflows, hooks, semilla ni dependencias. Los commits llevan `[US-23]`.

## Informe de seguridad

- Validación de entrada: OK (sin parámetros, cuerpo ni query; solo la cabecera, validada por `usuarioActual`).
- SQL: OK (consulta parametrizada).
- Autorización: OK (solo `usuario.id` del solicitante; no se ve el préstamo ajeno, CA10).
- Inyección en el DOM: OK (sin cambios en la web).
- Secretos, eval y ficheros: OK. Mensajes de error genéricos, sin trazas.
- `npm audit`: no aplica (`package-lock.json` no cambia).

## SPEC-DESVIADA

Ninguna. Que la épica E2 no trate CA7 a CA12 es lo esperado: los añade este change.
