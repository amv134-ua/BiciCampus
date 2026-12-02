# Revisión US-5 · v2 (change de CR1)

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`)

- Historia: US-5 · change `us-5-cr1-estado-invalido` · rama `us-5-cr1-estado-invalido` · vuelta 1 de este change
- La v1 (`docs/trabajo/revision-US-5-v1.md`) es la del change original `us-5-casos-limite-busqueda`.
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:113`; rama correcta, árbol limpio, un único commit de implementación `[US-5]`.

## Tests y build
- `npm run build`: OK.
- `npm test`: 55 pasan / 0 fallan en 5 ficheros.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA7 (CR1) `estado=ROTO` → 422 `FILTRO_INVALIDO` | `apps/api/test/vehiculos.api.test.ts:174`: 422, código exacto y el cuerpo no contiene "ROTO" | OK |
| Refuerzo: `estado=` vacío | `:181`, 422 `FILTRO_INVALIDO` | OK |
| Refuerzo: los cinco estados válidos | `:187`, 200 en los cinco | OK |
| CA4, CA5, CA6 (sin cambios) | tests originales | OK |

## Comprobaciones pedidas
- **422 y código exactos:** `estado` está en el esquema `zod` `queryVehiculos` (`app.ts:19`); el fallo devuelve 422 `{ code: 'FILTRO_INVALIDO', message }` (`app.ts:56-58`). El `estado` vacío falla en `z.enum`.
- **Mensaje sin eco:** fijo ("Algún filtro de búsqueda no es válido."), con test.
- **Tests previos intactos:** el diff de tests solo añade 23 líneas en un `describe` nuevo (`:171-192`); sin borrados ni `.skip`, `.only`, `.todo`.

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **M1 · MENOR** · `app.ts:14`: `ESTADOS as [...]` es un cast de tupla; se podría tipar `ESTADOS` como tupla.

## Integridad
- Sin cambios en `openspec/specs`, settings, hooks, workflows, épicas, semilla ni `package*.json`. Las 4 casillas de `tasks.md` corresponden a trabajo real. La spec delta coincide con CR1 C8 y con `decisiones.md`.

## Informe de seguridad
- `zod`: OK para `estado`. `estacionId` y `soloDisponibles` sin `zod` por decisión de Puerta 2; no explotable.
- SQL parametrizado: OK (el cambio no toca SQL; filtrado en memoria con valores del enum).
- Autorización por rol: no aplica (consulta pública). Web/XSS: no verificado a fondo; el diff no toca web.
- Secretos, `eval`, comandos: OK. Mensajes de error sin trazas ni eco: OK.
- Dependencias: `package-lock.json` sin cambios; `npm audit` no necesario.

**Spec desviada:** ninguna.
