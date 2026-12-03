# Revisión US-8 · v1

**VEREDICTO: APROBADO**
Historia: US-8 · change `us-8-rechazos-devolucion-libre` · rama `us-8-rechazos-devolucion-libre` · vuelta 1
Revisor: `revisor-independiente` (informe guardado por el orquestador).

## Tests y build (comparado con la Puerta 2, d6a8ebc)
- `npm test` en `apps/api`: 46 ficheros, 483 tests pasan / 0 fallan.
- `npm run build` en `apps/api` (`tsc --noEmit`): OK.
- Build de la web: no ejecutado (el `node_modules` local no tiene las dependencias nuevas de la web; ajeno al cambio).
- La Puerta 2 consta en `.claude/memory/decisiones.md`.

## Cobertura de criterios
| Criterio | Test | Estado |
|---|---|---|
| CA1 zona prohibida | `rechazos-devolucion-libre.api.test.ts` `[US-8] CA1` (422 `ZONA_PROHIBIDA`, P-017 `EN_USO`, destinos nulos) y dominio | OK |
| CA4 bici en Z-02 | API `CA4` (422 `DEVOLUCION_LIBRE_NO_PERMITIDA`, B-001 `EN_USO`) y dominio | OK |
| CA6 otro titular con zona | API `CA6` (422 `NO_ES_TITULAR`, sin cambios) y dominio | OK |
| CA7 Z-99 | API `CA7` (404 `ZONA_NO_ENCONTRADA`, sin cambios) y dominio | OK |
| CA8 estación y zona a la vez | API `CA8` (422 `PETICION_INVALIDA`) | OK |
| CA9 ni estación ni zona | API `CA9` (422 `PETICION_INVALIDA`) | OK |
| CA5 titular antes que estación | test existente de US-27 a US-30, en verde | OK |

Sin `.skip`, `.only` ni `.todo` en los tests nuevos. Los de dominio cubren el orden entre pares: tipo antes que zona, titular antes que zona, en curso antes que zona, inexistente antes que prohibida.

## Comprobaciones pedidas
- Orden (`domain/devoluciones.ts`): titular, en curso, tipo (solo con zona), zona inexistente, zona prohibida; estación operativa y llena solo con destino estación. La petición válida la resuelve zod antes del dominio.
- Estados (`app.ts`): `ZONA_NO_ENCONTRADA` 404 y `ZONA_PROHIBIDA` 422 con `{ code, message }`, desde una tabla por código.
- Rechazos sin efectos: `devolverPrestamo` devuelve `{ ok: false }` antes de escribir; los tests confirman préstamo `EN_CURSO` con destinos nulos y vehículo `EN_USO`.
- Tests existentes tocados:
  - `rechazos-devolucion.domain.test.ts`: solo gana `destino` y `tipoVehiculo` en `base` (+2 líneas).
  - `devolucion-libre.domain.test.ts`: gana esos campos en `base` y, en `[US-7] CA1`, `zona: LIBRE` (necesaria porque una zona ausente ahora da `ZONA_NO_ENCONTRADA`). No se borra, renombra ni relaja ninguna aserción.
- M1 y M2 de US-7: atendidos (`destino` y `tipoVehiculo` obligatorios; estación solo con destino estación y zona solo con destino zona).
- Integridad: sin cambios en specs, proposal, design, dependencias, `.claude`, `.github` ni semilla; `tasks.md` solo casillas.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- m1 · MENOR · `repositorio.ts` (`tipoVehiculo: vehPrevio?.tipo ?? 'BICI'`): si el vehículo no existiera se asume `BICI`. Inalcanzable por la clave foránea y falla cerrado (con zona daría `DEVOLUCION_LIBRE_NO_PERMITIDA`). No bloquea.

## Informe de seguridad
Validación zod estricta, SQL parametrizado, autorización (`NO_ES_TITULAR` primero, también en devolución libre), web, secretos/eval, mensajes de error y dependencias: OK. `package-lock.json` sin cambios.

## Spec desviada
Ninguna. US-7 y US-8 se fusionan juntas.
