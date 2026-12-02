# Tasks

## 1. Dominio y datos

- [x] 1.1 Crear `apps/api/src/domain/prestamos.ts` con `nuevoPrestamo` (`EN_CURSO`, `inicio` = `ahora`, estación de origen del vehículo, nulos en destino, fin y minutos, `excedido` false) y ampliar `apps/api/src/domain/reservas.ts` con `validarDesbloqueo` que reutiliza la lista de reglas R2 → R4 → R5; tests unitarios en `apps/api/test/prestamos.domain.test.ts`: cada regla, el orden, 20 % pasa y 19 % falla, una bici no falla R5 y un vehículo `RESERVADO` o `EN_USO` es `VEHICULO_NO_DISPONIBLE`; verificar con `npx vitest run test/prestamos.domain.test.ts`.
- [x] 1.2 Añadir al repositorio `crearPrestamo(db, datos, generarCodigo?)` (transacción: inserta el préstamo con id `PR-NNNN` y código `BC-XXXX` único, con reintento ante `UNIQUE`, y pasa el vehículo a `EN_USO` con `estacion_id` nulo); verificar en `apps/api/test/prestamos.repositorio.test.ts`: el préstamo `EN_CURSO` con origen ST-01 para B-001, el vehículo `EN_USO` sin estación, dos altas no repiten id ni código (con un generador forzado a chocar una vez), y un fallo no deja datos a medias.

## 2. Endpoint

- [ ] 2.1 Registrar `POST /api/vehiculos/:id/desbloquear` en `apps/api/src/app.ts` (con validación `zod` del formato de `:id`, compartida con `/reservar`) y respuesta 201 con el préstamo; verificar con Supertest `it('[US-23] CA1 …')` en `apps/api/test/prestamos.api.test.ts` (reloj a las 09:10 de Madrid: B-001 `EN_USO`, préstamo `EN_CURSO` con `inicio` 09:10, origen ST-01, destino, fin nulos y `excedido` false, código `^BC-[A-Z0-9]{4}$`) y el test del código distinto con dos préstamos.
- [ ] 2.2 Cubrir las reglas; verificar con `it('[US-23] CA2 …')` (P-018: 409 `BATERIA_INSUFICIENTE`, P-018 `DISPONIBLE` y sin préstamo), `CA3` (P-017: 201, `EN_USO`), `CA4` (B-060: 409 `VEHICULO_NO_DISPONIBLE`), `CA5` (P-003 reservado por u1, u2: 409 `VEHICULO_NO_DISPONIBLE`) y `CA6` (u1 con B-001 en curso, B-002: 409 `PRESTAMO_ACTIVO`). Los "Dado" preparan reservas y préstamos con inserciones directas en la BD de prueba.
- [ ] 2.3 Responder 404 `VEHICULO_NO_ENCONTRADO` para un vehículo inexistente y 422 `ROL_NO_AUTORIZADO` sin cabecera o con `X-Usuario-Id: u9`; verificar con tests sin id de criterio (los escenarios adicionales de la spec) y comprobar que ninguno crea préstamo ni cambia vehículos.
- [ ] 2.4 Verificación integral: existe un test `[US-23] CA1` a `CA6`, los tests de US-1 a US-22 siguen en verde, y `npm test` y `npm run build` están en verde.

## Workflow follow-up

- Aprobación humana de la spec en la Puerta 2 antes de implementar, y del veredicto en la Puerta 3.
- Archivar el change tras la Puerta 3 (`openspec archive us-23-desbloquear-vehiculo --yes`) para consolidar `openspec/specs/prestamos/spec.md`.
