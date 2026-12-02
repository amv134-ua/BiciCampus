# Revisión US-27 · v1

**VEREDICTO: APROBADO**
Historia: US-27 · change `us-27-devolver-en-estacion` · rama `us-27-devolver-en-estacion` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test`: 26 ficheros, 210 tests pasan / 0 fallan.
- La Puerta 2 consta en `.claude/memory/decisiones.md`.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 (09:10 → 09:50, ST-05) | `apps/api/test/devolucion.api.test.ts`, `[US-27] CA1` (+ dominio) | OK |
| CA2 (31 min) | API `CA2` y dominio `CA2` | OK |
| CA3 (después de las 22:00) | API `CA3` (35 min, ST-01) | OK |
| Préstamo inexistente (404 `PRESTAMO_NO_ENCONTRADO`) | API | OK |
| Usuario no identificado (422 `ROL_NO_AUTORIZADO`) | API | OK |
| Cuerpo sin estación (422 `PETICION_INVALIDA`) | API | OK |

Sin `.skip`, `.only` ni `.todo`.

## Tests originales modificados
`prestamos.api.test.ts:39` y `prestamos.domain.test.ts:61` solo ganan `zonaDestinoId: null`. Lo exige el delta de spec de `prestamos`; no se borra ni relaja nada. No es debilitamiento.

## Puntos pedidos
- Atomicidad: `devolverPrestamo` usa `db.transaction` con los dos UPDATE; consultas parametrizadas.
- Minutos: `finalizarPrestamo` usa `Math.ceil(ms/60000)`; función pura con `ahora` inyectado.
- Horario: la ruta no aplica regla de horario (CA3 lo demuestra).
- Integridad: el diff toca solo `apps/` y casillas de `tasks.md`; sin cambios en specs, proposal, design, `package*.json`, `.claude` ni workflows.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `app.ts` (~200-212): un `estacionId` inexistente no se valida contra la tabla `estacion` (con FK activas daría 500). La spec no lo pide; **US-28 debe cubrirlo** (CA4 `ESTACION_NO_OPERATIVA`).
- M2 · MENOR: la ruta no comprueba rol ni titular; es el alcance de la spec, US-28 añade titular, estación y dock.
- M3 · MENOR: `prestamoPorId` y `devolverPrestamo` seguidos no son atómicos entre sí y no hay `PRESTAMO_NO_EN_CURSO`; carrera teórica (better-sqlite3 síncrono), cubierta por US-28.

## Informe de seguridad
Validación zod y regex del `:id`, SQL parametrizado, autorización (usuario identificado; titular en US-28), web, secretos/eval, mensajes de error y dependencias: OK en el alcance de la spec. `package-lock.json` sin cambios.

## Spec desviada
Ninguna. US-27 y US-28 se fusionan juntas.
