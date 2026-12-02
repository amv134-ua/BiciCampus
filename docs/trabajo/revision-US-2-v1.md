# Revisión US-2 · v1

**VEREDICTO: APROBADO** (recomendación del `revisor-independiente`; la Puerta 3 la decide una persona)

- Historia: US-2 · change `us-2-ficha-estacion` · rama `us-2-ficha-estacion` · vuelta 1
- Precondiciones: Puerta 2 en `.claude/memory/decisiones.md` con el change exacto; rama correcta, árbol limpio, 2 commits `[US-2]` sobre `main`.

## Tests y build
- `npm run build`: OK (web y api).
- `npm test`: 23 pasan / 0 fallan en 3 ficheros (API).

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 ST-08: 4 bicis, 2 patinetes, 9 docks libres | `apps/api/test/estaciones.api.test.ts:111` `[US-2] CA1` | OK |
| CA2 ST-09 inactiva → 404 `ESTACION_NO_ENCONTRADA` | `estaciones.api.test.ts:119` `[US-2] CA2` (ST-09 y ST-99) | OK |
| CA3 orden B-056…P-020 en ST-08 | `estaciones.api.test.ts:128` `[US-2] CA3` | OK |
| CA4 P-018 en ST-07: `reservable = false`, marca "batería baja" | `estaciones.api.test.ts:135` `[US-2] CA4` | OK |

Apoyo unitario en `apps/api/test/estaciones.domain.test.ts:52-84`: borde 19/20 de batería, bici con `bateria` null, AVERIADO no reservable, orden y exclusión de EN_USO y FUERA_DE_ESTACION. Sin `.skip`, `.only` ni `.todo`. Los tests previos de US-1 no se modifican (solo se añaden líneas).

## Cumplimiento de la spec y estándares
- `GET /api/estaciones/:id` (`apps/api/src/app.ts:19-26`): 200 con la ficha y 404 `{ code: 'ESTACION_NO_ENCONTRADA', message }`, como la spec.
- Reglas puras en `apps/api/src/domain/estaciones.ts:61-99`; sin reloj ni BD.
- Decisión 2 de la Puerta 2 respetada: `reservable = false` para RESERVADO y AVERIADO.
- Sin funcionalidad extra (ni IA ni autenticación).

## Integridad
- `openspec/specs` sin tocar; las 7 casillas de `tasks.md` corresponden a trabajo implementado.
- Sin cambios en `.claude/settings.json`, `.claude/hooks/**`, `.github/workflows/**`, `docs/epicas/`, semilla, `package.json` ni `package-lock.json`.

## Hallazgos
- **H1 · MENOR** · `apps/api/src/app.ts:19`: `:id` sin validar con `zod`. Un id inválido acaba en 404 por la consulta parametrizada (resultado que pide la spec). Añadir esquema `/^ST-\d{2}$/` cuando haya otro endpoint con parámetros.
- **H2 · MENOR** · `apps/api/test/estaciones.domain.test.ts:53`: `import` a mitad de fichero y casts `as never` / `as unknown as`. Solo limpieza.

## Informe de seguridad
- Validación de entrada con zod: H1 (menor, sin impacto explotable).
- SQL parametrizado: OK (`apps/api/src/repositorio.ts:20-31`).
- Autorización por rol: OK; endpoint de solo lectura abierto a todos los roles según la spec.
- Web: OK, el diff no toca `apps/web`.
- Secretos, `.env`, `eval`, comandos o ficheros con entrada de usuario: OK.
- Mensajes de error sin datos internos: OK.
- `npm audit`: no procede (sin cambios en `package-lock.json`).

**Spec desviada:** ninguna.
