# Revisión US-13 (con US-15) · vuelta 1

**VEREDICTO: APROBADO**

Historias: US-13 (principal) y US-15 · change `us-13-tareas-retirar-recoger-recargar` · rama `us-13-tareas-retirar-recoger-recargar` · vuelta 1
Revisor: `revisor-independiente` (guardado por el orquestador; el revisor no tiene Write).

## Previos
La Puerta 2 y su enmienda constan en `decisiones.md`. Rama correcta y árbol limpio.

## Tests y build
- `npm test -w apps/api`: 62 ficheros, 663 pasan / 0 fallan.
- `npm run build -w apps/api` (`tsc`): OK.
- `npm test` y `npm run build` en la raíz fallan solo en `apps/web` por falta de dependencias (`@testing-library/react`, `@testing-library/jest-dom`; `ERR_MODULE_NOT_FOUND`): problema de entorno, no se ejecutó `npm install`. La web no está verificada.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| US-13 CA1 | `rebalanceo.tareas.api.test.ts` CA1 (ST-02 con 13 presentes: cantidad 3, `MEDIA`, campos nulos, `creadaEn`) y `retirada.domain.test.ts` CA1 | OK |
| US-13 CA2 | API CA2 (ST-07 con 12 presentes: cantidad 3, `ALTA`) y dominio CA2 | OK |
| US-13 CA3 | API CA3 (2 libres: sin `RETIRAR`) y dominio CA3 con el límite `10 × libres = capacidad` (10/1 nulo, 11/1 sí, 20/2 nulo) | OK |
| US-15 CA1 | API: `RECARGAR` de P-018, P-019 y P-020 (exactamente 3, sin P-017); dominio: 19 % sí, 20 % no, batería nula no | OK |
| US-15 CA2 | API: `RECOGER` de P-017 con `estacionId` nulo, `BAJA`, sin `RECARGAR`; dominio | OK |
| US-15 CA3 | API: `RECARGAR` de P-017 en ST-02 con 17 % y sin `RECOGER`; dominio | OK |
| US-15 CA4 | API: P-019 `EN_USO` no genera `RECARGAR`, P-018 y P-020 sí; dominio con `EN_USO`, `FUERA_DE_ESTACION`, `AVERIADO` y `RESERVADO` | OK |
| US-15 CA5 | API: dos ejecuciones dan `{0,0}` la segunda y una sola `RECARGAR`/`RECOGER`; otro test cubre el rechazo de rol 422 y el horario 23:00 sin tareas | OK |
| Escenarios MODIFIED de US-12 y US-14 | `rebalanceo.api.test.ts` y `rebalanceo.horario.api.test.ts` (CA2 = 2, CA6, CA9 = 3, CA10 = 3, US-12 CA6 = 3) | OK |

Sin `.skip`, `.only` ni `.todo`.

## Puntos pedidos
1. **`RETIRAR`:** `evaluarRetirada` (`domain/rebalanceo.ts:26-34`) usa `10 × docksLibres >= capacidad` → nulo, `cantidad = floor((cap + 3) / 4) − libres` y `ALTA` solo con 0 libres. `docksLibres` se calcula con `vehiculosPresentes` sobre los vehículos con estación (cualquier estado, incluido `AVERIADO`); solo estaciones activas.
2. **`RECOGER` y `RECARGAR`:** `RECOGER` con `estacionId` nulo, `BAJA` y cantidad nula; `RECARGAR` con el `estacionId` del patinete; `patinetesARecargar` exige `PATINETE`, `DISPONIBLE`, estación y batería no nula y < 20; solo estaciones activas.
3. **Idempotencia:** `hayTareaAbierta` por estación (`REPONER`, `RETIRAR`) y por vehículo (`RECOGER`, `RECARGAR`), añadiendo cada tarea creada a la lista de abiertas. Fuera de horario devuelve `{0,0}` antes de abrir la transacción; el rol se comprueba antes (`app.ts` sin cambios).
4. **Los 8 tests vigentes modificados** (`[US-12]` CA1, CA2, CA4, CA6; `[US-14]` CA2, CA6, CA9, CA10) cambian solo en lo que autoriza la decisión 7 ampliada. Se conservan las demás aserciones (el `toEqual` completo de CA1, `toMatchObject` y `toHaveLength(1)` de CA2, los códigos de estado) y ningún `it` se borró ni se renombró cambiando su id. `[US-12] CA4` cambia el título («(sí 3 RECARGAR)») y ahora es más estricto (3 `RECARGAR` y ningún `REPONER`).
5. **Cobertura completa**, ver la tabla.
6. **Sin aserciones obsoletas:** los 663 tests de la API pasan; solo tres ficheros de test usan `listarTareas` o `tareasCreadas`, y los tres están cubiertos.
7. **Casilla 3.1:** no es del todo honesta si se lee literalmente, porque `npm test` y `npm run build` completos no terminan en verde en este entorno (solo la API). La propia tarea prevé anotar la falta de dependencias en la PR y la Puerta 3 de US-14 aceptó la opción (b). Recomendación del revisor: mantenerla marcada solo si la nota consta en la PR («API verde con 663 tests y build; web sin verificar por faltar dependencias; US-13 y US-15 no tocan `apps/web`; lo confirmará el CI»). Si la Puerta 3 no quiere ese precedente, debe quedar sin marcar.
8. Sin otras discrepancias entre spec, épica y código.

## Hallazgos
- BLOQUEANTE: ninguno. MAYOR: ninguno.
- **M1 · MENOR** · `tasks.md:14` (casilla 3.1): marca de verificación completa con la web sin verificar; debe constar la nota en la PR (punto 7).
- **M2 · MENOR** · `rebalanceo.tareas.api.test.ts`: el test `[US-15] CA5` de rechazo y horario repite el id de CA5 en dos `it`. Inocuo.

## Integridad
En `514362a..HEAD` solo cambian casillas de `tasks.md` dentro del change. Sin cambios en specs, proposal ni design, `package.json`, `package-lock.json`, `.claude/settings.json`, hooks, workflows, épicas ni semilla. Commits con prefijo `[US-13]`. `app.ts` no cambia. Sin `new Date()` ni `Date.now()` en las reglas nuevas, que son funciones puras.

## Seguridad
Entrada (sin endpoint ni entrada nuevos), SQL parametrizado, autorización por rol (el test comprueba 422 `ROL_NO_AUTORIZADO` sin crear tareas), web (el diff no toca `apps/web`), secretos, `eval`, mensajes de error y dependencias: sin hallazgos. `npm audit` no aplica (`package-lock.json` sin cambios).

## Spec desviada
Ninguna.

## Para la PR
Nota de la web sin verificar y de que las PR #88 (US-12) y #89 (US-14) deben fusionarse antes.
