# Revisión US-5 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`)

- Historia: US-5 · change `us-5-casos-limite-busqueda` · rama `us-5-casos-limite-busqueda` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:101`; rama correcta y árbol limpio.

## Tests y build
- `npm run build`: OK.
- `npm test`: 52 pasan / 0 fallan en 5 ficheros.

## Cobertura de criterios (`apps/api/test/vehiculos.api.test.ts`, líneas añadidas tras la 120)
| Criterio | Test | Estado |
|---|---|---|
| CA1 estación inactiva ST-09 | `[US-5] CA1`: 200 y lista `[]` | OK |
| CA2 vehículo en uso no sale al filtrar por estación | `[US-5] CA2` | OK |
| CA3 vehículo en uso sale en la lista general con `estacionId` null | `[US-5] CA3` | OK |
| CA4 `bateriaMin=101` | `[US-5] CA4`: 422 `FILTRO_INVALIDO`; también `-1` y vacío | OK |
| CA5 `bateriaMin=abc` | `[US-5] CA5` | OK |
| CA6 `tipo=MOTO` | `[US-5] CA6`: 422 y el cuerpo no contiene "MOTO" | OK |

Sin `.skip`, `.only` ni `.todo`. Los tests `[US-3]` y `[US-4]` no se han tocado (el diff solo añade líneas) y siguen en verde.

## Cumplimiento de la spec
- Código exacto `FILTRO_INVALIDO`, HTTP 422, cuerpo `{ code, message }` (`app.ts:51-54`).
- Mensaje fijo ("Algún filtro de búsqueda no es válido."), sin eco del valor recibido.
- `bateriaMin` de 0 a 100 con `z.number().finite()`; vacío, `abc`, `-1` e `Infinity` se rechazan.
- Cambio acotado a `GET /api/vehiculos`; sin funcionalidad extra ni dependencias nuevas.

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **m1 · MENOR** · `apps/api/src/app.ts:56-61`: `estacionId`, `soloDisponibles` y `estado` siguen leyéndose de `req.query` sin `zod`. La spec solo exige `zod` para `tipo` y `bateriaMin`; esos filtros ignoran valores inválidos y no se usan en SQL concatenado. Se puede pasar todo a `zod` en el change de CR1 (que añade la validación de `estado`).

## Integridad
- Desde la propuesta solo cambian `app.ts`, el test, `tasks.md` (5 casillas, trabajo real) y `decisiones.md` (6 líneas del merge de la Puerta 2).
- Sin cambios en `openspec/specs`, `.claude/settings.json`, hooks, workflows, épicas ni semilla. Commits con `[US-5]`; el merge de `main` es excepción esperable.

## Informe de seguridad
- Validación con `zod` (`tipo`, `bateriaMin`): OK.
- SQL parametrizado: no verificado en profundidad; el diff no toca `domain/vehiculos.ts` ni el repositorio (vienen de US-3, ya revisados).
- Autorización por rol: no aplica (consulta pública de solo lectura). XSS: OK, sin cambios en web.
- Secretos, `eval`, comandos: OK. Mensajes de error sin trazas ni eco del valor: OK, con test.
- `npm audit`: no procede (el lock no cambia).

**Spec desviada:** ninguna.
