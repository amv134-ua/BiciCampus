# Tasks

## 1. Consulta y ruta

- [ ] 1.1 Añadir `prestamoEnCursoDelUsuario(db, usuarioId)` en `apps/api/src/repositorio.ts` (misma proyección que `prestamoPorId`) y verificar con los tests de API del grupo 2.
- [ ] 1.2 Añadir `GET /api/prestamos/en-curso` en `apps/api/src/app.ts`: `422 ROL_NO_AUTORIZADO` sin usuario identificado; si no, `200 { prestamo }` con el préstamo o `null`. Verificar con `npx vitest run test/prestamo-en-curso.api.test.ts`.

## 2. Tests de aceptación

- [ ] 2.1 Crear `apps/api/test/prestamo-en-curso.api.test.ts` con un test por escenario: `[US-23] CA7` a `[US-23] CA12` (con préstamo, sin préstamo, tras devolver, otro usuario, solo reserva, usuario no identificado). Verificar que los seis pasan y que antes de 1.2 fallan.

## 3. Integración

- [ ] 3.1 Ejecutar `npm test` y `npm run build` en la raíz y verificar que ambos terminan en verde, sin romper los tests de US-22 a US-30.

## Workflow follow-up

- Revisión independiente, Puerta 3, archivado del change (`openspec archive e2-prestamo-en-curso --yes`) y PR con `Refs #21`.
