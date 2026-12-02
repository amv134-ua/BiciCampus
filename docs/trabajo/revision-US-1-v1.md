# Revisión US-1 · v1

Historia: US-1 · change `us-1-listar-estaciones` · rama `us-1-listar-estaciones` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por `/ciclo`; el revisor no tiene Write)

## VEREDICTO: APROBADO

(Es una recomendación: la Puerta 3 la decide una persona.)

## Tests y build

- `npm run build`: exit 0 (api con tsc --noEmit, web con vite build).
- `npm test`: 16 pasan / 0 fallan (3 ficheros). No hubo que repetir ningún test.
- `npm audit --omit=dev`: 0 vulnerabilidades.
- Puerta 2 de US-1 consta en `decisiones.md`. Rama correcta, árbol limpio.

## Cobertura de criterios

| Criterio | Test | Estado |
|---|---|---|
| CA1 | estaciones.api.test.ts `[US-1] CA1` (8 estaciones, sin ST-09, ST-01 10/4/2/NORMAL) | OK |
| CA2 | `[US-1] CA2` (orden exacto con colación española) | OK |
| CA3 | `[US-1] CA3` (P-001 EN_USO: 3 patinetes y 3 docks libres) | OK |
| CA4 | `[US-1] CA4` (B-001 RESERVADO: 9 bicis y 2 docks libres) | OK |
| CA5 | `[US-1] CA5` (ST-07 VACIA) | OK |
| CA6 | `[US-1] CA6` (capacidad 6: 0 docks libres, LLENA) | OK |
| CA7 | `[US-1] CA7` (LLENA gana a VACIA) | OK |
| CA8 (CR1) | `[US-1] CA8` (P-017 FUERA_DE_ESTACION en Z-01: 2 patinetes y 4 docks libres) | OK |
| CA9 | `[US-1] CA9` (ST-08 4 bicis y 2 patinetes) | OK |
| CA10 | seed.test.ts `[US-1] CA10` (9 estaciones, 80 vehículos, 112 docks, solo B-060 averiado, 3 zonas, baterías) | OK |

Además: tests unitarios del dominio (R2, R3, R4) y un test de semilla repetible. Sin `.skip`, `.only` ni `.todo`.

## Cumplimiento de la spec y estándares

- La semilla coincide con la tabla de E1 (estaciones, rangos de vehículos, capacidades). Baterías de P-017 a P-020: 20, 19, 10 y 5. B-060 es la única averiada.
- Reglas como funciones puras en `apps/api/src/domain/estaciones.ts`, sin `new Date()` ni `Date.now()`. Ninguna regla de este endpoint usa reloj.
- El endpoint responde 200 y ordena con `Intl.Collator('es')` (decisión nº 1 de la Puerta 1).
- Sin funcionalidad fuera de la spec (ni IA ni autenticación).

## Integridad

- El diff solo añade el change nuevo (proposal, design, spec, tasks); no modifica specs existentes.
- Las 9 casillas de `tasks.md` están marcadas y corresponden a trabajo hecho.
- No se tocan la configuración protegida (`.claude/settings.json`, hooks, workflows) ni `docs/epicas`.
- Las dependencias las justifica el stack de CLAUDE.md.

## Hallazgos (todos MENORES, ninguno bloquea)

- M1 · `apps/api/src/app.ts:17` · el único endpoint no usa zod porque no recibe entrada. US-2 y siguientes deberán validar con zod.
- M2 · historial git · el commit de merge no lleva prefijo `[US-1]`. Merge automático.
- M3 · `apps/api/src/app.ts:7` · `express.json()` activo sin uso. Inocuo.
- M4 · `apps/api/src/server.ts:11` · puerto 3001 fijo en código; coherente con CLAUDE.md.
- M5 · `apps/web/package.json` · el esqueleto web no tiene UI ni tests; es el alcance de la spec.

## Informe de seguridad

- Validación de entrada con zod: OK (el endpoint no consume entrada; ver M1).
- SQL: OK. Sentencias fijas con `prepare`, sin concatenar entrada.
- Autorización por rol: OK por ahora (consulta pública). Hay que comprobar el rol en los endpoints de escritura de futuras historias.
- Web: OK. Sin `dangerouslySetInnerHTML`; `main.tsx` es un esqueleto mínimo.
- Secretos y `.env*`: OK. No aparecen en el diff.
- `eval`, comandos o ficheros con entrada de usuario: OK. Ninguno.
- Mensajes de error: OK. Sin errores personalizados ni trazas expuestas.
- Dependencias: OK. `npm audit --omit=dev` devuelve 0 vulnerabilidades.

## Spec desviada

Ninguna.
