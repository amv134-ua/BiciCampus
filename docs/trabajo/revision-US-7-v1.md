# Revisión US-7 · v1

**VEREDICTO: APROBADO**
Historia: US-7 · change `us-7-devolver-en-zona-libre` · rama `us-7-devolver-en-zona-libre` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build
- `npm test` en `apps/api`: 41 ficheros, 379 tests pasan / 0 fallan.
- `npm run build -w apps/api` (tsc): OK.
- Build de la web: no verificado (el `node_modules` local no tiene las dependencias nuevas de la web; ajeno al cambio).
- La Puerta 2 consta en `.claude/memory/decisiones.md`. Base de comparación: 829e3ea.

## Cobertura de criterios (`apps/api/test/devolucion-libre.api.test.ts`)
| Criterio | Estado |
|---|---|
| CA1 P-017 a Z-01: 200/100/300, `FUERA_DE_ESTACION` con zona y sin estación, destino de zona, batería 17 % | OK (también en dominio) |
| CA2 bici en zona: 422 `DEVOLUCION_LIBRE_NO_PERMITIDA`, préstamo en curso y B-001 `EN_USO` | OK |
| CA3 BONO_PLUS a Z-03: 100/100/200 | OK |
| CA4 6,00 € ya pagados hoy: 0/100/100 | OK |
| CA5 260 min: 600/600/1200 (suma ambos recargos) | OK |
| Cuerpo con estación y zona a la vez: 422 `PETICION_INVALIDA` | OK |
| Orden: titular y préstamo en curso antes que el tipo | OK (dominio) |

Los demás escenarios del requisito modificado (préstamo inexistente, sin cabecera, cuerpo vacío) los cubren los tests anteriores, en verde. Sin `.skip`, `.only` ni `.todo`.

## Tests originales
El diff de tests no elimina ninguna línea: solo ficheros nuevos.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- M1 · MENOR · `domain/devoluciones.ts`: `destino` y `tipoVehiculo` son opcionales en `EntradaDevolucion` por compatibilidad con tests originales. Si un llamador omitiera `destino`, se validaría como estación (riesgo teórico). Hoy el único llamador (`repositorio.ts`) los pasa siempre; si falta `tipoVehiculo` con zona, falla cerrado. Sugerencia: hacerlos obligatorios en US-8.
- M2 · MENOR · `repositorio.ts`: con zona, el id también se consulta en la tabla `estacion`; inocuo, el resultado no se usa. Limpiar con US-8.

## Spec y estándares
- Vehículo en zona: `FUERA_DE_ESTACION`, `estacion_id` NULL y `zona_id` con la zona.
- Recargo: `otrosRecargosCent: 100`, separado, sin bono ni tope, sumado al de exceso.
- Batería con `bateriaTrasViaje`; todo en la misma `db.transaction`; un rechazo no escribe.
- Cuerpo: `z.union` de dos objetos `.strict()`: exactamente uno de `estacionId` o `zonaId`.
- 422 y `{ code, message }` correctos; reloj inyectado.
- Integridad: sin cambios en specs, proposal, design, dependencias, settings, hooks, workflows ni semilla; `tasks.md` solo casillas.

## Informe de seguridad
Validación zod estricta, SQL parametrizado, autorización (titular e identidad) sin cambios, web no aplica, secretos/eval y mensajes de error: OK. Dependencias: `package-lock.json` sin cambios.

## Spec desviada
Ninguna. Zona inexistente o prohibida se rechazan en US-8 (aprobado en la Puerta 2); US-7 y US-8 se fusionan juntas.
