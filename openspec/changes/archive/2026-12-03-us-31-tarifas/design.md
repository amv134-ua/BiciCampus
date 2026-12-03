# Design

## Context

La devolución (`devolverPrestamo` en `repositorio.ts`) ya valida, finaliza el préstamo, deja el vehículo `DISPONIBLE` y baja la batería en una transacción; `finalizarPrestamo` calcula `minutos` y `excedido` (`esExcedido`: `minutos > 240`). No existen la tabla `bono` ni las columnas de importe. La semilla no tiene bonos. El reloj es inyectable (`ahora()`), y las fechas se guardan en UTC; los días naturales se calculan en `Europe/Madrid` (patrón de `domain/horario.ts` con `Intl.DateTimeFormat`). Ver `proposal.md` para el motivo.

## Goals / Non-Goals

**Goals:**
- Reglas de tarifa como funciones puras en `apps/api/src/domain/tarifas.ts`, sin acceso a BD, con importes enteros en céntimos.
- Guardar `importeCent`, `recargoCent` y `bonoAplicado` al devolver, en la misma transacción.

**Non-Goals:**
- Contratar bono, bloqueo y «Mi cuenta» (change B). Devolución libre y su recargo de 1,00 € (US-7). Pagos reales.

## Decisions

1. **Funciones puras.** `importeBase(tipo, minutos, bono)` (tarifa + ventaja del bono), `aplicarTope(importeCent, yaPagadoHoyCent)` = `max(0, min(importe, 600 − yaPagado))`, `recargoPorExceso(excedido)` = 500 o 0. El 50 % del patinete `PLUS` es `Math.round(x / 2)` sobre enteros positivos (`.5` hacia arriba). Alternativa descartada: decimales en euros (errores de redondeo).
2. **Orden de cálculo:** tarifa → ventaja del bono → tope → recargo. `importeCent` queda «tras bono y tope, sin recargo» (diccionario de E3); `totalCent` = `importeCent` + `recargoCent`, calculado, no guardado.
3. **Bono vigente al inicio.** Se toma el día natural de `inicio` en `Europe/Madrid` (formato `YYYY-MM-DD`) y se busca un bono del usuario con `desde <= día <= hasta`. Comparación de cadenas ISO, sin zonas horarias en la BD. Si hubiera dos, gana el de `desde` más reciente (no debería ocurrir: lo impedirá `BONO_YA_ACTIVO` en US-37).
4. **Tope.** `yaPagadoHoyCent` = suma de `importe_cent` de los préstamos `FINALIZADO` del usuario cuyo `fin` cae en el mismo día natural de `Europe/Madrid` que `ahora`. La consulta se hace dentro de la transacción de devolver. Los recargos no entran en la suma.
5. **Esquema.** Tabla `bono (id, usuario_id → usuario, tipo CHECK ('BASICO','PLUS'), desde, hasta)` con ids `BN-NNN`; columnas nuevas en `prestamo`: `importe_cent`, `recargo_cent`, `bono_aplicado` (todas nulas hasta finalizar). `Prestamo` gana esos campos más `totalCent` calculado al serializar (nulo si está en curso). La semilla añade el `PLUS` de u2 (2026-11-15 a 2026-12-14) y el `BASICO` de u3 (2026-11-01 a 2026-11-30); `npm run seed` los borra y recrea (`DELETE FROM bono` antes de `usuario`).
6. **Excedido al devolver.** Se reutiliza `finalizarPrestamo`/`esExcedido`: el recargo sale del `excedido` del préstamo ya finalizado. El mantenimiento (E2 R12) no cobra nada.
7. **Interfaz.** Función de formato de euros (céntimos → «1,00 €», coma decimal) en `apps/web`; la confirmación se muestra donde actúa el usuario, con el aviso a la vista (decisión «Interfaz» 4) y reutilizando la presentación del resto de mensajes.

## Risks / Trade-offs

- [Los tests existentes comparan el préstamo completo con `toEqual`] → el implementador actualiza solo esas expectativas añadiendo los campos nuevos; no cambia ningún comportamiento previo.
- [La semilla ahora tiene bonos y datos sembrados cambian] → el test de semilla (`seed.test.ts`) se amplía; la semilla de E1 de vehículos y estaciones no se toca (decisión 8 de E1).
- [El tope depende de `fin` guardado en UTC] → el día se calcula con `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' })`; test en el cambio de día (CA4 de US-34).
- [El cambio horario de octubre/marzo no está en los escenarios] → se confía en `Intl`; fuera de alcance de tests.
