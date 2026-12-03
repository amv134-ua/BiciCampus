# Proposal

## Why

Hoy un préstamo se devuelve sin cobrar nada (E2 solo calcula `minutos` y `excedido`). La épica E3 pide un importe claro por viaje: tarifa estándar de bici y patinete, ventajas del bono, tope diario y recargo por exceso. Es el primer bloque de E3 (historias US-31 a US-35, issues #42 a #46); el bloque B (bloqueo, contratar bono y «Mi cuenta») se apoya en los campos que este change deja guardados.

## What Changes

- Al devolver en estación, el préstamo guarda `importeCent`, `recargoCent` y `bonoAplicado`, y la respuesta añade `totalCent` (`importeCent` + `recargoCent`).
- Tarifa estándar: bici 30 min gratis y 0,50 € por bloque de 15 min o fracción; patinete 0,50 € de desbloqueo + 0,15 € por minuto.
- Bono: `BASICO` da 60 min gratis en bici; `PLUS` además da 50 % en patinete (`.5` hacia arriba). Se usa el bono vigente en el instante de **inicio** del préstamo (`desde` y `hasta` incluidos, día en `Europe/Madrid`).
- Tope diario de 6,00 € en tarifas por día natural de la devolución; el recargo no cuenta para el tope.
- Recargo de 5,00 € si el préstamo queda `excedido` (más de 240 min), sin descuento de bono.
- Nueva tabla `bono` (esquema y semilla de u2 y u3) para poder aplicarlos; **contratar** un bono queda para el change B (US-37).
- Interfaz: la confirmación de devolución muestra el importe, el recargo, el total y el bono aplicado, en euros con coma decimal.

## Capabilities

### New Capabilities
- `tarifas`: cálculo del importe de un préstamo (tarifa estándar, bono vigente al inicio, tope diario y recargo por exceso).

### Modified Capabilities
- `devoluciones`: la devolución en estación registra y devuelve `importeCent`, `recargoCent`, `totalCent` y `bonoAplicado` (requisito ADDED; los existentes no cambian).
- `interfaz-web`: la confirmación de devolución muestra los importes (requisito ADDED).

## Impact

- `apps/api/src/domain/` (función pura nueva de tarifas), `repositorio.ts` (`devolverPrestamo` calcula y guarda), `db/schema.ts` y `db/seed.ts` (tabla `bono` y columnas de `prestamo`), `domain/prestamos.ts` (tipo `Prestamo`).
- `apps/web`: confirmación tras devolver (`PanelPrestamo`/`App`), formato de euros.
- Sin dependencias nuevas. Sin cambios en códigos de error. Fuera de este change: bloqueo (US-36), contratar bono (US-37), «Mi cuenta» (US-38, US-39), devolución libre y su recargo de 1,00 € (US-7).
