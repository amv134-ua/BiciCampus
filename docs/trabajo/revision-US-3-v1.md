# Revisión US-3 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-3 · change `us-3-buscar-vehiculos` · rama `us-3-buscar-vehiculos` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:65`; rama correcta, árbol limpio; 3 commits sobre `main`, el último un merge de `main`.

## Tests y build
- `npm run build`: OK.
- `npm test`: 36 pasan / 0 fallan en 5 ficheros. Sin `.skip`, `.only` ni `.todo`.

## Cobertura de criterios (`apps/api/test/vehiculos.api.test.ts`)
| Criterio | Test | Estado |
|---|---|---|
| CA1 patinetes con `bateriaMin=20` | `[US-3] CA1`, línea 29: exactamente P-001 a P-017; P-018 a P-020 ausentes | OK |
| CA2 bicis con `bateriaMin=50` | `[US-3] CA2`, línea 35: `[]` | OK |
| CA3 solo disponibles | `[US-3] CA3`, línea 39: 79 vehículos, sin B-060 | OK |
| CA4 estación y disponibles | `[US-3] CA4`, línea 45: lista exacta de 6 ids | OK |
| CA5 `bateriaMin` sin tipo | `[US-3] CA5`, línea 51: P-001 a P-013 | OK |
| CA6 orden por id | `[US-3] CA6`, línea 55: orden exacto y `estacionId` ST-07 | OK |

Tests de dominio (`apps/api/test/vehiculos.domain.test.ts`): cada filtro, su combinación con Y y que un `EN_USO` no sale al filtrar por estación. La tarea 2.1 se verifica con el test de las líneas 24-27 (80 vehículos de la semilla). No se modifica ningún test previo: el diff solo añade ficheros nuevos.

## Hallazgos (ninguno BLOQUEANTE ni MAYOR)
- **H1 · MENOR** · `apps/api/src/app.ts:35-44`: la query se parsea a mano, sin `zod`. Diferido por diseño: la validación y el 422 `FILTRO_INVALIDO` son de US-5 (design.md y decisión 4 de la Puerta 2). Los valores inválidos se ignoran sin riesgo. Introducir el esquema `zod` al implementar US-5.
- **H2 · MENOR** · `apps/api/src/domain/vehiculos.ts:25`: `.slice()` redundante (`filter` ya copia).

## Estándares e integridad
- Regla de negocio como función pura en `domain/`; sin fechas ni importes; sin UI.
- Representación común más `estacionId` (decisión 3 de la Puerta 2); la consulta SQL excluye estaciones inactivas (decisión 4).
- El diff no toca `openspec/specs`, settings, hooks, workflows, épicas, semilla ni `package*.json`.
- Change completo en la rama; `tasks.md` con 7/7 casillas, cada una con comportamiento implementado y probado.

## Informe de seguridad
- Validación de entrada: H1 (menor, diferido). El parseo manual es estricto: `tipo` en lista cerrada y `bateriaMin` por `Number.isFinite`.
- SQL parametrizado: OK. `todosLosVehiculos` es estática y los filtros se aplican en memoria.
- Autorización por rol: no verificado como requisito; endpoint público de solo lectura según la spec.
- Web (`dangerouslySetInnerHTML`): OK, sin cambios en web.
- Secretos y `.env*`, `eval`, comandos o ficheros: OK.
- Mensajes de error: OK, el endpoint no genera errores propios.
- `npm audit`: no necesario, `package-lock.json` no cambia.

**Spec desviada:** ninguna.
