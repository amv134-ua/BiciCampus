# Revisión US-36 · change us-36-bonos-y-cuenta · vuelta 1

Revisor: `revisor-independiente` (informe guardado por `/ciclo`, el revisor no puede escribir).
Historia principal: US-36 (el change cubre US-36 a US-39). Rama: `us-36-bonos-y-cuenta`. Change: `openspec/changes/us-36-bonos-y-cuenta/`.

## VEREDICTO: APROBADO

Puerta 2 consta en `.claude/memory/decisiones.md` («Puerta 2 · US-36 · us-36-bonos-y-cuenta»). Rama correcta, árbol limpio, commits con prefijo `[US-36]`.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK (tsc y vite).
- `npm test`: api 367 pasan / 0 fallan (39 ficheros); web 54 pasan / 0 fallan (7 ficheros).
- Sin `.skip`, `.only` ni `.todo` nuevos.

## Cobertura de criterios
- Spec `prestamos` (US-36 CA1 a CA6): `bloqueo.api.test.ts` y `bloqueo.domain.test.ts` (incluye coherencia con `usuarioBloqueado` y recuento de 30 días).
- Spec `bonos` (CA1 a CA11): `bonos.api.test.ts`, más tests extra (`ROL_NO_AUTORIZADO`, JSON inválido, orden de validación, doble contratación, un rechazo no guarda nada). Códigos y estados exactos: `FECHA_NO_PERMITIDA` 422, `BONO_YA_ACTIVO` 409, `NO_ES_TITULAR` 422, `PETICION_INVALIDA` 422.
- Spec `cuenta` (US-38 CA1 a CA7, US-39 CA1 a CA8): `cuenta.api.test.ts`; US-38 CA5 comprueba también que no se filtran datos.
- Spec `interfaz-web`: `MiCuenta.test.tsx` con 5 escenarios `[US-38] UI`, 3 `[US-39] UI` y 4 `[US-37] UI` (incluye etiquetas accesibles).

## Hallazgos (todos menores)
- **H1** · `apps/api/test/restricciones.api.test.ts:61-103` · `dosExcesos()` inserta ahora excesos que duplican los sembrados de u3; esos tests de bloqueo de US-24 pasarían igualmente sin su «Dado». Aserciones no debilitadas. Mejora opcional: borrar los excesos sembrados en el `beforeEach`, como en `restricciones.repositorio.test.ts:11-12`.
- **H2** · `apps/web/src/MiCuenta.tsx:147` · «Fecha de inicio» es `type="text"` con placeholder y ayuda, no `type="date"`. Adición no recogida en la spec; mantiene la etiqueta asociada y el formato `YYYY-MM-DD`.
- **H3** · `apps/web/src/Cabecera.tsx:35` · botón «Volver a estaciones» no pedido por la spec; inocuo.
- **H4** · `MiCuenta.tsx` y `errores.ts` · `NO_ES_TITULAR` muestra el texto existente, que habla del préstamo y no del bono. Cumple «mensaje en castellano»; redacción mejorable.

## Puntos de atención
1. Cambios en tests existentes: sin debilitamiento. Los contadores ignoran `PR-S%`; `reservas.repositorio` pasa de 0 a 2 préstamos tras la semilla (justificado); el `DELETE` de `PR-S001` deja el mismo exceso que insertaba el test original; ningún `it` borrado, renombrado ni comentado.
2. Adiciones fuera de la spec: H2 y H3. Historial vacío sin texto y sin aviso con 2 o más excesos sin bloqueo vigente son coherentes con la spec (el aviso solo se define para 1 exceso).
3. `usuarioBloqueado` se redefine como `finBloqueo !== null`: mismo intervalo `[segundo exceso, +7 días)`, 30 días exactos incluidos, devuelve el fin más tardío; test de coherencia con cinco instantes límite.
4. Estándares: reglas puras en `bloqueo.ts` y `bonos.ts`, `now` inyectado, sin `new Date()` ni `Date.now()`; día en `Europe/Madrid` con `diaMadrid`; céntimos enteros; orden titular → cuerpo → fecha → bono con alta en transacción.

## Integridad
Las specs del change no cambian tras la Puerta 2 (`a6c74bb`); `tasks.md` solo cambia casillas y la 4.3 sigue sin marcar. Sin cambios en `package*.json`, settings, hooks, workflows ni épicas. La semilla solo añade los dos préstamos de u3.

## Informe de seguridad
- Validación de entrada con zod (`cuerpoBono`, `esFechaReal`): OK.
- SQL parametrizado: OK.
- Autorización: `exigirTitular` en `/api/usuarios/:id/bonos` y `/cuenta`; sin usuario `ROL_NO_AUTORIZADO`, otro usuario `NO_ES_TITULAR` antes de leer datos; tests de no fuga: OK.
- Web sin `dangerouslySetInnerHTML`: OK.
- Secretos, `eval`, comandos y ficheros: OK.
- Mensajes de error fijos, sin trazas: OK.
- Dependencias: `package-lock.json` sin cambios; `npm audit` no necesario.

Spec desviada: ninguna. Pendiente: tarea 4.3 (prueba manual a 360 px con u1, u2 y u3), no verificable por el revisor.
