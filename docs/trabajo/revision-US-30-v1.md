# Revisión US-30 · v1

**VEREDICTO: APROBADO**
Historia: US-30 · change `us-30-excedidos` · rama `us-30-excedidos` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test`: 32 ficheros, 245 tests pasan / 0 fallan.
- La Puerta 2 consta en `.claude/memory/decisiones.md`.

## Cobertura de criterios (`apps/api/test/excedidos.api.test.ts`)
| Criterio | Test | Estado |
|---|---|---|
| CA1 devolver a las 13:30 → `FINALIZADO`, excedido | `[US-30] CA1` | OK |
| CA2 mantenimiento a las 13:30 → `EN_CURSO`, excedido, cuenta 1 | `[US-30] CA2` | OK |
| CA3 13:10 (240 min) → no excedido | `[US-30] CA3` | OK |
| CA4 13:11 (241 min) → excedido | `[US-30] CA4` | OK |
| CA5 mantenimiento a las 13:00 → no marca, cuenta 0 | `[US-30] CA5` | OK |
| Segundo mantenimiento cuenta 0 (idempotencia) | test propio | OK |
| Dominio: 230, 240, 241, 260 min, redondeo (240 min 1 s se marca), ignora finalizados y ya marcados | `excedidos.domain.test.ts` | OK |

Las filas del requisito modificado «Proceso de mantenimiento» (reserva caducada con `prestamosExcedidos` 0, reserva vigente, rol) las cubren los tests de US-26, que siguen en verde.

## Comprobaciones pedidas
- Regla: `esExcedido(minutos)` es `minutos > 240`; `minutosDeUso` usa `Math.ceil`.
- Misma regla en devolver y mantenimiento: `finalizarPrestamo` y `prestamosAExceder` comparten `minutosDeUso` y `esExcedido`.
- Idempotencia: la consulta filtra `excedido = 0` y el dominio excluye los ya marcados.
- Transacciones: `marcarExcedidos` usa `db.transaction`; `devolverPrestamo` guarda `excedido` en el mismo UPDATE.
- Compatibilidad con US-26: los tests pasan aunque `prestamosExcedidos` ya no sea 0 fijo.
- Dominio puro con `ahora` inyectado; la ruta usa el reloj inyectable.
- Tests originales: el diff solo añade 2 ficheros de test nuevos.
- Integridad: sin cambios en specs, proposal, design, `package*.json`, settings, hooks ni workflows.

## Hallazgos
Bloqueante: ninguno. Mayor: ninguno. Menor: ninguno relevante.

## Informe de seguridad
Sin entradas nuevas; SQL parametrizado o constante; el mantenimiento sigue limitado a GESTOR; web, secretos/eval y mensajes de error: OK. `package-lock.json` sin cambios.

## Spec desviada
Ninguna.
