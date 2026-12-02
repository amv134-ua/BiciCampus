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

Las decisiones D1 a D3 amplían el contrato y **se aprueban en la Puerta 2**; D2 y D3 incluyen las precisiones pedidas tras la revisión semántica.

- **D1 · Identificación del usuario (a aprobar)**: cabecera `X-Usuario-Id` con el id demo (`u1` a `u5`). Tabla `usuario(id, nombre, rol)` sembrada con los cinco usuarios de E0. El bono y sus fechas no se modelan aquí: los añadirá E3 con nuevas columnas cuando los necesite. Un helper en `src/domain/usuarios.ts` (`puedeCrearZona(rol)` puro) y otro de ruta `usuarioActual(req)` que lee la cabecera y busca el usuario. Alternativas descartadas: parámetro `?usuario=` (se mezcla con filtros y queda en logs) y sesión con cookie (es autenticación, fuera de alcance).
- **D2 · Id de zona (a aprobar)**: `Z-` más el número siguiente al mayor sufijo numérico existente, con un mínimo de dos cifras (`Z-04`, …, `Z-99`, `Z-100`), calculado en el repositorio dentro de una transacción. No se reutiliza ningún id. `GET` ordena por el sufijo numérico (no alfabético: `Z-100` va después de `Z-99`); como el id es texto, el orden se hace en el dominio. Con la semilla actual el primero creado es `Z-04`, pero la decisión 1 de la Puerta 1 · CR1 no impone ese valor, así que el test de la API comprueba el patrón `^Z-d{2,}$` y la unicidad, y los tests del dominio y del repositorio comprueban el siguiente número y el orden numérico (incluido `Z-99` → `Z-100`).
- **D2b · Nombre**: se guarda recortado (sin espacios al principio ni al final); un nombre vacío o solo de espacios es inválido. Se permiten nombres duplicados: CR1 no pide unicidad, así que no hay restricción `UNIQUE`.
- **D3 · Códigos de error**: `ROL_NO_AUTORIZADO` → 422 (contrato, decisión 2). Para cuerpo inválido se propone el código `PETICION_INVALIDA` → 422, que no existe en las épicas (decisión 3 de la Puerta 1 · CR1 habla de "error de validación de la petición, sin código de épica"); se hereda el patrón `{ code, message }` de `FILTRO_INVALIDO`. Una petición sin cabecera o con usuario desconocido se trata como sin rol autorizado: `ROL_NO_AUTORIZADO`. Un JSON mal formado o un cuerpo ausente también responden 422 `PETICION_INVALIDA` con `{ code, message }`: se captura el error del analizador JSON de Express en la ruta (o un manejador de errores de la app) para que no salga la respuesta por defecto.
- **D4 · Orden de validación en el alta**: primero el rol, luego el cuerpo (un usuario no autorizado no averigua cómo es el cuerpo válido).
- **Dominio puro**: `src/domain/zonas.ts` con la validación del alta y la representación `{ id, nombre, tipo }`; `usuarios.ts` con la regla de permiso. Sin reloj (nada depende del tiempo).
- **Datos**: `repositorio.ts` gana `todasLasZonas(db)`, `crearZona(db, { nombre, tipo })` y `usuarioPorId(db, id)`. `schema.ts` gana `CREATE TABLE IF NOT EXISTS usuario` y `seed.ts` inserta u1 a u5 (con `DELETE FROM usuario` en el borrado previo).
- **Respuesta**: `201` con `{ id, nombre, tipo }` al crear; `GET` devuelve el array ordenado por el sufijo numérico del id.
- **Ruta con prefijo `/api`**: las historias escriben `/zonas` sin el prefijo.

## Risks / Trade-offs

- [`X-Usuario-Id` es falsificable] → Es lo que pide E0 (selector demo, sin autenticación real); no se pretende seguridad. La UI enviará la cabecera según el selector.
- [`PETICION_INVALIDA` y `X-Usuario-Id` no vienen de las épicas] → Se marcan como decisiones de diseño a aprobar y quedarán en `decisiones.md` si se aprueban; si se rechaza el nombre del código, se acuerda otro en la Puerta 2 (`FILTRO_INVALIDO` no sirve: es de la búsqueda).
- [El id depende del máximo actual] → Las zonas no se borran en este change, así que no se reutilizan ids; la transacción evita duplicados concurrentes.
- [Tabla `usuario` mínima] → E3 añadirá el bono sin romper lo de aquí (añadir columnas).
