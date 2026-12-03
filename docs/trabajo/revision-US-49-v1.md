# Revisión US-49 · v1

**VEREDICTO: APROBADO** (vuelta 1)

Historia: US-49 (change `us-49-panel-de-flota`, US-49 a US-52) · rama `us-49-panel-de-flota`. Revisor: `revisor-independiente`. Diff: `git diff main...us-49-panel-de-flota`.

## Precondiciones
- La Puerta 2 consta en `.claude/memory/decisiones.md` para este change. Rama correcta, árbol limpio.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK (API y web).
- `npm test` API: 44 ficheros, 515 pasan / 0 fallan. Web: 8 ficheros, 79 pasan / 0 fallan.
- Sin `.skip`, `.only` ni `.todo` en los tests nuevos; ninguna línea de test original borrada o modificada.

## Cobertura de criterios
Todos los escenarios de la spec tienen test de API y, salvo los de interfaz, también de dominio (`apps/api/test/panel.api.test.ts`, `panel.domain.test.ts`; web en `apps/web/src/PanelFlota.test.tsx`). CA1 comprueba las claves exactas de la respuesta; CA8 de US-52 fija el borde de 7 días a las 09:10 y 09:11; los viajes salen de operaciones reales o de SQL en el «Dado».
- US-49 CA1 a CA6, CA8, CA9.
- US-50 CA1 a CA7 (incluidos CA4b y CA5b).
- US-51 CA1 a CA5.
- US-52 CA1 a CA6 y CA8.
- UI: botón solo para el gestor, título, error al cargar, indicadores, denominador cero, ingresos en euros, desglose, plural de graves, top, top vacío, cargando y cierre al cambiar de usuario.

## Hallazgos
- Ningún BLOQUEANTE ni MAYOR.
- **H1 · MENOR** · `apps/web/src/PanelFlota.tsx`: con un error de red el aviso se muestra con mensaje vacío (`SIN_CONEXION`); es el patrón de las demás vistas. No bloquea.

## Comprobaciones pedidas
- **Forma de la respuesta:** `datosDelPanel` devuelve exactamente los 7 campos de la spec; el test compara las claves. OK.
- **Redondeo y denominador 0:** `Math.round(disponibles*1000/operativos)/10` con enteros; 0 si `operativos` es 0. OK.
- **Ventana de 7 días y top 3:** `inicio > ahora − 7×24 h` estricto, por `estacionOrigenId`, salidas descendente, luego id ascendente, máximo 3. OK.
- **Día natural:** viajes por `diaMadrid(inicio)`; ingresos por `diaMadrid(fin)` solo en `FINALIZADO`, importe más recargo con nulos como 0. OK.
- **Rol antes de calcular:** `ROL_NO_AUTORIZADO` 422 si falta usuario, es desconocido o no es `GESTOR`, antes de llamar a `datosDelPanel`. OK.
- **Reloj inyectado:** sin `new Date()` ni `Date.now()` en `domain/panel.ts`. OK.
- **Botón solo para GESTOR:** visible solo con el rol `GESTOR`; la vista se cierra al cambiar a un usuario no gestor y es excluyente con «Mi cuenta»; `api` memoizado, sin bucle de peticiones. OK.

## Integridad
- Specs del change solo en el commit de propuesta; `openspec/specs`, ajustes de `.claude`, hooks, workflows, épicas y semilla sin tocar; `package*.json` sin cambios; commits con prefijo `[US-49]`.
- La tarea 3.3 sin marcar es intencionada; las casillas marcadas corresponden a trabajo implementado.

## Informe de seguridad
- Validación de entrada: OK (el endpoint no recibe parámetros, cuerpo ni query). SQL: consultas fijas. Autorización: solo `GESTOR`, con test de USUARIO, OPERARIO y sin cabecera.
- Web: sin `dangerouslySetInnerHTML`. Sin secretos, `eval` ni ficheros. Errores `{ code, message }` en castellano, sin trazas. `package-lock.json` sin cambios.

**Spec desviada:** ninguna (el prefijo `/api` y la vista propia en lugar de una ruta están aprobados en la Puerta 2).
