# Design

## Context

La interfaz necesita recuperar el préstamo en curso tras una recarga o un cambio de usuario demo. El dato ya existe (`prestamo` con `estado = 'EN_CURSO'`) y R4 garantiza como máximo uno por usuario, pero no hay lectura por usuario. El usuario se identifica con `X-Usuario-Id` (`usuarioActual` en `apps/api/src/app.ts`). Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**
- Una consulta de solo lectura del préstamo en curso del usuario identificado, con el formato `Prestamo` ya existente.

**Non-Goals:**
- Tocar R2 o cualquier regla de reservar, desbloquear o devolver: ya están aplicadas y probadas (`[US-26] CA2`, `[US-23] CA5`).
- Consultar la reserva vigente, el histórico o un préstamo por id (`GET /api/prestamos/:id`); no hacen falta para las pantallas de E1/E2.
- Calcular en la API el tiempo transcurrido o el nombre de la estación: la interfaz los obtiene de `inicio` y de `GET /api/estaciones`.

## Decisions

1. **Ruta `GET /api/prestamos/en-curso`** (la propuesta del usuario). No existe `GET /api/prestamos/:id`, así que no hay colisión de rutas; si en el futuro se añade, `en-curso` debe registrarse antes.
2. **Respuesta cuando no hay préstamo: `200 { "prestamo": null }`** (a decidir en la Puerta 2). Tener o no un préstamo es un estado normal, no un error, y la interfaz lo consulta al cargar. Alternativas descartadas: `404 PRESTAMO_NO_ENCONTRADO` (genera un error en consola en cada carga y mezcla "no hay" con "id inexistente", código que ya usa devolver); `200 null` sin envoltorio (cuerpo JSON `null`, frágil para clientes y supertest, y tipos mezclados en la respuesta). El envoltorio `{ prestamo }` permite ampliar la respuesta (p. ej. con la reserva vigente) sin romper el contrato.
3. **Cualquier rol identificado puede consultar**: OPERARIO y GESTOR reciben `{ "prestamo": null }`. Sin usuario identificado: `422 ROL_NO_AUTORIZADO` con el mensaje habitual, igual que reservar y desbloquear.
4. **Consulta en el repositorio** (`prestamoEnCursoDelUsuario(db, usuarioId)`): `SELECT … FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO' ORDER BY inicio DESC LIMIT 1`, con las mismas columnas y el mismo mapeo (`excedido` a booleano) que `prestamoPorId`. Se reutiliza la proyección para que ambos devuelvan exactamente el mismo `Prestamo`.
5. **Sin reloj**: la consulta no depende de `ahora`; un préstamo `EN_CURSO` lo es hasta que se devuelve (el mantenimiento solo marca `excedido`).
6. **Tests**: `[US-23] CA7` a `CA12`, en un fichero de API nuevo. Son criterios añadidos por este change a US-23; no figuran en `historias-E2.md` (cuyos escenarios llegan a CA6), y se dice así en la trazabilidad.

## Risks / Trade-offs

- [Datos inconsistentes con más de un `EN_CURSO` por usuario] → R4 lo impide; la consulta toma el más reciente y los tests no lo preparan.
- [Contrato nuevo que la interfaz consume] → el formato queda fijado en la spec y probado por escenario; un cambio posterior exige otro change.
