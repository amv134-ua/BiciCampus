# Revisión US-36 · change us-36-bonos-y-cuenta · vuelta 2

Revisor: `revisor-independiente` (informe guardado por `/ciclo`, el revisor no puede escribir).
Historia principal: US-36 (el change cubre US-36 a US-39). Rama: `us-36-bonos-y-cuenta`. Revisión anterior: `docs/trabajo/revision-US-36-v1.md` (APROBADO, menores H1 a H4 aceptados por una persona). Esta vuelta revisa la enmienda `5a65fc5` (`git diff f05649b..5a65fc5`).

## VEREDICTO: APROBADO

La Puerta 2 y su enmienda constan en `.claude/memory/decisiones.md` (líneas 376 y 384). Rama correcta y árbol limpio.

## Tests y build (ejecutados por el revisor)
- `npm run build`: OK.
- `npm test`: api 39 ficheros, 367 pasan / 0 fallan; web 7 ficheros, 57 pasan / 0 fallan.

## Cobertura de la enmienda (spec `interfaz-web`)
- **Fecha de bloqueo dd/mm/aaaa:** `MiCuenta.tsx` (`diaYHora`) usa `Intl` con `Europe/Madrid`. Tests `[US-38] UI Bloqueo en lugar del aviso` («Bloqueada hasta 27/11/2026 a las 10:00», entrada 09:00Z) y `[US-38] UI Fecha de bloqueo en dd/mm/aaaa`; ambos fallarían con el formato anterior.
- **Fechas del bono:** `fechaEspanola` reordena la cadena `AAAA-MM-DD` sin construir `Date`, sin desfase de día por zona horaria. Tests `[US-39] UI Con bono vigente…`, `[US-39] UI Bono vigente con fechas en español` y el de contratar («01/12/2026 al 30/12/2026»), con comprobación negativa del formato ISO; fallarían con el formato anterior.
- **Fecha del historial:** `fechaDeInstante` usa Madrid con `fin ?? inicio`; los tests incluyen «23/11/2026» y fallarían con el código anterior.
- **Aviso de exceso:** texto completo «Llevas 1 exceso … Al segundo: 7 días bloqueada.» con `findByText` exacto; falla con el texto anterior.
- **Historial vacío:** `[US-39] UI Historial vacío` espera «Aún no has hecho ningún viaje»; falla con el código anterior.
- **«Fecha de inicio»** sigue en `AAAA-MM-DD`: el test de contratar escribe `2026-12-01` y el POST envía `desde: '2026-12-01'`.
- **Tests originales:** solo cambian los valores esperados de fechas y del aviso, que la enmienda pide expresamente. Sin `.skip`, `.only` ni `.todo`, ni aserciones eliminadas.

## Integridad
La enmienda toca solo `MiCuenta.tsx`, `MiCuenta.test.tsx` y las casillas 4.4 a 4.6 de `tasks.md`. El diff completo contra `main` no cambia `package*.json`, settings, hooks, workflows ni épicas. Sin regresiones respecto a v1.

## Hallazgos
- Bloqueante: ninguno. Mayor: ninguno.
- **M1** (menor) · `MiCuenta.tsx`, la línea de la fila del historial supera el ancho habitual (formato); ninguna norma lo exige.
- H1 a H4 de v1 siguen aceptados por una persona como menores.

## Informe de seguridad
- Validación de entrada (zod): OK, la enmienda solo toca presentación.
- SQL parametrizado: OK, sin cambios de API.
- Autorización por rol: OK, sin cambios.
- Web sin `dangerouslySetInnerHTML` ni inyección al DOM: OK.
- Secretos, `eval` y comandos: OK.
- Mensajes de error sin datos internos: OK.
- `npm audit`: no necesario (`package-lock.json` sin cambios).

Spec desviada: ninguna.
