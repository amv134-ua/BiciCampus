# Revisión US-46 · v1

**VEREDICTO: APROBADO** (vuelta 1)

Historia: US-46 (con US-47 y US-48) · change `us-46-cola-del-operario` · rama `us-46-cola-del-operario`. Revisor: `revisor-independiente`. Diff: `git diff main...us-46-cola-del-operario`.

## Precondiciones
- La Puerta 2 consta en `.claude/memory/decisiones.md`. Rama correcta, árbol limpio, 3 commits con prefijo `[US-46]`.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test` API: 46 ficheros, 559 pasan / 0 fallan. Web: 9 ficheros, 88 pasan / 0 fallan.
- Sin `.skip`, `.only` ni `.todo` en los tests nuevos.

## Cobertura de criterios
Todos los escenarios tienen test con su id en el nombre (`apps/api/test/cola.api.test.ts`, `cola.domain.test.ts`; web en `ColaOperario.test.tsx` y `errores.test.tsx`).
- US-46 CA1 a CA7, CA9, CA10 (sin cabecera y usuario desconocido) y CA11 (compara instantes, no cadenas).
- US-47 CA1 a CA7 (CA1 comprueba que no escribe nada; CA7 incluye id mal formado) y CA9.
- US-48 CA1 a CA9; «un rechazo no cambia la incidencia ni el vehículo».
- UI: botón solo para OPERARIO, pantalla de la cola, resueltas ocultas, cola vacía, error al cargar, botones de la cola, error al tomar, pantalla tras resolver y mensajes del catálogo.

## Puntos comprobados
- **Orden del PATCH:** `exigirOperario` → `existeIncidencia` → `express.json()` → zod → transición. Id mal formado → 404; JSON mal formado → 422 `PETICION_INVALIDA`.
- **Orden del GET:** rol antes que filtro; `?estado=` vacío o repetido → `FILTRO_INVALIDO` 422.
- **Ciclo de vida:** `transicionValida` solo permite `ABIERTA→EN_REPARACION` y `EN_REPARACION→RESUELTA`; saltos, vuelta atrás, reabrir y repetir estado dan 409 `TRANSICION_INVALIDA`.
- **Atomicidad:** `cambiarEstadoIncidencia` es una única transacción; un rechazo sale antes de cualquier escritura.
- **Efectos de resolver:** función pura `efectoDeResolver`: `DISPONIBLE` con estación, `FUERA_DE_ESTACION` con zona, `EN_USO` sin cambio, batería a 100 solo para `BATERIA` en un patinete; excluye la propia incidencia al contar las graves pendientes.
- **Orden de la cola:** gravedad, `getTime()` de `creadaEn`, id. `resueltaEn` con `ahora.toISOString()` (reloj inyectado, sin `new Date()` en el dominio).
- **Refactor de vistas:** único estado `Vista` en `App.tsx` y `Cabecera.tsx`; los tests `[US-38] UI` y `[US-49] UI` no se han modificado (el diff de tests web solo añade líneas) y pasan. El botón «Cola del operario» solo con rol OPERARIO y la vista se cierra si cambia el rol.

## Hallazgos
- Ningún BLOQUEANTE ni MAYOR.
- **H1 · MENOR** · `apps/api/test/cola.api.test.ts`: no hay un test explícito del orden de validación (USUARIO con `?estado=PENDIENTE` recibe `ROL_NO_AUTORIZADO`; PATCH con id inexistente y cuerpo inválido recibe 404). La spec lo describe en prosa, sin escenario Gherkin. Convendría añadirlos; no bloquea.
- La tarea 3.4 (prueba manual con u4) sin marcar es intencionada y no es hallazgo.

## Integridad
- Sin cambios en `openspec/specs`, `proposal.md`, `design.md`, ajustes de `.claude`, `.github`, `docs/epicas`, semilla ni `package*.json`. Sin dependencias nuevas.
- `tasks.md`: 7 de 8 casillas marcadas, correspondientes a trabajo implementado.

## Informe de seguridad
- Validación de entrada: OK (zod para id, filtro y cuerpo). SQL: parametrizado. Autorización: ambos endpoints exigen OPERARIO; sin cabecera o usuario desconocido → 422 `ROL_NO_AUTORIZADO`.
- Web: sin `dangerouslySetInnerHTML`. Sin secretos, `eval`, comandos ni ficheros. Errores fijos sin trazas. `package-lock.json` sin cambios.

**Spec desviada:** ninguna.
