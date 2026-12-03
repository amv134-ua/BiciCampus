# Tasks

## 1. Reglas puras de tarifa (US-31, US-32, US-34, US-35)

- [ ] 1.1 Crear `apps/api/src/domain/tarifas.ts` con `importeBase`, `aplicarTope` y `recargoPorExceso`, y su test de dominio `apps/api/test/tarifas.domain.test.ts` con un `it('[US-n] CAx …')` por criterio calculable sin BD (US-31 CA1 a CA6, US-32 CA1, CA2, CA4 a CA6, US-34 CA1 a CA3 y CA5, US-35 CA1 a CA4); verificar con `npx vitest run apps/api/test/tarifas.domain.test.ts`.
- [ ] 1.2 Añadir en el dominio la función que elige el bono vigente al inicio (`desde <= día(inicio) <= hasta`, día en `Europe/Madrid`) y verificar con tests `[US-33] CA1` a `CA5` (bordes `desde` y `hasta` incluidos).

## 2. Esquema, semilla y repositorio

- [ ] 2.1 Añadir la tabla `bono` y las columnas `importe_cent`, `recargo_cent`, `bono_aplicado` a `prestamo` en `db/schema.ts`; ampliar `Prestamo` y la serialización con `totalCent`; verificar que `npm run build` compila.
- [ ] 2.2 Sembrar el `PLUS` de u2 y el `BASICO` de u3 en `db/seed.ts` (con `DELETE FROM bono` previo) y ampliar `seed.test.ts`; verificar con `npx vitest run apps/api/test/seed.test.ts`.
- [ ] 2.3 En `devolverPrestamo`, calcular y guardar `importeCent`, `recargoCent` y `bonoAplicado` en la misma transacción (bono vigente al inicio, tope con la suma de `importe_cent` del día de la devolución); verificar con los tests de API.

## 3. API y tests de aceptación

- [ ] 3.1 Escribir `apps/api/test/tarifas.api.test.ts` con un test `[US-n] CAx` por escenario de las specs `tarifas` y `devoluciones` (incluido el rechazo que no guarda importes) y verificar que pasan con `npx vitest run`.
- [ ] 3.2 Actualizar las expectativas de los tests existentes que comparan el préstamo completo, sin cambiar su comportamiento; verificar que `npm test` queda en verde.

## 4. Interfaz

- [ ] 4.1 Añadir en `apps/web` el formato de euros (coma decimal) y la confirmación de devolución con importe, recargo, total y bono aplicado, con el aviso a la vista; verificar con tests de componente `[US-31] UI …`, `[US-32] UI …` y `[US-35] UI …`.
- [ ] 4.2 Comprobar a mano en `npm run dev` una devolución con importe (dentro del horario 07:00–22:00) y anotar el resultado en el PR; verificar que el aviso es accesible y queda a la vista.

## 5. Cierre del change

- [ ] 5.1 Ejecutar `npm test` y `npm run build` y verificar que ambos terminan en verde.
