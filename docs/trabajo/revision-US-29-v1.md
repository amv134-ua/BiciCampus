# Revisión US-29 · v1

**VEREDICTO: APROBADO**
Historia: US-29 · change `us-29-bateria-al-devolver` · rama `us-29-bateria-al-devolver` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test`: 30 ficheros, 235 tests pasan / 0 fallan.
- La Puerta 2 consta en `.claude/memory/decisiones.md`. Base de comparación: 3880b66.

## Cobertura de criterios (`apps/api/test/bateria.api.test.ts`)
| Criterio | Test | Estado |
|---|---|---|
| CA1 patinete 10 min → 17 % | `[US-29] CA1` | OK |
| CA2 63 min → 0 % | `[US-29] CA2` | OK |
| CA3 P-001 11 min → 97 % | `[US-29] CA3` | OK |
| CA4 bici con batería nula | `[US-29] CA4` | OK |
| Fórmula en dominio (2, 3, 10 min, tope en 0, bici) | `bateria.domain.test.ts` (5 tests) | OK |

Los cuatro de API asertan la batería en BD. Sin `.skip`, `.only` ni `.todo`.

## Comprobaciones pedidas
- Fórmula: `Math.max(0, bateria - Math.floor(minutos/3))` en `domain/devoluciones.ts`. Correcta.
- Bici: sin cambio; el repositorio no actualiza si la batería es nula.
- Misma transacción: el UPDATE va dentro de `db.transaction`, tras finalizar.
- Sin escritura en rechazos: el `return` del rechazo va antes de cualquier escritura.
- Dominio puro: sin `Date` ni E/S.
- Tests originales: el diff solo añade 2 ficheros de test nuevos.
- Integridad: sin cambios en specs, proposal, design, dependencias, `.claude`, CI, épicas ni semilla.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `bateria.api.test.ts`: ningún test comprueba que un rechazo (p. ej. 409) deje la batería intacta. El requisito lo exige, pero la spec no tiene escenario para ello y el código lo cumple por construcción.

## Informe de seguridad
Sin endpoints ni entradas nuevos; SQL parametrizado; autorización sin cambios (titular primero); web, secretos/eval, mensajes de error y dependencias: OK. `package-lock.json` sin cambios.

## Spec desviada
Ninguna.
