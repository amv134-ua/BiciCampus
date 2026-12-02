# Revisión US-6 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-6 · change `us-6-crear-zona` · rama `us-6-crear-zona` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:85`; rama correcta; solo queda sin seguimiento `docs/trabajo/historias-CR2.md` (ajeno a la historia, ignorado).

## Tests y build (Node 22.23.5)
- `npm run build`: OK (tsc de api y web, vite build).
- `npm test`: 62 pasan / 0 fallan en 8 ficheros. Sin `.skip`, `.only` ni `.todo` en los tests de zonas.
- Tests originales intactos: `git diff main...HEAD --name-status` solo añade (A) `zonas.api`, `zonas.domain` y `zonas.repositorio`. Los de US-1 a US-3 siguen en verde. Mover `express.json()` del ámbito global a `POST /api/zonas` no los afecta: sus rutas son GET y no leen cuerpo.

## Cobertura de criterios (`apps/api/test/zonas.api.test.ts`)
| Escenario | Test | Estado |
|---|---|---|
| CA1 zonas semilla | línea 19, `toEqual` con las 3 zonas | OK |
| CA2 el GESTOR crea | línea 31 | OK |
| CA3 otro rol | línea 42: u1 y u4 dan 422 `ROL_NO_AUTORIZADO` y la lista sigue en 3 zonas | OK |
| CA4 aparece al consultar | línea 54: 4 zonas | OK |
| Nombre con espacios y duplicado | línea 62 | OK |
| `Z-99` → `Z-100` | línea 72, y en dominio y repositorio | OK |
| Cuerpo inválido | líneas 80-95 (nombre vacío, solo espacios, tipo `OTRA`, sin tipo) | OK |
| JSON mal formado y sin cuerpo | líneas 97 y 109 | OK |
| Usuario no identificado | líneas 119 y 126 | OK |
| Rol antes que cuerpo (JSON roto con u1 → `ROL_NO_AUTORIZADO`) | línea 133 | OK |

## Hallazgos
- BLOQUEANTE: ninguno.
- MAYOR: ninguno.
- **M1 · MENOR** · `apps/api/src/app.ts` (~línea 75): el manejador de errores solo traduce `entity.parse.failed`. Otros errores del parser (cuerpo demasiado grande, codificación no soportada) caen en el manejador por defecto de Express. Está fuera de lo que pide la spec; se podría generalizar a cualquier error con `type` de body-parser.

## Cumplimiento de spec y estándares
- Respuestas 201 y 422 con `{ code, message }`.
- Ordenación por sufijo numérico en el dominio (`ordenarZonas`, `siguienteIdZona`); id calculado en transacción; nombre recortado con `zod` (`trim().min(1)`).
- `PETICION_INVALIDA` y `X-Usuario-Id` aprobados en la Puerta 2.
- Sin IA ni autenticación real (cabecera demo y tabla `usuario`); sin `Date` en el dominio.
- Integridad: no se tocan `openspec/specs`, `proposal.md` ni `design.md`; `tasks.md` con todas las casillas marcadas con trabajo real. Sin cambios en settings, hooks, workflows, épicas ni `package*.json`. `seed.ts` se amplía con la tabla `usuario`, como prevén la spec y D1.

## Informe de seguridad
- Validación de entrada: OK (`zod` en el alta; la cabecera solo se usa como parámetro de una consulta preparada).
- SQL: OK, todo parametrizado.
- Autorización por rol: OK. El POST exige `GESTOR` y se comprueba antes de parsear el cuerpo; sin cabecera o con usuario desconocido, 422. El GET es público por diseño.
- Web: OK, sin cambios.
- Secretos, `eval`, ficheros: OK.
- Mensajes de error genéricos, sin trazas.
- Dependencias: `package-lock.json` no cambia; no se ejecutó `npm audit`.

**Spec desviada:** ninguna.
