# Revisión US-12 · vuelta 1

**VEREDICTO: APROBADO**

Historia: US-12 · change `us-12-generar-tareas-reposicion` · rama `us-12-generar-tareas-reposicion` · vuelta 1
Revisor: `revisor-independiente` (guardado por el orquestador; el revisor no tiene Write).

## Previos
Puerta 2 de US-12 consta en `decisiones.md`. Rama correcta y árbol limpio.

## Tests y build
- `npm test -w apps/api`: 57 ficheros, 628 pasan / 0 fallan.
- `npm run build -w apps/api` (`tsc --noEmit`): OK.
- `apps/web` no se ha ejecutado: el diff no la toca y el revisor no ha comprobado si sus dependencias están instaladas. (El implementador informó de que a `apps/web` le faltan `jsdom`, `@testing-library/react` y `@testing-library/user-event` en este entorno, así que `npm test` y `npm run build` de la raíz no se han podido ejecutar completos.)

## Cobertura de criterios
(api = `apps/api/test/rebalanceo.api.test.ts`, dom = `apps/api/test/rebalanceo.domain.test.ts`)
- CA1 (ST-07 con 2 reservables: cantidad 4, MEDIA): api CA1 y dom CA1. Cubierto.
- CA2 (sin reservables: cantidad 6, ALTA; P-018 con 19 % no cuenta): api CA2 y dom CA2. Cubierto.
- CA3 (ST-02, capacidad 14, 3 reservables: cantidad 4, MEDIA): api CA3 y dom CA3. Cubierto.
- CA4 (el 25 % exacto no crea tarea; ST-09 inactiva no se evalúa): api CA4 y dom CA4 (límites 16/4, 16/5, 16/3). Cubierto.
- CA5 (USUARIO sin permiso: `ROL_NO_AUTORIZADO` 422 y ninguna tarea): api CA5 (u1, sin cabecera y u99). Cubierto.
- CA6 (respuesta `tareasCreadas` 1 y `tareasCanceladas` 0, la tarea de ST-07; también GESTOR): api CA6. Cubierto.
- Sin `.skip`, `.only` ni `.todo`, ni aserciones triviales.

## Hallazgos
- **M1 · MENOR** · el mensaje del commit `55b355a` («Change us-12-generar-tareas-reposicion (US-12, CR2)») no sigue el formato `[US-12] …`. No bloquea.
- Sin hallazgos BLOQUEANTE ni MAYOR.

## Cumplimiento de la spec y estándares
- Dominio puro en `domain/rebalanceo.ts`: sin `new Date()`, aritmética entera, y reutiliza `representarVehiculo().reservable` (de `domain/estaciones.ts`) en vez de duplicar la regla (desvío menor respecto del design, que citaba `domain/vehiculos.ts`).
- Reloj inyectado con `ahora()`; `creadaEn` es `ahora.toISOString()`.
- Ruta `POST /api/rebalanceo/ejecutar`: comprueba el rol antes de evaluar y devuelve 422 `{ code, message }`.
- Solo se evalúan estaciones activas, con alta en una transacción.
- Esquema `tarea` con `CHECK` y claves foráneas. La semilla no la rellena; `seed.ts` la vacía antes de sembrar (`DELETE FROM tarea;`, añadido fuera del design para que resembrar una base con tareas no falle por la clave foránea; no cambia los datos de la semilla).
- Integridad: no se tocan `.claude/settings.json`, hooks, workflows, épicas, `package*.json` ni `openspec/specs`.
- Las casillas de `tasks.md` corresponden a trabajo hecho (la 3.1 con la web sin comprobar, ver arriba).

## Seguridad
- Validación de entrada: OK (el endpoint no recibe cuerpo ni parámetros; solo la cabecera `X-Usuario-Id`, resuelta contra la tabla de usuarios).
- SQL: OK (todo con `prepare` y parámetros).
- Autorización por rol: OK (solo `OPERARIO` y `GESTOR`).
- Web / `dangerouslySetInnerHTML`: OK (sin cambios en la web).
- Secretos, `eval` y ejecución de comandos: OK.
- Mensajes de error: OK (genéricos, sin trazas).
- Dependencias: OK (`package-lock.json` no cambia).

## Spec desviada
Ninguna.

## Observación no bloqueante
Dos ejecuciones seguidas duplican las tareas: es el riesgo documentado en `design.md` y en la Puerta 2 (punto 4), que resuelve la idempotencia de US-14.
