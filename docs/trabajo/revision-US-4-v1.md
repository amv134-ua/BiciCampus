# Revisión US-4 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`)

- Historia: US-4 · change `us-4-bateria-baja` · rama `us-4-bateria-baja` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md:91`; rama correcta y árbol limpio.

## Tests y build
- `npm run build`: OK.
- `npm test`: 45 pasan / 0 fallan en 5 ficheros.

## Cobertura de criterios (`apps/api/test/vehiculos.api.test.ts:105-123`)
Los tests ejercitan `GET /api/vehiculos?tipo=PATINETE&estacionId=…` con supertest sobre `createApp(db)` y una BD `:memory:` sembrada. Sin `.skip`, `.only` ni `.todo`.

| Criterio | Test | Estado |
|---|---|---|
| CA1 · P-018 (19 %) en ST-07: `reservable=false`, marca "batería baja" | `[US-4] CA1` (:105) | OK |
| CA2 · P-017 (20 %) en ST-06: `reservable=true`, sin marca | `[US-4] CA2` (:111) | OK |
| CA3 · P-001 en ST-01: `reservable=true`, sin marca | `[US-4] CA3` (:117) | OK |

Los tests pueden fallar: el helper hace `expect(v).toBeDefined()` y las aserciones son `toBe(false)`, `toBe(true)`, `toBe('batería baja')` y `toBeNull()`. La semilla cuadra (`seed.ts:19-21`: P-017=20, P-018=19). El umbral `<20` está en `apps/api/src/domain/estaciones.ts:78-85`; si cambiara, CA1 o CA2 fallarían. No se modifica ningún test previo.

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **M1 · MENOR**: el commit de merge `Merge branch 'main' into us-4-bateria-baja` no lleva prefijo `[US-4]`. Es automático y no bloquea.

## Integridad
- El diff solo añade el change nuevo y el test; no toca `openspec/specs`, `.claude`, `.github`, `docs/epicas`, semilla, `package.json` ni `package-lock.json`.
- Casillas de `tasks.md` respaldadas por tests en verde; sin cambios de producción, como prevé la tarea 2.1. Sin funcionalidad extra.

## Informe de seguridad
- Validación de entrada, SQL, autorización, DOM, secretos, mensajes de error: OK, no hay código de producción nuevo; el endpoint ya existía y es de solo lectura.
- `npm audit`: no procede (sin cambios en `package-lock.json`).

**Spec desviada:** ninguna.
