# Design

## Context

US-1 dejó la tabla `zona` y las zonas semilla, y `createApp(db)` con la capa repositorio → dominio → ruta. No hay tabla `usuario` ni forma de identificar al usuario de una petición; E0 solo pide un "selector de usuario de demo" sin autenticación real. Motivación y alcance: ver `proposal.md`; requisitos: ver `specs/zonas/spec.md`. Decisiones previas: Puerta 1 · CR1 (1: endpoints de zonas y id generado; 2: `ROL_NO_AUTORIZADO` es 422).

## Goals / Non-Goals

**Goals:**
- Listar y crear zonas con permiso por rol.
- Un mecanismo mínimo de identificación del usuario que E2 a E4 reutilicen sin cambiarlo.

**Non-Goals:**
- Login, JWT, OAuth o sesiones (fuera de alcance en E0).
- Devolver en zona y sus rechazos (US-7, US-8, US-11), recoger (US-9), reservar (US-10) y UI.
- Editar o borrar zonas.

## Decisions

Las dos primeras decisiones amplían el contrato y **se aprueban en la Puerta 2**.

- **D1 · Identificación del usuario (a aprobar)**: cabecera `X-Usuario-Id` con el id demo (`u1` a `u5`). Tabla `usuario(id, nombre, rol, bono)` sembrada con los cinco usuarios de E0 (se guarda el rol; el bono y sus fechas los añadirá E3 cuando se necesiten, por lo que ahora solo `id`, `nombre`, `rol`). Un helper en `src/domain/usuarios.ts` (`puedeCrearZona(rol)` puro) y otro de ruta `usuarioActual(req)` que lee la cabecera y busca el usuario. Alternativas descartadas: parámetro `?usuario=` (se mezcla con filtros y queda en logs) y sesión con cookie (es autenticación, fuera de alcance).
- **D2 · Id de zona (a aprobar)**: `Z-` más el siguiente número libre con relleno de ceros a dos cifras, calculado en el repositorio dentro de una transacción (`max(numero) + 1`). Con la semilla actual daría `Z-04`, pero los tests no lo comprueban: solo el patrón `^Z-\d{2,}$` y que es único (decisión 1 de la Puerta 1 · CR1).
- **D3 · Códigos de error**: `ROL_NO_AUTORIZADO` → 422 (contrato, decisión 2). Para cuerpo inválido se propone el código `PETICION_INVALIDA` → 422, que no existe en las épicas (decisión 3 de la Puerta 1 · CR1 habla de "error de validación de la petición, sin código de épica"); se hereda el patrón `{ code, message }` de `FILTRO_INVALIDO`. Una petición sin cabecera o con usuario desconocido se trata como sin rol autorizado: `ROL_NO_AUTORIZADO`.
- **D4 · Orden de validación en el alta**: primero el rol, luego el cuerpo (un usuario no autorizado no averigua cómo es el cuerpo válido).
- **Dominio puro**: `src/domain/zonas.ts` con la validación del alta y la representación `{ id, nombre, tipo }`; `usuarios.ts` con la regla de permiso. Sin reloj (nada depende del tiempo).
- **Datos**: `repositorio.ts` gana `todasLasZonas(db)`, `crearZona(db, { nombre, tipo })` y `usuarioPorId(db, id)`. `schema.ts` gana `CREATE TABLE IF NOT EXISTS usuario` y `seed.ts` inserta u1 a u5 (con `DELETE FROM usuario` en el borrado previo).
- **Respuesta**: `201` con `{ id, nombre, tipo }` al crear; `GET` devuelve el array ordenado por id.
- **Ruta con prefijo `/api`**: las historias escriben `/zonas` sin el prefijo.

## Risks / Trade-offs

- [`X-Usuario-Id` es falsificable] → Es lo que pide E0 (selector demo, sin autenticación real); no se pretende seguridad. La UI enviará la cabecera según el selector.
- [`PETICION_INVALIDA` y `X-Usuario-Id` no vienen de las épicas] → Se marcan como decisiones de diseño a aprobar y quedarán en `decisiones.md` si se aprueban; si se rechaza el nombre del código, se acuerda otro en la Puerta 2 (`FILTRO_INVALIDO` no sirve: es de la búsqueda).
- [El id depende del máximo actual] → Las zonas no se borran en este change, así que no se reutilizan ids; la transacción evita duplicados.
- [Tabla `usuario` mínima] → E3 añadirá el bono sin romper lo de aquí (añadir columnas).
