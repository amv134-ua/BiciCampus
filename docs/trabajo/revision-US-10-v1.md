# Revisión US-10 · v1

**VEREDICTO: APROBADO**
Historia: US-10 · change `us-10-impedir-reservar-fuera-de-estacion` · rama `us-10-impedir-reservar-fuera-de-estacion` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (`apps/api`, ejecutados por el revisor)
- `npm test`: 45 ficheros, 517 tests pasan / 0 fallan. `test/fuera-de-estacion.api.test.ts`: 2/2.
- `npx tsc --noEmit`: sin errores. `npm run build` completo no ejecutado por el revisor (tsc cubre el tipado de la API).
- La Puerta 2 consta en `.claude/memory/decisiones.md` con el change exacto.

## Alcance: solo tests (verificado con el diff contra origin/main)
- Cambios: `apps/api/test/fuera-de-estacion.api.test.ts` (nuevo), los ficheros del change y `.claude/memory/decisiones.md`.
- Sin cambios en `apps/**/src`, `package*.json`, `.claude/settings.json`, hooks, workflows, `docs/epicas`, semilla ni `openspec/specs`.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| US-10 CA1 · reservar P-017 `FUERA_DE_ESTACION` en Z-01 | `[US-10] CA1` | OK |
| US-10 CA2 · desbloquear P-017 `FUERA_DE_ESTACION` en Z-01 | `[US-10] CA2` | OK |

Ambos fijan el reloj en martes 1-dic-2026 09:55 (Madrid), usan u2, esperan 409 `VEHICULO_NO_DISPONIBLE`, comparan la fila completa del vehículo antes y después, y comprueban que no cambia el número de filas de `reserva` (CA1) ni de `prestamo` (CA2). Sin `.skip`, `.only` ni `.todo`.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- H1 · MENOR · el commit «Registra la Puerta 2 de US-10» no lleva el prefijo `[US-10]` (commit de registro de decisiones).
- H2 · MENOR · `tasks.md` 1.2 menciona `npm run build`; el revisor verificó solo `tsc --noEmit`.

## Informe de seguridad
Sin endpoints nuevos ni cambios de producción. SQL parametrizado en el test, sin secretos, `eval` ni cambios de dependencias ni de web. Autorización por rol: no verificada (no hay código de producción en el diff).

## Spec desviada
Ninguna.
