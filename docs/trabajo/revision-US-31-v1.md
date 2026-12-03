# Revisión US-31 · change us-31-tarifas · vuelta 1

Revisor: `revisor-independiente` (informe guardado por `/ciclo`, el revisor no puede escribir).
Historia principal: US-31 (el change cubre US-31 a US-35). Rama: `us-31-tarifas`. Change: `openspec/changes/us-31-tarifas/`.

## VEREDICTO: APROBADO

Puerta 2 consta en `.claude/memory/decisiones.md` («Puerta 2 · US-31 · us-31-tarifas»). Árbol limpio; commits con prefijo `[US-31]`. Sin cambios en `openspec/specs`, settings, hooks, workflows, épicas, `package.json` ni `package-lock.json`. En `tasks.md` solo cambian casillas; la 4.2 (prueba manual) sigue sin marcar, a propósito.

## Tests y build
- `npm run build`: OK (api y web).
- `npm test`: api 305 pasan / 0 fallan (35 ficheros); web 40 pasan / 0 fallan (6 ficheros).
- Sin `.skip`, `.only` ni `.todo` en los tests nuevos.

## Cobertura de criterios
- US-31 CA1 a CA6, US-32 CA1 a CA6, US-33 CA1 a CA5, US-34 CA1 a CA5, US-35 CA1 a CA4: test de dominio (`tarifas.domain.test.ts`) y de API (`tarifas.api.test.ts`). OK.
- Delta `devoluciones`: `[US-31] CA7` (la respuesta incluye los importes) y `[US-31] CA8` (un rechazo no guarda importes). OK.
- Delta `interfaz-web`: `[US-31] UI`, `[US-35] UI`, `[US-32] UI` en `App.test.tsx`. OK.
- Tests de semilla (`[US-32]`) y de `euros.ts` adicionales.
- Tests originales: ninguna aserción borrada, renombrada ni debilitada. Solo se añaden los cuatro campos nuevos (`importeCent`, `recargoCent`, `totalCent`, `bonoAplicado`, a null) en `prestamos.api.test.ts:45-48` y `prestamos.domain.test.ts:67-70`.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- **M1** · `apps/api/src/domain/tarifas.ts:68,82` · `otrosRecargosCent` es opcional y no lo usa código de producción (solo `tarifas.domain.test.ts:119`); la spec no lo menciona. Aceptable como punto de extensión para el recargo de la devolución en zona (US-7); alternativa: quitarlo (YAGNI). No bloquea.
- **M2** · `apps/api/src/db/schema.ts:62-67` · el `ALTER TABLE` en `crearEsquema` es aceptable: idempotente (`PRAGMA table_info`), sentencias literales y compatible con BD anteriores a E3. No es un hallazgo.
- **M3** · `apps/api/src/repositorio.ts` (`importePagadoEnElDia`) · carga todos los préstamos `FINALIZADO` del usuario y filtra el día en JS. Correcto para `Europe/Madrid`; escala mal, sin impacto en el volumen del hackathon.

## Cumplimiento de estándares
Reglas puras en `domain/tarifas.ts`; sin `new Date()` ni `Date.now()` en el dominio (reloj inyectado); importes en céntimos enteros (50 % con `.5` hacia arriba vía `Math.round`); día natural en `Europe/Madrid`; orden tarifa → bono → tope → recargo, y el recargo no cuenta para el tope; bono elegido al inicio; códigos de error de devolución sin cambios; sin IA ni autenticación. UI con `formatearEuros` (coma decimal), `aria-labelledby` y `aria-live`.

## Informe de seguridad
- Validación de entrada con zod: OK (sin endpoints ni entradas nuevas).
- SQL parametrizado: OK (el único SQL sin parámetros es el `ALTER TABLE` literal).
- Autorización por rol: OK (`validarDevolucion` sigue exigiendo el titular).
- Web sin `dangerouslySetInnerHTML`: OK.
- Secretos, `eval` y ejecución de comandos: OK; sin `.env*` en el diff.
- Mensajes de error sin trazas: OK (no se toca el manejo de errores).
- `npm audit`: no necesario (el diff no cambia `package-lock.json`).

Spec desviada: ninguna. Pendiente: tarea 4.2 (prueba manual), no verificable por el revisor.
