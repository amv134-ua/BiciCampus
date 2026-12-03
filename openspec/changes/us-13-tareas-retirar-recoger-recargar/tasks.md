# Tasks

## 1. Dominio de las tareas nuevas (US-13 y US-15)

- [x] 1.1 Añadir en `apps/api/src/domain/rebalanceo.ts` las funciones puras `evaluarRetirada`, `vehiculosARecoger` y `patinetesARecargar` (aritmética entera; la batería nula no es baja) y sus tests `apps/api/test/retirada.domain.test.ts` (`[US-13] CA1` a `CA3` con datos preparados y el límite `10 × docksLibres = capacidad`) y `apps/api/test/recogida-recarga.domain.test.ts` (`[US-15] CA1`, `CA2`, `CA3` y `CA4` con datos preparados: P-018 con 19 %, P-017 con 20 % y con 17 %, `EN_USO` y `FUERA_DE_ESTACION`); verificar con `npx vitest run apps/api/test/retirada.domain.test.ts apps/api/test/recogida-recarga.domain.test.ts`.

## 2. Proceso y tests de API (US-13 y US-15)

- [ ] 2.1 En `repositorio.ts`, `ejecutarRebalanceo`: tras `REPONER` crear `RETIRAR` por estación activa, luego `RECOGER` por vehículo y `RECARGAR` por vehículo (orden de la decisión 4 del design), con `hayTareaAbierta` por estación o por vehículo y el recuento de `tareasCreadas`; `app.ts` no cambia. Verificar con `apps/api/test/rebalanceo.tareas.api.test.ts` (`[US-13] CA1` a `CA3` y `[US-15] CA1` a `CA5`, incluido que un rechazo o una ejecución fuera de horario no crea nada).
- [ ] 2.2 Actualizar las aserciones de recuento de los escenarios vigentes que cambian (decisión 7 del design): en `rebalanceo.api.test.ts`, `[US-12] CA1` y `CA2` (filtrar por `tipo === 'REPONER'` en vez de comparar el listado completo), `CA4` (la respuesta cuenta 3 `RECARGAR` y no hay `REPONER`) y `CA6` (1 → 3); en `rebalanceo.horario.api.test.ts`, `[US-14] CA2` (0 → 2), `CA6` (filtrar por `REPONER`), `CA9` (1 → 3) y `CA10` (`tareasCreadas` 3 y filtro por `REPONER`), sin relajar el resto de aserciones ni tocar los demás tests; verificar que todos los `[US-12]` y `[US-14]` siguen en verde.

## 3. Cierre del change

- [ ] 3.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde (si `apps/web` no tiene sus dependencias instaladas en el entorno, anotarlo en la PR en vez de marcar la web como verificada).
