# Decisiones

Registro de las decisiones de diseño y de proyecto del equipo (arquitectura del sistema de agentes, alcance, modelos, convenciones). Añade cada decisión con fecha, motivo y alternativas descartadas. Léelo antes de empezar a trabajar.

## Puerta 1 · E1 (2026-12-02)

1. Orden por nombre: colación española, la tilde no altera la letra base.
2. 404 de estación inactiva o inexistente: `{ code: "ESTACION_NO_ENCONTRADA", message }`.
3. `GET /vehiculos?estacionId` de una estación inactiva: lista vacía, 200.
4. `bateriaMin` fuera de 0–100 o no numérico, o `tipo` inválido: 422 con `code` "FILTRO_INVALIDO".
5. Un vehículo se representa igual en la ficha y en la búsqueda (`reservable` y "batería baja").
6. Un vehículo `EN_USO` (`estacionId` null) no aparece al filtrar por estación; sí en la lista general.
7. Las consultas correctas devuelven 200.
8. Los tests pueden preparar estados distintos de la semilla en su "Dado"; la semilla no se toca.

## Puerta 2 · US-1 (2026-12-02)

1. Change `us-1-listar-estaciones` (`openspec/changes/us-1-listar-estaciones/`) aprobado por una persona, rama `us-1-listar-estaciones`.
2. Los escenarios sin número se numeran: "Una bici averiada no cuenta" = CA9 y "Totales de la semilla" = CA10; cada uno tiene su test `[US-1] CAx`.
3. La semilla incluye las 3 zonas de CR1 (`Z-01` LIBRE, `Z-02` PROHIBIDA, `Z-03` LIBRE); la tabla `zona` nace en US-1 y `vehiculo.zona_id` tiene FK.

## Puerta 3 · US-1 (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-1-v1.md` (APROBADO, vuelta 1) aceptado por una persona: «Aprobado» tras revisar el veredicto y el diff de `us-1-listar-estaciones`.
2. Tras la entrega de US-1 se para el ciclo: no se sigue con US-2 hoy.

## Diseño de /ciclo (2026-12-02)

1. El veredicto del `revisor-independiente` lo guarda `/ciclo` (el revisor no tiene Write), en `docs/trabajo/revision-US-<n>-v<k>.md`, versionado y sin sobrescribir.
2. El Bash del revisor queda limitado como guardarraíl por instrucción; un hook que lo restrinja es mejora futura.
3. Usamos solo la v2 del diagrama (`sistema-agentes-v2.drawio`) como fuente de diseño; la v1 queda descartada.

## Puerta 1 · CR1 (2026-12-02)

Aprobada expresamente por el usuario el 2-dic-2026: las 11 decisiones y las historias de `docs/trabajo/historias-CR1.md` (US-1, US-3 y US-5 modificadas; US-6 a US-11 nuevas). La numeración 1–11 es la de las marcas `# PROPUESTA (decisión n)` del documento y resuelve sus 11 preguntas abiertas.

1. Zonas: `POST /zonas` con `{ nombre, tipo }` → 201 y `GET /zonas` → 200; el id lo genera el mecanismo de ids del proyecto (no se fija `Z-04`). Solo el `GESTOR` crea (`ROL_NO_AUTORIZADO`). Motivo: el CR1 solo define la entidad y la UI necesita listarlas.
2. HTTP: `409` para conflictos de estado (`VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`, `ESTACION_NO_OPERATIVA`, `DEVOLUCION_LIBRE_BLOQUEADA`); `422` para violaciones de la petición (`DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `ROL_NO_AUTORIZADO`, `FILTRO_INVALIDO`). Vale también para E2 a E4. Motivo: E0 solo fija "409 o 422". Los estados no se escriben en los criterios Gherkin. **`ZONA_NO_ENCONTRADA` usa HTTP 404** por coherencia con `ESTACION_NO_ENCONTRADA` (Puerta 1 de E1): decisión de diseño añadida al contrato, **no** un código especificado por el CR1, y excepción al "409 o 422" de E0.
3. Devolver lleva exactamente uno de `zonaId` o `estacionId`; ambos o ninguno es error de validación de la petición (sin código de épica). Zona inexistente: `ZONA_NO_ENCONTRADA` (404, decisión 2). Orden de validación al devolver: validación de la petición → `NO_ES_TITULAR` → `DEVOLUCION_LIBRE_NO_PERMITIDA` → `ZONA_NO_ENCONTRADA` → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA` (respeta el orden del CR1 e inserta `ZONA_NO_ENCONTRADA`).
4. Recargo: una devolución libre de un préstamo `excedido` suma `recargoCent = 500 + 100 = 600`, separado de `importeCent` (limitado por el tope diario). Motivo: C5 dice `recargoCent += 100`. La respuesta distingue `importeCent`, `recargoCent` y `totalCent`.
5. Ventana de C6: móvil de 168 h. Una devolución anterior cuenta si es una devolución libre aceptada y su instante de finalización es **estrictamente posterior** a (ahora − 168 horas); la de exactamente 168 h no cuenta. Las rechazadas no cuentan.
6. Cualquier devolución rechazada deja intactos el préstamo (sigue en curso) y el vehículo, no solo `ZONA_PROHIBIDA`. Motivo: E2 pide validar y devolver un error claro.
7. `recoger` solo admite vehículos `FUERA_DE_ESTACION`; si no, `VEHICULO_NO_DISPONIBLE`. Orden: `ROL_NO_AUTORIZADO` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_NO_OPERATIVA` → `ESTACION_LLENA`. No añade códigos.
8. Filtro `estado` inválido: `FILTRO_INVALIDO` (422), como la decisión 4 de la Puerta 1 de E1. Estados válidos: `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO`, `FUERA_DE_ESTACION`.
9. El catálogo muestra `zonaId` y `zonaNombre`, nulos si el vehículo no está `FUERA_DE_ESTACION`. Un vehículo fuera de estación no aparece en ninguna ficha de estación.
10. `Prestamo` gana `zonaDestinoId` con exclusión mutua con `estacionDestinoId`. Tres estados: en curso (ambos `null`); devuelto en estación (`estacionDestinoId` con valor, `zonaDestinoId` `null`); devuelto en zona (`zonaDestinoId` con valor, `estacionDestinoId` `null`).
11. `excedido` y el proceso de mantenimiento (E2 R12) se aplican igual a las devoluciones libres, sin cambios.

Aprobaciones adicionales de la misma Puerta 1:

- **Separación de US-8 y US-11:** el control del límite de 3 devoluciones libres (C6) pasa de US-8 a la historia nueva **US-11**, asignada como siguiente identificador global (el último era US-10). US-8 conserva su número y los de sus escenarios (CA1, CA4, CA6 a CA9).
- **Excepción a la skill `gherkin` (regla 3, numeración `CA` sin huecos):** en US-8 los escenarios movidos a US-11 (CA2, CA3, CA5, CA10 a CA13) dejan su hueco y no se reutilizan ni se desplazan, para conservar los identificadores originales y su trazabilidad. Los tests de US-8 llevan esos números (`it('[US-8] CA4 …')`).

## Puerta 2 · US-2 · us-2-ficha-estacion (2026-12-02)

1. Change `us-2-ficha-estacion` (`openspec/changes/us-2-ficha-estacion/`) aprobado por una persona, rama `us-2-ficha-estacion`.
2. `reservable = false` también para vehículos `RESERVADO` y `AVERIADO`, además de los patinetes con batería < 20 (supuesto del design, confirmado).
3. Campos del vehículo en la ficha: `id`, `tipo`, `estado`, `bateria`, `reservable`, `marca` (`"batería baja"` o `null`). US-2 implementa la función compartida de representación; US-4 añade sus tests.

## Puerta 3 · US-2 · us-2-ficha-estacion (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-2-v1.md` (APROBADO, vuelta 1) aceptado por una persona: «aprobado» tras revisar el veredicto.
2. Hallazgos menores H1 (validar `:id` con zod) y H2 (limpieza de imports/casts en tests) quedan como mejora futura, sin bloquear la entrega.

## Puerta 2 · US-3 · us-3-buscar-vehiculos (2026-12-02)

1. Change `us-3-buscar-vehiculos` (`openspec/changes/us-3-buscar-vehiculos/`) aprobado por una persona, rama `us-3-buscar-vehiculos`. Cubre CA1 a CA6; CA7 a CA10 de CR1 serán un change posterior.
2. La búsqueda nace como capacidad nueva `vehiculos` (no se añade a `estaciones`); el change de CR1 la modificará.
3. La respuesta de `GET /api/vehiculos` añade `estacionId` a los campos de la ficha; la ficha no cambia.
4. Los vehículos de estaciones inactivas se excluyen en la consulta (R1). El comportamiento con filtros inválidos queda para US-5.

## Puerta 3 · US-3 · us-3-buscar-vehiculos (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-3-v1.md` (APROBADO, vuelta 1) aceptado por una persona: «aprobado» tras revisar el veredicto.
2. Hallazgos menores H1 (esquema `zod` de la query, se introduce en US-5 con `FILTRO_INVALIDO`) y H2 (`.slice()` redundante) quedan como mejora futura, sin bloquear la entrega.
3. La PR usa `Refs #3`: CR1 modifica US-3 (CA7 a CA10) y su change aún no está archivado.

## Puerta 2 · US-3 · us-3-cr1-fuera-de-estacion (2026-12-02)

1. Change `us-3-cr1-fuera-de-estacion` (`openspec/changes/us-3-cr1-fuera-de-estacion/`) aprobado por una persona, rama `us-3-cr1-fuera-de-estacion`. Modifica la spec vigente `vehiculos`; cubre CA7 a CA10 de CR1 (CA1 a CA6 no cambian).
2. Un `estado` inválido se ignora en este change; el 422 `FILTRO_INVALIDO` queda para US-5 (CA7 de CR1).
3. `zonaId` y `zonaNombre` salen null si el vehículo no está `FUERA_DE_ESTACION`, aunque la fila tenga zona (decisión 9 de CR1).
4. `soloDisponibles` no cambia de código; CA8 se fija con un test.

## Puerta 3 · US-3 · us-3-cr1-fuera-de-estacion (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-3-v2.md` (APROBADO, vuelta 1) aceptado por una persona: «aprobado». El usuario autorizó expresamente aprobar las puertas de las historias restantes para cerrar los issues, manteniendo la revisión independiente.
2. Hallazgo menor M1 (`zod` para `estado`) se resuelve en US-5 con `FILTRO_INVALIDO`.
3. Esta es la entrega que cierra US-3: la PR usa `Closes #3`.

## Puerta 2 · US-4 · us-4-bateria-baja (2026-12-02)

1. Change `us-4-bateria-baja` (`openspec/changes/us-4-bateria-baja/`) aprobado por una persona (el usuario autorizó expresamente aprobar las puertas restantes), rama `us-4-bateria-baja`.
2. El change se reduce a spec (requisito ADDED en `vehiculos`) y tests de aceptación CA1 a CA3: `representarVehiculo` (US-2) y el catálogo (US-3) ya implementan R6; no se duplica la lógica (decisión 5 de E1).

## Puerta 3 · US-4 · us-4-bateria-baja (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-4-v1.md` (APROBADO, vuelta 1) aceptado por una persona (el usuario autorizó expresamente aprobar las puertas restantes).
2. M1 (merge sin prefijo `[US-4]`) no bloquea. CR1 deja US-4 sin cambio: la PR usa `Closes #4`.

## Puerta 2 · US-5 · us-5-casos-limite-busqueda (2026-12-02)

1. Change `us-5-casos-limite-busqueda` (`openspec/changes/us-5-casos-limite-busqueda/`) aprobado por una persona (el usuario autorizó expresamente aprobar las puertas restantes), rama `us-5-casos-limite-busqueda`. Cubre CA1 a CA6; CA7 de CR1 (`estado` inválido) será un change posterior.
2. La query se valida con `zod`; `tipo` inválido y `bateriaMin` no numérico, vacío o fuera de 0–100 devuelven 422 `FILTRO_INVALIDO` con mensaje genérico (sin eco del valor).
3. CA1 a CA3 ya se cumplen: solo tests.

## Puerta 3 · US-5 · us-5-casos-limite-busqueda (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-5-v1.md` (APROBADO, vuelta 1) aceptado por una persona (el usuario autorizó expresamente aprobar las puertas restantes).
2. Hallazgo menor m1 (`estacionId`, `soloDisponibles` y `estado` sin `zod`) se aborda en el change de CR1 sobre US-5.
3. La PR usa `Refs #5`: CR1 modifica US-5 (CA7, `estado` inválido) y su change no está archivado. El change de CR1 usará `Closes #5`.

## Puerta 2 · US-5 · us-5-cr1-estado-invalido (2026-12-02)

1. Change `us-5-cr1-estado-invalido` (`openspec/changes/us-5-cr1-estado-invalido/`) aprobado por una persona (el usuario autorizó expresamente aprobar las puertas restantes), rama `us-5-cr1-estado-invalido`. Modifica la spec vigente `vehiculos`; cubre CA7 de CR1 (CA1 a CA6 no cambian).
2. `estado` inválido (incluido vacío) → 422 `FILTRO_INVALIDO` con el mismo mensaje genérico; `estado` pasa al esquema `zod`. `estacionId` y `soloDisponibles` no se validan (la épica no los trata como inválidos).

## Puerta 3 · US-5 · us-5-cr1-estado-invalido (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-5-v2.md` (APROBADO, vuelta 1) aceptado por una persona (el usuario autorizó expresamente aprobar las puertas restantes).
2. Hallazgo menor M1 (cast de tupla en `ESTADOS`) queda como mejora futura.
3. Es la entrega que cierra US-5: la PR usa `Closes #5`.

## Puerta 2 · US-6 · us-6-crear-zona (2026-12-02)

1. Change `us-6-crear-zona` (`openspec/changes/us-6-crear-zona/`) aprobado por una persona (el usuario autorizó expresamente aprobar las puertas restantes), rama `us-6-crear-zona`. Capacidades nuevas `zonas` y `usuarios`.
2. Identificación del usuario demo por cabecera `X-Usuario-Id` con tabla `usuario` sembrada con u1 a u5; sin login, JWT ni OAuth. Cabecera ausente o usuario desconocido = sin rol, y se responde `ROL_NO_AUTORIZADO` (422); no se inventa un código nuevo. Válido para E2 a E4.
3. Id de zona: `Z-` + siguiente número tras el máximo, de al menos dos cifras, en una transacción.
4. Cuerpo inválido de `POST /api/zonas` → 422 `PETICION_INVALIDA` (código de proyecto, sin código de épica, decisión 3 de CR1), mensaje fijo sin eco. El rol se comprueba antes que el cuerpo.

## Puerta 3 · US-6 · us-6-crear-zona (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-6-v2.md` (APROBADO, vuelta 2) aceptado por una persona (el usuario autorizó expresamente aprobar las puertas restantes). La vuelta 1 (`docs/trabajo/revision-US-6-v1.md`) fue RECHAZADO por M1 (rol antes del parseo del cuerpo), corregido y verificado.
2. Hallazgo menor m2 (acotar el manejador de errores a `entity.parse.failed`) queda como mejora futura.
3. US-6 es historia nueva de CR1 sin cambios pendientes: la PR usa `Closes #6`.
## Puerta 2 · US-6 · us-6-crear-zona (2026-12-02)

1. Change `us-6-crear-zona` (`openspec/changes/us-6-crear-zona/`) aprobado expresamente por una persona, rama `us-6-crear-zona`. Cubre CA1 a CA4; capacidad nueva `zonas` (solo ADDED).
2. Identificación del usuario demo: cabecera `X-Usuario-Id` (u1 a u5) y tabla `usuario(id, nombre, rol)` sembrada; sin cabecera o con usuario desconocido → `ROL_NO_AUTORIZADO` (422). `GET /api/zonas` es público. Sin autenticación real. Reutilizable por E2 a E4.
3. Id de zona: `Z-` + número siguiente al mayor existente, mínimo dos cifras (`Z-04`… `Z-99`, `Z-100`), sin reutilizar ids; `GET` ordena por el sufijo numérico, no alfabético.
4. Nombre: se guarda recortado; vacío o solo espacios es inválido; se permiten nombres duplicados (sin `UNIQUE`).
5. Cuerpo inválido, JSON mal formado o cuerpo ausente: 422 `PETICION_INVALIDA` con `{ code, message }` (código propuesto por el change, no viene de las épicas). El rol se comprueba antes que el cuerpo.

## Puerta 3 · US-6 · us-6-crear-zona (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-6-v1.md` (APROBADO, vuelta 1) aceptado expresamente por una persona.
2. Hallazgo menor M1 (el manejador de errores solo traduce `entity.parse.failed`; otros errores del analizador de cuerpo, p. ej. cuerpo demasiado grande, salen con la respuesta por defecto de Express) aceptado como no bloqueante por estar fuera del alcance de la spec; queda documentado en las evidencias como mejora futura.
3. Autorizado: archivar el change, actualizar CHANGELOG y trazabilidad y comprobar la spec vigente. Sin push, sin PR y sin fusión hasta nueva autorización.


## Puerta 3 · US-6 · us-6-crear-zona (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-6-v2.md` (APROBADO, vuelta 2) aceptado por una persona (el usuario autorizó expresamente aprobar las puertas restantes). La vuelta 1 (`docs/trabajo/revision-US-6-v1.md`) fue RECHAZADO por M1 (rol antes del parseo del cuerpo), corregido y verificado.
2. Hallazgo menor m2 (acotar el manejador de errores a `entity.parse.failed`) queda como mejora futura.
3. US-6 es historia nueva de CR1 sin cambios pendientes: la PR usa `Closes #6`.
## Puerta 1 · E2 (2026-12-02)

Aprobada expresamente por el usuario el 2-dic-2026: «Apruebo las 14 recomendaciones de E2 y las historias US-22 a US-30». Historias de `docs/trabajo/historias-E2.md` (US-22 a US-30). Las decisiones tienen la numeración 1–14 de la sección «Decisiones aprobadas» del documento.

1. Mantenimiento (R6, R12): `POST /mantenimiento/ejecutar`, rol `GESTOR`, sin restricción horaria, 200 con `{ reservasCaducadas, prestamosExcedidos }`; distinto del rebalanceo de CR2.
2. Horario `[07:00, 22:00)` (07:00 dentro, 22:00 fuera); misma convención para CR2 W1.
3. `RESERVA_CADUCADA` si la última reserva del usuario sobre ese vehículo está `CADUCADA` y el vehículo no cambió de estado; el vehículo vuelve a `DISPONIBLE` al correr el mantenimiento.
4. HTTP: 409 para `VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO`, `RESERVA_CADUCADA`, `USUARIO_BLOQUEADO`, `FUERA_DE_SERVICIO`, `BATERIA_INSUFICIENTE`, `ESTACION_LLENA`, `ESTACION_NO_OPERATIVA`; 422 para `NO_ES_TITULAR`.
5. Estación inexistente al devolver: `ESTACION_NO_OPERATIVA` (409); `ESTACION_NO_ENCONTRADA` (404) solo en consultas GET.
6. Códigos de diseño que amplían el contrato: `PRESTAMO_NO_EN_CURSO` (409), `PRESTAMO_NO_ENCONTRADO` (404), `VEHICULO_NO_ENCONTRADO` (404).
7. Cualquier rechazo de reservar, desbloquear o devolver deja intactos reserva, préstamo y vehículo.
8. Reservar también exige batería >= 20 % (`BATERIA_INSUFICIENTE`).
9. Pares R3/R4 y R5/R6 del orden de validación: tests de dominio con datos preparados, sin escenario Gherkin.
10. Excedido: `minutos > 240` (redondeo hacia arriba).
11. Reserva vigente mientras `ahora < expiraEn`.
12. Datos no fijados por los ejemplos de la épica: parámetros de test.
13. Importes en la devolución en estación: los cubre `historias-E3.md` con `importeCent`, `recargoCent`, `totalCent`.
14. Una reserva no cambia los docks (el vehículo `RESERVADO` sigue en su estación).


## Puerta 2 · US-6 · us-6-crear-zona (2026-12-02)

1. Change `us-6-crear-zona` (`openspec/changes/us-6-crear-zona/`) aprobado expresamente por una persona, rama `us-6-crear-zona`. Cubre CA1 a CA4; capacidad nueva `zonas` (solo ADDED).
2. Identificación del usuario demo: cabecera `X-Usuario-Id` (u1 a u5) y tabla `usuario(id, nombre, rol)` sembrada; sin cabecera o con usuario desconocido → `ROL_NO_AUTORIZADO` (422). `GET /api/zonas` es público. Sin autenticación real. Reutilizable por E2 a E4.
3. Id de zona: `Z-` + número siguiente al mayor existente, mínimo dos cifras (`Z-04`… `Z-99`, `Z-100`), sin reutilizar ids; `GET` ordena por el sufijo numérico, no alfabético.
4. Nombre: se guarda recortado; vacío o solo espacios es inválido; se permiten nombres duplicados (sin `UNIQUE`).
5. Cuerpo inválido, JSON mal formado o cuerpo ausente: 422 `PETICION_INVALIDA` con `{ code, message }` (código propuesto por el change, no viene de las épicas). El rol se comprueba antes que el cuerpo.

## Puerta 2 · US-22 · us-22-reservar-vehiculo (2026-12-02)

1. Change `us-22-reservar-vehiculo` (`openspec/changes/us-22-reservar-vehiculo/`) aprobado expresamente por una persona («aprobado, sigue con el implementador»), rama `us-22-reservar-vehiculo`. Cubre CA1 a CA6; capacidad nueva `reservas` (solo ADDED).
2. Reloj inyectable: `createApp(db, { ahora })`, por defecto la hora real; fechas en UTC (ISO 8601).
3. Esquema nuevo `reserva` y `prestamo` (diccionario de E2), sin semilla. Id de reserva `RES-NNNN` con contador en transacción.
4. R4 cuenta una reserva `ACTIVA` con `ahora < expiraEn` o un préstamo `EN_CURSO`; una reserva pasada pero sin procesar no bloquea (la caducidad es de US-26).
5. Usuario por `X-Usuario-Id`; sin cabecera o desconocido → `ROL_NO_AUTORIZADO` (422); no se restringe por rol al reservar.
6. HTTP: 201; `VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO`, `BATERIA_INSUFICIENTE` → 409; `VEHICULO_NO_ENCONTRADO` → 404. Orden: usuario → vehículo existe → R2 → R4 → R5.

## Puerta 3 · US-22 · us-22-reservar-vehiculo (2026-12-02)

1. Veredicto `docs/trabajo/revision-US-22-v1.md` (APROBADO, vuelta 1) aceptado expresamente por una persona («aprobado, sigue con el entregador»).
2. Hallazgos menores M1 (`:id` de la ruta sin validar con `zod`), M2 (validación R2/R4/R5 y alta sin transacción común; sin carrera real con un solo proceso) y M3 (`validarReserva` recibe `_ahora` sin usar, reservado para US-24) aceptados como no bloqueantes; quedan como mejoras pendientes en las evidencias.
3. La PR debe fusionarse después de las PR de US-6 y de las historias de E2, de las que depende la rama.

## Puerta 2 · US-23 · us-23-desbloquear-vehiculo (2026-12-02)

1. Change `us-23-desbloquear-vehiculo` (`openspec/changes/us-23-desbloquear-vehiculo/`) aprobado expresamente por una persona («aprobado, sigue con el implementador»), rama `us-23-desbloquear-vehiculo`. Cubre CA1 a CA6; capacidad nueva `prestamos` (solo ADDED).
2. Desbloquear crea el préstamo `EN_CURSO` (origen = estación del vehículo; destino, fin y minutos nulos; `excedido` false) y pasa el vehículo a `EN_USO` sin estación. Id `PR-NNNN`; código `BC-` + 4 alfanuméricos en mayúsculas, único (`crypto.randomInt`, reintento ante `UNIQUE`).
3. Reglas R2 → R4 → R5 compartidas con reservar; HTTP 201, 409 (`VEHICULO_NO_DISPONIBLE`, `PRESTAMO_ACTIVO`, `BATERIA_INSUFICIENTE`), 404 `VEHICULO_NO_ENCONTRADO`, 422 `ROL_NO_AUTORIZADO` sin usuario identificado.
4. R2 estricta: solo `DISPONIBLE`; desbloquear la propia reserva (R2 «mismo usuario») lo modificará US-26.
5. Validación y alta en una sola transacción (cierra M2 de US-22); `:id` validado con `zod` (cierra M1 de US-22).

## Puerta 3 · US-23 · us-23-desbloquear-vehiculo (2026-12-03)

1. Veredicto `docs/trabajo/revision-US-23-v2.md` (APROBADO, vuelta 2; la vuelta 1, `revision-US-23-v1.md`, fue RECHAZADO por H1) aceptado expresamente por una persona («aprobado, sigue con el entregador»).
2. H1 (validación y alta en una sola transacción) resuelto en la vuelta 2 con `desbloquearVehiculo`; cierra también M2 de US-22.
3. Hallazgos menores aceptados como no bloqueantes y anotados en las evidencias: el `''` pasado a `nuevoPrestamo` dentro del repositorio, `validarDesbloqueo` como alias de `validarReserva` y una rama 404 defensiva casi inalcanzable en `app.ts`.
4. La PR debe fusionarse después de las PR de US-6, de las historias de E2 y de US-22, de las que depende la rama.

## Puerta 2 · US-24 · us-24-horario-y-bloqueo (2026-12-03)

1. Change `us-24-horario-y-bloqueo` (`openspec/changes/us-24-horario-y-bloqueo/`) aprobado expresamente por una persona («aprobado, sigue con el implementador»), rama `us-24-horario-y-bloqueo`. Cubre CA1 a CA6; añade requisitos a las capacidades `reservas` y `prestamos` (solo ADDED).
2. R1: reservar y desbloquear de 07:00 a 22:00 en `Europe/Madrid`, intervalo `[07:00, 22:00)` (decisión 2 de la Puerta 1 · E2); `FUERA_DE_SERVICIO` 409. R3: `USUARIO_BLOQUEADO` 409. Orden R1 → R2 → R3 → R4 → R5 en ambas operaciones.
3. Cálculo del bloqueo (E3 R5, fijado aquí): instante de exceso = `fin` o, en curso, `inicio` + 4 h; dos excesos a no más de 30 días (30 exactos cuentan) bloquean desde el segundo hasta 7 días después (a exactamente 7 días ya no bloquea). Las historias de E3 podrán refinarlo con un change posterior.
4. Hora local con `Intl.DateTimeFormat`; `ahora` ya se usa en las reglas (cierra M3 de US-22). `reservar` sigue validando fuera de la transacción (M2 de US-22 queda abierto).

## Puerta 3 · US-24 · us-24-horario-y-bloqueo (2026-12-03)

1. Veredicto `docs/trabajo/revision-US-24-v1.md` (APROBADO, vuelta 1) aceptado expresamente por una persona («aprobado, sigue con el entregador»).
2. Hallazgo menor M1 (el `import` de `dentroDeHorario` está en mitad de `reservas.ts`) aceptado como no bloqueante; queda anotado en las evidencias. M2 de US-22 (reservar valida fuera de la transacción) sigue abierto como mejora.
3. La PR debe fusionarse después de las PR de US-6, de las historias de E2, de US-22 y de US-23, de las que depende la rama.

## Puerta 2 · US-25 · us-25-orden-validacion (2026-12-03)
Rama: us-25-orden-validacion. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Solo tests: orden.api.test.ts (CA1-CA5 al desbloquear + reservar R1/R2) y orden.domain.test.ts (R3 antes que R4); sin código de producción salvo discrepancia.
2. R5 antes que R6 se verificará en US-26, que añade R6 a la lista de reglas.

## Puerta 3 · US-25 · us-25-orden-validacion (2026-12-03)
Rama: us-25-orden-validacion. Veredicto APROBADO (docs/trabajo/revision-US-25-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Sin cambios sobre el veredicto; sin hallazgos.
2. R5 antes que R6 pendiente para US-26.

## Puerta 2 · US-26 · us-26-caducar-reservas (2026-12-03)
Rama: us-26-caducar-reservas. Aprobado por el usuario ("aprobado").
1. Capacidad nueva mantenimiento: POST /api/mantenimiento/ejecutar (GESTOR), prestamosExcedidos = 0 hasta US-30.
2. "El vehículo no ha cambiado de estado" (decisión 3) = no existe préstamo de ese vehículo iniciado después de la reserva.
3. R6 al final del orden (después de R5); R5 antes que R6 se prueba a nivel de dominio.

## Puerta 3 · US-26 · us-26-caducar-reservas (2026-12-03)
Rama: us-26-caducar-reservas. Veredicto APROBADO (docs/trabajo/revision-US-26-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Hallazgos menores M1 (tests sin CAk en el nombre) y M2 (caducarReservas con prepare en bucle) a lecciones; no bloquean.
2. US-30 ampliará prestamosExcedidos del mantenimiento.

1. Veredicto `docs/trabajo/revision-US-6-v1.md` (APROBADO, vuelta 1) aceptado expresamente por una persona.
2. Hallazgo menor M1 (el manejador de errores solo traduce `entity.parse.failed`; otros errores del analizador de cuerpo, p. ej. cuerpo demasiado grande, salen con la respuesta por defecto de Express) aceptado como no bloqueante por estar fuera del alcance de la spec; queda documentado en las evidencias como mejora futura.
3. Autorizado: archivar el change, actualizar CHANGELOG y trazabilidad y comprobar la spec vigente. Sin push, sin PR y sin fusión hasta nueva autorización.

## Puerta 2 · US-27 · us-27-devolver-en-estacion (2026-12-03)
Rama: us-27-devolver-en-estacion. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Capacidad nueva devoluciones: POST /api/prestamos/:id/devolver { estacionId }; el préstamo gana zonaDestinoId (nulo en estación).
2. PETICION_INVALIDA 422 si falta estacionId (decisión de diseño; US-7 lo ampliará con zonaId).
3. Sin validaciones de titular/estación/dock hasta US-28: US-27 y US-28 se fusionan juntas.

## Puerta 3 · US-27 · us-27-devolver-en-estacion (2026-12-03)
Rama: us-27-devolver-en-estacion. Veredicto APROBADO (docs/trabajo/revision-US-27-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Menores M1 (estacionId inexistente sin validar), M2 (sin titular/dock), M3 (sin PRESTAMO_NO_EN_CURSO) los cubre US-28; US-27 y US-28 se fusionan juntas.

## Puerta 2 · US-28 · us-28-rechazos-devolucion (2026-12-03)
Rama: us-28-rechazos-devolucion. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Orden al devolver: petición → NO_ES_TITULAR (422) → PRESTAMO_NO_EN_CURSO (409) → ESTACION_NO_OPERATIVA (409) → ESTACION_LLENA (409).
2. Validación y finalización en una sola transacción; estación inexistente = ESTACION_NO_OPERATIVA (cubre M1 a M3 de US-27).
3. US-27 y US-28 se fusionan juntas.

## Puerta 3 · US-28 · us-28-rechazos-devolucion (2026-12-03)
Rama: us-28-rechazos-devolucion. Veredicto APROBADO (docs/trabajo/revision-US-28-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Menor M1 (404 de préstamo antes que PETICION_INVALIDA, herencia de US-27) sin acción.
2. US-27 y US-28 se fusionan juntas; al fusionar, cerrar #25 y #26.

## Puerta 2 · US-29 · us-29-bateria-al-devolver (2026-12-03)
Rama: us-29-bateria-al-devolver. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Batería del patinete baja floor(minutos/3), mínimo 0, en la misma transacción que la devolución; la bici no cambia.
2. Función pura bateriaTrasViaje en domain/devoluciones.ts, reutilizable por US-7.

## Puerta 3 · US-29 · us-29-bateria-al-devolver (2026-12-03)
Rama: us-29-bateria-al-devolver. Veredicto APROBADO (docs/trabajo/revision-US-29-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Menor M1 (sin test de que un rechazo deje la batería intacta) anotado en lecciones; no bloquea.

## Puerta 2 · US-30 · us-30-excedidos (2026-12-03)
Rama: us-30-excedidos. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Excedido = minutos > 240 (redondeo hacia arriba) al devolver y en el mantenimiento; 240 exactos no es excedido.
2. Una sola regla pura esExcedido; el mantenimiento cuenta en prestamosExcedidos los marcados en esa ejecución (idempotente).

## Puerta 3 · US-30 · us-30-excedidos (2026-12-03)
Rama: us-30-excedidos. Veredicto APROBADO (docs/trabajo/revision-US-30-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Sin hallazgos; con US-30 se completan las historias de E2 (US-22 a US-30).

## Interfaz (2026-12-03)

1. Cada historia que muestre o pida datos al usuario incluye su pantalla en `apps/web`, siguiendo el "Wireframe orientativo" de su épica.
2. Cabecera común con selector de usuario demo (u1–u5) que envía `X-Usuario-Id`.
3. Los errores de la API se muestran con su `code` y un mensaje en castellano.
4. Todo aviso debe quedar visible donde actúa el usuario: al aparecer se lleva a la vista (scroll y foco), aunque la acción esté en una parte baja de la página (añadida el 2026-12-03 tras la verificación manual de `ui-e1-e2`).

## Puerta 2 · US-23 · e2-prestamo-en-curso (2026-12-03)
Rama: us-23-e2-prestamo-en-curso. Aprobado por el usuario ("Aprobado. Usa solo Refs #21").
1. Change `e2-prestamo-en-curso` (`openspec/changes/e2-prestamo-en-curso/`): añade el requisito «Consultar el préstamo en curso» a la capacidad `prestamos` (solo ADDED), criterios `[US-23] CA7` a `CA12`. Habilita la interfaz `ui-e1-e2`; sin historia nueva.
2. Formato: `GET /api/prestamos/en-curso` responde 200 `{ "prestamo": <Préstamo> }` con el préstamo `EN_CURSO` del usuario de `X-Usuario-Id`, y 200 `{ "prestamo": null }` si no tiene ninguno (también OPERARIO y GESTOR); sin usuario identificado, 422 `ROL_NO_AUTORIZADO`. Descartados: 404 `PRESTAMO_NO_ENCONTRADO` y 200 `null` sin envoltorio.
3. R2 de E2 (el titular desbloquea su reserva) ya está aplicado y probado (`[US-26] CA2`, `[US-23] CA5`): queda fuera de este change.
4. La PR usa solo `Refs #21` (no se toca US-26, #24). `ui-e1-e2` empieza cuando este change esté fusionado en `main`.

## Puerta 3 · US-23 · e2-prestamo-en-curso (2026-12-03)
Rama: us-23-e2-prestamo-en-curso. Veredicto APROBADO (docs/trabajo/revision-US-23-v3.md) aceptado por el usuario ("aprobado").
1. Menor M1 (declarar `GET /api/prestamos/:id`, si se añade, después de `/en-curso`) sin acción.
2. La PR usa solo `Refs #21` por indicación del usuario (el issue ya está cerrado); `tipo_pr: historia`.

## Puerta 2 · US-1 · ui-e1-e2 (2026-12-03)
Rama: us-1-ui-e1-e2. Aprobado por el usuario ("Aprobado, con un añadido").
1. Change `ui-e1-e2` (`openspec/changes/ui-e1-e2/`): capacidad nueva `interfaz-web` (solo ADDED, solo `apps/web`; sin historia nueva ni cambios en la API). Cubre las pantallas de E1 (US-1 a US-5) y E2 (US-22 a US-30) con tests de componente `[US-n] UI …` (Vitest + Testing Library). La PR usa `Refs #1 #2 #3 #4 #5 #20 #21 #22 #23 #24 #25 #26 #27 #28`.
2. Añadido en la aprobación: requisitos de accesibilidad (etiquetas y nombre accesible en todos los controles, contraste AA de 4,5:1, foco visible) y de diseño adaptable a móvil (`meta viewport`, columna por defecto, botones de 44 px, sin desbordamiento desde 320 px). El escenario de desbordamiento en 360 px se verifica a mano (jsdom no calcula el diseño); el resto tiene test.
3. Decisión 1 (aceptada): el filtro «Batería ≥» es `type="text" inputMode="numeric"` y no se valida en el cliente, para mostrar el `FILTRO_INVALIDO` real de la API (US-5).
4. Decisión 2 (aceptada): rama `us-1-ui-e1-e2`, con US-1 como historia principal porque los agentes exigen `US-<n>`.
5. Decisión 3 (aceptada): la cabecera y el selector de usuario se anotan como `[US-1]` (wireframe de E1).
6. Limitación aceptada: no hay `GET /api/usuarios`; el selector usa una constante con los cinco usuarios semilla de E0. No se inventa el endpoint.
7. Limitación aceptada: no hay `GET` de la reserva vigente; tras recargar, la interfaz no recuerda «Reservado hasta HH:MM» (el vehículo sí aparece `RESERVADO` y su titular puede desbloquearlo). No se inventa el endpoint.

## Puerta 2 · US-1 · ui-e1-e2 · enmienda tras la revisión v2 (2026-12-03)
Rama: us-1-ui-e1-e2. Pedida expresamente por el usuario tras la verificación manual en navegador ("No apruebo todavía: una corrección").
1. Verificación manual 8.2 hecha por el usuario: OK selector de usuario, lista de 8 estaciones, buscador, ficha, `FILTRO_INVALIDO` con 150, marca «batería baja» con Reservar deshabilitado (P-018, P-019, P-020) y vista a 360 px sin desbordamiento.
2. Fallo: el aviso de error se pinta arriba de la página y, al pulsar Desbloquear en un vehículo de abajo, queda fuera de pantalla. Corrección (cambio de spec + código + test): al aparecer un aviso de error la interfaz hace scroll hasta él y le da el foco.
3. Corrección menor aprobada si es barata: singular correcto en los recuentos («1 patinete», «1 bici»).
4. Pendiente documentado (no se cierra en este change): reservar, desbloquear y devolver con la API real no se pudieron probar por estar fuera del horario 07:00–22:00 (la API responde `FUERA_DE_SERVICIO`, correcto según E2). El usuario lo prueba hoy, 3-dic-2026, después de las 07:00 y antes del code freeze de las 17:30 (corregida la fecha, que figuraba como 4-dic). Debe constar en la Puerta 3 y en la PR.
5. Es la vuelta 2 de corrección implementador↔revisor de este change; no habrá una tercera.

## Puerta 3 · US-1 · ui-e1-e2 (2026-12-03)
Rama: us-1-ui-e1-e2. Veredicto APROBADO (docs/trabajo/revision-US-1-v3.md, vuelta 2; la vuelta 1 es docs/trabajo/revision-US-1-v2.md, también APROBADO) aceptado por el usuario ("Aprobado"), tras comprobar el arreglo en el navegador: el aviso queda a la vista con foco y CPI muestra «1 patinete».
1. Hallazgo menor MENOR-1 (el scroll del aviso usa `behavior: smooth` sin respetar `prefers-reduced-motion`) aceptado por el usuario como no bloqueante; mejora futura.
2. **Pendiente documentado (debe constar en la PR):** la tarea 8.2 sigue sin marcar. Reservar, desbloquear y devolver con la API real no se han probado (la verificación manual fue fuera del horario 07:00–22:00 y la API responde `FUERA_DE_SERVICIO`, correcto según E2). El usuario lo prueba **hoy, 3-dic-2026, después de las 07:00 y antes del code freeze de las 17:30**. Hasta entonces esos flujos solo están cubiertos por tests con `fetch` simulado. Sí se verificó a mano: selector de usuario, lista de 8 estaciones, buscador, ficha, `FILTRO_INVALIDO` con 150, marca «batería baja» con Reservar deshabilitado (P-018, P-019, P-020) y vista a 360 px sin desbordamiento.
3. La PR usa `Refs #1 #2 #3 #4 #5 #20 #21 #22 #23 #24 #25 #26 #27 #28` (issues ya cerrados; sin historia nueva); `tipo_pr: historia`.
4. Esta fue la última vuelta de corrección implementador↔revisor de este change.

## Arreglo fuera de /ciclo · npm run dev (2026-12-03)
Rama: fix-npm-run-dev (PR #41). No es una historia y no pasa por las puertas: lo pidió expresamente el usuario.
1. E0 exige que `npm install && npm run dev` arranque todo, pero el script `dev` de la raíz usaba `--workspaces`, que ejecuta en serie: la API no termina y la web no arrancaba. Ahora `npm run dev` ejecuta `scripts/dev.mjs`, que levanta la API (3001) y la web (5173) a la vez; Ctrl+C o la salida de una de las dos paran ambas con sus procesos hijos; funciona en Windows.
2. Script de Node sin dependencias nuevas. Descartados: `concurrently` (dependencia nueva sin autorización) y `&` o scripts de shell (no valen en Windows). Se añaden `dev:api` y `dev:web`.
3. Verificado: respondían `http://localhost:3001/api/estaciones` y `http://localhost:5173`, y al morir una de las dos el script paraba la otra y liberaba los puertos. Pendiente de una persona: pulsar Ctrl+C en un terminal interactivo (no se pudo simular) y probar en macOS/Linux.

## Numeración de historias

1. E3 empieza en US-31.
2. US-12 a US-21 están reservadas para el análisis de CR2 de Ivan.
3. US-22 a US-30 son E2.

## Puerta 1 · E3 (2026-12-03)

Aprobada expresamente por el usuario el 3-dic-2026: «Aprobado con estas respuestas y un cambio». Historias de `docs/trabajo/historias-E3.md` (US-31 a US-39). Las decisiones 1–11 resuelven las 11 dudas abiertas del análisis.

1. «Mi cuenta»: `GET /api/usuarios/:id/cuenta`, solo el titular (si no, `NO_ES_TITULAR`). Devuelve bono vigente o `null`, préstamo en curso o `null`, `pagadoHoyCent`, `topeDiarioCent` 600, `recargosHoyCent`, `bloqueadoHasta` o `null`, excesos de los últimos 30 días e historial. El detalle lo fija la spec en la Puerta 2.
2. «Total pagado hoy» = suma de `importeCent` (tarifas) de los préstamos devueltos hoy, que es lo que cuenta para el tope. La pantalla muestra «Hoy has pagado X € de 6,00 € (tope diario)» y, si hay recargos hoy, aparte «+ Y € de recargos». El precio del bono no cuenta (es informativo, no hay pagos).
3. `POST /usuarios/:id/bonos` acepta `tipo` `BONO_BASICO` / `BONO_PLUS` (ejemplos) y también `BASICO` / `PLUS`; se guarda y se devuelve como `BASICO` / `PLUS` (diccionario).
4. Aviso del wireframe: préstamos excedidos en los últimos 30 días hasta ahora. Con 1 exceso y sin bloqueo se muestra el aviso; con bloqueo activo, «Bloqueada hasta <fecha y hora>»; con 0 no se muestra nada.
5. Bono caducado: «Bono: ninguno» con el botón «Contratar bono».
6. Historial: solo préstamos finalizados, el más reciente primero, máximo 20. El préstamo en curso va aparte.
7. a 11. Propuestas del analista aprobadas tal cual: `FECHA_NO_PERMITIDA` 422, `BONO_YA_ACTIVO` 409, `PETICION_INVALIDA` para el cuerpo inválido, horas de test (10:00) como parámetros y el descuento del bono Plus no rebaja el recargo. Orden al contratar: `NO_ES_TITULAR` → `PETICION_INVALIDA` → `FECHA_NO_PERMITIDA` → `BONO_YA_ACTIVO`.
8. Cambio en US-37: R7 dice «si ya hay otro vigente o solapado»; u2 tiene hoy un bono vigente, así que CA5 (contratar desde el 15-dic) da `BONO_YA_ACTIVO`. Se añade CA7: u3 (bono caducado el 30-nov) contrata `BONO_BASICO` desde el 1-dic → 201, hasta 2026-12-30.
9. Se quitan los `PENDIENTE:` resueltos.
10. Agrupación para programar, 2 changes: (A) tarifas, US-31 a US-35; (B) bonos y «Mi cuenta», US-36 a US-39 con su pantalla (el botón «Contratar bono» vive en «Mi cuenta»).

## Puerta 2 · US-31 · us-31-tarifas (2026-12-03)
Rama: us-31-tarifas. Aprobado por el usuario («Aprobado. Acepto las 5 decisiones del design»).
1. Change `us-31-tarifas` (`openspec/changes/us-31-tarifas/`): change A de E3 (US-31 a US-35, issues #42 a #46). Capacidad nueva `tarifas`; requisitos ADDED en `devoluciones` e `interfaz-web`. Historia principal US-31.
2. Decisiones del design aceptadas: funciones puras de tarifa; orden tarifa → bono → tope → recargo; bono vigente en el día de inicio (`Europe/Madrid`); tope con la suma de `importe_cent` de los préstamos devueltos el mismo día; tabla `bono` y columnas de `prestamo` creadas aquí con semilla del `PLUS` de u2 y el `BASICO` de u3.
3. **Nota para US-7 (CR1, Alfredo):** la devolución libre no está hecha y se montará sobre este change. `recargoCent` se deja como **suma de recargos** y la función de cálculo debe ser reutilizable para la devolución en zona, de modo que US-7 solo tenga que sumar 100.
4. **Nota para el change B (US-36):** E0 dice que u3 tiene dos préstamos excedidos (2-nov y 20-nov) y la semilla no los tiene. Se siembran en el change B, a las 10:00 como en las historias, con sus importes.
5. La tarea 4.2 (prueba manual de una devolución con importe en `npm run dev`) la hace el usuario por la mañana, después de las 07:00: el implementador no la marca y queda para la Puerta 3 y la PR.

## Puerta 3 · US-31 · us-31-tarifas (2026-12-03)
Rama: us-31-tarifas. Veredicto APROBADO (docs/trabajo/revision-US-31-v1.md, vuelta 1) aceptado por el usuario («Aprobado»).
1. M1 aceptado: `otrosRecargosCent` se queda como punto de extensión para US-7 (CR1, Alfredo). M3 aceptado: el tope filtra en JS, sin impacto con el volumen del hackathon. M2 no era hallazgo.
2. **Pendiente documentado (debe constar en la PR):** la tarea 4.2 (prueba manual de una devolución con importe en `npm run dev`) sigue sin marcar. La hace el usuario **hoy, 3-dic-2026, después de las 07:00**, junto con la 8.2 de `ui-e1-e2`.
3. La PR usa `Closes #42 #43 #44 #45 #46` solo si el entregador no ve cambios de requisitos pendientes sobre esas historias; si no, `Refs`. `tipo_pr: historia`. No se fusiona: la fusiona el equipo.

## Puerta 2 · US-36 · us-36-bonos-y-cuenta (2026-12-03)
Rama: us-36-bonos-y-cuenta. Aprobado por el usuario («Aprobado, con dos ajustes»).
1. Change `us-36-bonos-y-cuenta` (`openspec/changes/us-36-bonos-y-cuenta/`): change B de E3 (US-36 a US-39, issues #47 a #50). Capacidades nuevas `bonos` y `cuenta`; requisitos ADDED en `prestamos` e `interfaz-web`. Historia principal US-36.
2. Decisiones del design aceptadas: R7 «vigente o solapado» (vigente hoy o rango solapado); orden al contratar `NO_ES_TITULAR` → `PETICION_INVALIDA` → `FECHA_NO_PERMITIDA` (422) → `BONO_YA_ACTIVO` (409), con alta en transacción; forma de `GET /api/usuarios/:id/cuenta` (`bono`, `prestamoEnCurso`, `pagadoHoyCent`, `topeDiarioCent`, `recargosHoyCent`, `bloqueadoHasta`, `excesos30Dias`, `historial` de 20); ids `PR-S001`/`PR-S002` en la semilla.
3. Ajuste 1: los excesos sembrados de u3 mantienen `fin` a las 10:00 del 2-nov y del 20-nov, pero cada préstamo empieza a las 21:00 de la noche anterior (780 min), porque un inicio a las 05:40 contradice E2 R1 (solo se desbloquea de 07:00 a 22:00). Con el `BASICO` de u3 el importe sigue siendo 600 (tope) más 500 de recargo.
4. Ajuste 2: en el formulario «Contratar bono», «Fecha de inicio» viene rellenada con la fecha de hoy.
5. La tarea 4.3 (prueba manual) la hace el usuario por la mañana: el implementador no la marca y queda para la Puerta 3 y la PR.

## Puerta 2 · US-36 · us-36-bonos-y-cuenta · enmienda tras la revisión v1 (2026-12-03)
Rama: us-36-bonos-y-cuenta. Pedida expresamente por el usuario tras la verificación manual en navegador («No apruebo todavía: una corrección pequeña»).
1. Verificación manual 4.3 hecha por el usuario: OK «Mi cuenta» con u1, u2 y u3, contratar bono (`FECHA_NO_PERMITIDA` y `BONO_YA_ACTIVO`) y vista a 360 px. La tarea 4.3 se da por hecha salvo los tres puntos siguientes.
2. Hallazgos menores H1 a H4 de `docs/trabajo/revision-US-36-v1.md` aceptados por el usuario como menores.
3. Corrección 1: todas las fechas de la pantalla (bono, bloqueo, historial) en formato español dd/mm/aaaa, no AAAA-MM-DD (el campo «Fecha de inicio» del formulario sigue en `AAAA-MM-DD`, el formato de la API).
4. Corrección 2: el aviso de un exceso dice «Llevas 1 exceso de uso en los últimos 30 días. Al segundo: 7 días bloqueada.» (US-38 CA4 y el wireframe).
5. Corrección 3: con el historial vacío se muestra «Aún no has hecho ningún viaje».
6. Cambio de spec (`interfaz-web` del change), design y tasks (4.4 a 4.6) + código + tests. Es la vuelta 2 de corrección implementador↔revisor de este change; no habrá una tercera.

## Puerta 3 · US-36 · us-36-bonos-y-cuenta (2026-12-03)
Rama: us-36-bonos-y-cuenta. Veredicto APROBADO (docs/trabajo/revision-US-36-v2.md, vuelta 2; la vuelta 1 es docs/trabajo/revision-US-36-v1.md, también APROBADO) aceptado por el usuario («Aprobado»).
1. Hallazgos menores aceptados por el usuario: M1 (línea larga del historial en `MiCuenta.tsx`) y H1 a H4 de la v1 (excesos duplicados en `restricciones.api.test.ts`, «Fecha de fin» como `type="text"`, botón «Volver a estaciones» fuera de la spec, mensaje de `NO_ES_TITULAR` que habla de préstamos). Mejoras futuras, sin bloquear.
2. Tarea 4.3 (prueba manual) hecha por el usuario el 3-dic-2026 con u1, u2 y u3, contratar bono (`FECHA_NO_PERMITIDA` y `BONO_YA_ACTIVO`) y 360 px; los tres fallos que encontró (fechas dd/mm/aaaa, aviso «Al segundo: 7 días bloqueada», historial vacío) están corregidos y revisados en la v2. La casilla 4.3 sigue sin marcar en `tasks.md`; debe constar en la PR que la hizo una persona.
3. La PR usa `Closes #47 #48 #49 #50` solo si el entregador no ve cambios de requisitos pendientes sobre esas historias (comprobar `docs/epicas/CR2.md` y `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: historia`. No se fusiona: la fusiona el equipo.
4. Con este change se completan las historias de E3 (US-31 a US-39).

## Puerta 3 · US-36 · us-36-bonos-y-cuenta · aclaración (2026-12-03)
1. El entregador se paró (`BLOQUEADO`, 13 de 14 tareas) por la casilla 4.3 sin marcar. El usuario eligió expresamente marcarla: la prueba manual la hizo una persona el 3-dic-2026 y sus tres hallazgos ya estaban corregidos y revisados (v2). Se marca la 4.3 en `tasks.md` y se archiva sin excepción. Esto sustituye al punto 2 de la Puerta 3 de US-36 en lo relativo a la casilla.

## Puerta 1 · E4 (2026-12-03)

Aprobada expresamente por el usuario el 3-dic-2026: «Aprobado con la agrupación en 3 changes … y tus propuestas, salvo una». Historias de `docs/trabajo/historias-E4.md` (US-40 a US-52). La numeración 1–16 es la de las dudas abiertas del análisis; se aprueban las propuestas del analista salvo la 8, que se sustituye.

1. Cambiar el estado de una incidencia: `PATCH /api/incidencias/:id` con `{ estado }`.
2. HTTP: 409 para `INCIDENCIA_DUPLICADA`, `LIMITE_INCIDENCIAS` y `TRANSICION_INVALIDA`; 422 para `DESCRIPCION_INVALIDA`, `TIPO_NO_APLICABLE` y `ROL_NO_AUTORIZADO`.
3. Códigos de diseño que amplían el contrato: `PETICION_INVALIDA` (tipo o cuerpo inválido) y `VEHICULO_NO_ENCONTRADO` (404). Orden al reportar: usuario → vehículo existe → petición y descripción → `TIPO_NO_APLICABLE` → `INCIDENCIA_DUPLICADA` → `LIMITE_INCIDENCIAS`.
4. Descripción de solo espacios: se recorta antes de contar, así que es inválida.
5. Reserva anulada por una avería grave: nuevo estado `CANCELADA` en `Reserva` (la spec de `reservas` lo añade).
6. Límite de 5 al día: cuentan todas las incidencias creadas ese día natural, también las resueltas, y no las rechazadas; si coinciden duplicada y límite, primero `INCIDENCIA_DUPLICADA`.
7. Antigüedad en la cola: la más antigua primero y, en empate, por id.
8. **R7 (sustituye la propuesta del analista):** el viaje con avería grave solo cambia el cobro (`importeCent` 0 y `recargoCent` 0); el campo `excedido` sigue la regla de E2 sin excepciones. R7 aplica a una incidencia sobre el vehículo del préstamo en curso.
9. `estado` inválido en `GET /incidencias`: 422 `FILTRO_INVALIDO`.
10. `GET /incidencias` sin `estado`: devuelve todas, con el mismo orden.
11. Mismo estado al cambiar: `TRANSICION_INVALIDA`.
12. Incidencia inexistente: `INCIDENCIA_NO_ENCONTRADA` (404), código de diseño que amplía el contrato.
13. Reportar: cualquier usuario identificado, incluidos OPERARIO y GESTOR, sobre cualquier vehículo existente. Los dos casos sin escenario (avería grave sobre un vehículo `FUERA_DE_ESTACION` y resolver la última grave con el vehículo aún `EN_USO`) los resuelve la spec en la Puerta 2 con la opción más simple.
14. Top 3 del panel: empate por más salidas y, después, id de estación ascendente; ventana móvil de 7 días estrictamente posterior a ahora − 7 días (como la decisión 5 de CR1); un préstamo en curso cuenta como salida.
15. Disponibilidad con denominador 0: 0,0 %; la API devuelve el número y la pantalla lo formatea con coma.
16. Pantallas por rol: «Panel de flota» solo para GESTOR y «Cola del operario» solo para OPERARIO, en rutas distintas.
17. Agrupación para programar, 3 changes: (A) reportar, US-40 a US-45; (B) cola del operario, US-46 a US-48; (C) panel de flota, US-49 a US-52. Por indicación del usuario, tras la planificación no se empieza ningún change.

## Pruebas manuales pendientes cerradas (2026-12-03)
Pedido expresamente por el usuario; no pasa por las puertas.
1. Tarea 8.2 de `ui-e1-e2` (PR #40): reservar, desbloquear, recargar y devolver con u1 usando la API real, hecha por una persona hoy: OK. Cierra el pendiente de la Puerta 2 (enmienda) y de la Puerta 3 de US-1 · `ui-e1-e2`.
2. Tarea 4.2 de `us-31-tarifas` (PR #51): devolución con importe en la API real: bici 0 €, patinete con importe y bono Plus de u2 al 50 %, hecha por una persona hoy: OK. Cierra el pendiente de la Puerta 3 de US-31.
3. `npm run dev` arranca API y web, y Ctrl+C las para (confirmado en un terminal interactivo): cierra el pendiente del arreglo de la PR #41.
4. Se quita el `PENDIENTE` de ambas en `docs/evidencias/trazabilidad.md`; comentario con el resultado en las PR #40 y #51.

## Puerta 2 · US-40 · us-40-reportar-incidencias (2026-12-03)
Rama: us-40-reportar-incidencias. Aprobado por el usuario («Aprobado. Acepto las suposiciones y los escenarios añadidos»).
1. Change `us-40-reportar-incidencias` (`openspec/changes/us-40-reportar-incidencias/`): change A de E4 (US-40 a US-45, issues #53 a #58), historia principal US-40. Capacidad nueva `incidencias`; requisitos ADDED en `reservas` (estado `CANCELADA`), `devoluciones`, `tarifas` e `interfaz-web`.
2. Casos sin escenario (decisión 13 de la Puerta 1 de E4): avería grave sobre un vehículo `FUERA_DE_ESTACION` → `AVERIADO` conservando la zona y sin estación (el change B decide cómo sale de ahí); resolver la última grave con el vehículo `EN_USO` → sin lógica nueva: al devolver queda `DISPONIBLE` porque ya no hay grave sin resolver.
3. Al devolver, el vehículo queda `AVERIADO` si tiene alguna incidencia `GRAVE` sin resolver (regla única, coherente con R11); viaje sin cobro si el titular reportó una `GRAVE` sobre ese vehículo desde `inicio`; `excedido` no cambia (decisión 8 de la Puerta 1).
4. Escenarios añadidos, aceptados: `[US-40] CA10` (descripción antes que tipo no aplicable), `[US-40] CA11` (semilla), `[US-42] CA9` (fuera de estación) y `[US-43] CA9` (resolver estando en uso). Las historias no cambian.
5. Suposiciones aceptadas: con viaje sin cobro `bonoAplicado` conserva el bono vigente; `INC-0001` sembrada a las 09:00 UTC del 29-nov-2026; «Desbloquear» solo se deshabilita con `AVERIADO`; `crearEsquema` reconstruye `reserva` si falta `CANCELADA`.
6. La tarea 4.4 (prueba manual) la hace el usuario en la Puerta 3: el implementador no la marca y debe constar en la PR.

## Puerta 2 · US-40 · us-40-reportar-incidencias · enmienda tras la revisión v1 (2026-12-03)
Rama: us-40-reportar-incidencias. Pedida expresamente por el usuario tras la prueba manual 4.4 («No apruebo todavía: una corrección»).
1. Veredicto `docs/trabajo/revision-US-40-v1.md` (APROBADO, vuelta 1); el usuario acepta los hallazgos menores M1 (límite diario filtrado en JS) y M2 (`siguienteIdIncidencia` lee todos los ids) como no bloqueantes.
2. Prueba manual 4.4 hecha por el usuario: OK los casos 1 a 5 (PINCHAZO en B-003 la deja `AVERIADO`; LUCES en B-004 sigue `DISPONIBLE`; duplicada, descripción corta y batería en bici dan su error a la vista).
3. Fallo del caso 6: con un préstamo en curso no hay forma natural de reportar una avería, porque el vehículo ya no sale en la ficha (`EN_USO` sin estación) y el panel «Tu préstamo» no tiene botón. Corrección (spec `interfaz-web` + design + tasks + código + test): añadir «Reportar incidencia» en el panel «Tu préstamo», con el mismo formulario y sobre el vehículo del préstamo.
4. Corrección menor: el texto de la ficha de estación pega «patinetes» y «disponibles» («patinetesdisponibles»); añadir el espacio que falta, con test.
5. La casilla 4.4 sigue sin marcar: la persona repetirá el caso 6 (y el de la ficha) en la Puerta 3. Es la vuelta 2 de corrección implementador↔revisor de este change; no habrá una tercera.

## Puerta 3 · US-40 · us-40-reportar-incidencias (2026-12-03)
Rama: us-40-reportar-incidencias. Veredicto APROBADO (docs/trabajo/revision-US-40-v2.md, vuelta 2; la vuelta 1 es docs/trabajo/revision-US-40-v1.md, también APROBADO) aceptado por el usuario («aprueba»).
1. Hallazgos menores aceptados como no bloqueantes: M1 y M2 de la v1 (límite diario filtrado en JS; `siguienteIdIncidencia` lee todos los ids) y, de la v2, línea en blanco sobrante en la spec delta de `interfaz-web` y dos paréntesis seguidos en `proposal.md`.
2. Pruebas manuales: la 4.4 la hizo el usuario con `npm run dev` (casos 1 a 5 OK; el caso 6 falló y se corrigió en la enmienda). El usuario no ha comunicado el resultado de repetir el caso 6 (tarea 4.7) tras la corrección; las casillas 4.4 y 4.7 siguen sin marcar y debe constar en la PR que esa repetición queda pendiente de una persona.
3. La PR usa `Closes #53 #54 #55 #56 #57 #58` solo si el entregador no ve cambios de requisitos pendientes sobre esas historias (comprobar `docs/epicas/CR2.md` y `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: historia`. No se fusiona: la fusiona el equipo.
4. Con este change se completa el change A de E4 (US-40 a US-45). Siguiente, por indicación del usuario: change C (panel, US-49 a US-52) antes que el B, porque CR2 necesita el panel.

## Puerta 3 · US-40 · us-40-reportar-incidencias · aclaración (2026-12-03)
1. El entregador se paró (`BLOQUEADO`, 13 de 15 tareas) por las casillas 4.4 y 4.7 sin marcar. El usuario eligió hacer la prueba: la repitió con `npm run dev` y comunicó «hecha la prueba, todo OK». Se marcan 4.4 y 4.7 en `tasks.md` como hechas por una persona el 3-dic-2026 y se archiva sin excepción. Esto sustituye al punto 2 de la Puerta 3 de US-40 en lo relativo a las casillas.

## Puerta 2 · US-7 · us-7-devolver-en-zona-libre (2026-12-03)
Rama: us-7-devolver-en-zona-libre. Aprobado por el usuario ("aprobado, sigue con el implementador"), con las dos recomendaciones aceptadas ("la mas recomendable").
1. US-7 y US-8 se fusionan juntas (hasta US-8 no se valida zona inexistente ni prohibida).
2. El cuerpo debe llevar exactamente uno de estacionId o zonaId; ambos o ninguno es PETICION_INVALIDA ya en US-7 (los escenarios formales llegan con US-8 CA8 y CA9).
3. Devolución libre: recargo +100 cent separado, sin bono ni tope; patinete FUERA_DE_ESTACION con zona_id; DEVOLUCION_LIBRE_NO_PERMITIDA 422 para bicis.

## Puerta 3 · US-7 · us-7-devolver-en-zona-libre (2026-12-03)
Rama: us-7-devolver-en-zona-libre. Veredicto APROBADO (docs/trabajo/revision-US-7-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Menores M1 (destino y tipoVehiculo opcionales en validarDevolucion: hacerlos obligatorios) y M2 (consulta de zona en tabla estacion) se atienden en US-8.
2. US-7 y US-8 se fusionan juntas.

## Puerta 2 · US-49 · us-49-panel-de-flota (2026-12-03)
Rama: us-49-panel-de-flota. Aprobado por el usuario («Aprobado. Acepto la forma de la respuesta, los textos y los escenarios añadidos»).
1. Change `us-49-panel-de-flota` (`openspec/changes/us-49-panel-de-flota/`): change C de E4 (US-49 a US-52, issues #62 a #65), historia principal US-49, hecho antes que el B porque CR2 (W11) necesita el panel. Capacidad nueva `panel`; requisitos ADDED en `interfaz-web`. Sin cambios de esquema ni de semilla.
2. Forma de `GET /api/panel` (solo `GESTOR`; si no, `ROL_NO_AUTORIZADO` 422): `{ disponibilidadPct, vehiculosDisponibles, vehiculosOperativos, viajesHoy, ingresosHoyCent, incidenciasAbiertas: { total, graves, leves }, topEstaciones: [{ estacionId, nombre, salidas }] }`; importes en céntimos. Ruta con el prefijo `/api`. CR2 W11 añadirá campos sin renombrar los existentes.
3. Redondeo de la disponibilidad con aritmética entera (la mitad sube); denominador 0 → 0. Top 3: ventana estrictamente posterior a ahora − 7 días, empate por id ascendente, un préstamo en curso cuenta.
4. Interfaz: «Panel de flota» es una vista alternativa (sin router ni dependencias nuevas), con botón en la cabecera solo para GESTOR; «ruta distinta» de la decisión 16 se interpreta como vista propia. Textos aceptados: «grave»/«graves» según el número, «Top salidas (7 d): sin salidas», «Cargando el panel…»; sin botón «Actualizar» ni refresco automático.
5. Escenarios añadidos, aceptados: `[US-49] CA9` (sin cabecera) y los `UI` de visibilidad del botón, título, error, plural, denominador cero y top vacío; `[US-50] CA4b` y `CA5b` separan la parte de ingresos de CA4 y CA5. Las historias no cambian.
6. Los estados `EN_REPARACION` y `RESUELTA` de las incidencias se preparan en el «Dado» (el `PATCH` es del change B).
7. La tarea 3.3 (prueba manual con u5) la hace el usuario en la Puerta 3: el implementador no la marca y debe constar en la PR.

## Puerta 2 · US-8 · us-8-rechazos-devolucion-libre (2026-12-03)
Rama: us-8-rechazos-devolucion-libre. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. ZONA_NO_ENCONTRADA 404 y ZONA_PROHIBIDA 422; orden: petición → NO_ES_TITULAR → PRESTAMO_NO_EN_CURSO → DEVOLUCION_LIBRE_NO_PERMITIDA → ZONA_NO_ENCONTRADA → ZONA_PROHIBIDA (US-11 añade DEVOLUCION_LIBRE_BLOQUEADA).
2. Se atienden los menores M1 y M2 de US-7 (destino y tipoVehiculo obligatorios; sin consultar estacion con zona); los tests existentes solo ganan campos, sin relajar aserciones.
3. CA8 y CA9 los cubren los escenarios de petición de US-7; US-8 añade sus tests con su id.

## Puerta 3 · US-8 · us-8-rechazos-devolucion-libre (2026-12-03)
Rama: us-8-rechazos-devolucion-libre. Veredicto APROBADO (docs/trabajo/revision-US-8-v1.md) aceptado por el usuario ("aprobado, sigue con el entregador").
1. Menor m1 (tipoVehiculo asumido BICI si el vehículo no existe; inalcanzable por la FK y falla cerrado) sin acción.
2. M1 y M2 de US-7 atendidos; US-7 y US-8 se fusionan juntas; US-11 añade DEVOLUCION_LIBRE_BLOQUEADA.

## Puerta 3 · US-49 · us-49-panel-de-flota (2026-12-03)
Rama: us-49-panel-de-flota. Veredicto APROBADO (docs/trabajo/revision-US-49-v1.md, vuelta 1) aceptado por el usuario («Aprobado»).
1. Hallazgo menor H1 (con un error de red el aviso sale con el mensaje vacío, igual que las demás vistas) aceptado como no bloqueante; mejora futura.
2. Tarea 3.3 (prueba manual con u5) hecha por el usuario el 3-dic-2026 con `npm run dev`: panel con la semilla correcto; tras un viaje de u1 suben viajes, ingresos y top; tras una incidencia LEVE de u1 suben las incidencias; u1 y u4 no ven el botón; a 360 px sin desbordamiento. Se marca la 3.3 en `tasks.md` como hecha por una persona y debe constar en la PR.
3. La PR usa `Closes #62` y `Closes #63` a `#65` (un `closes` por issue) solo si el entregador no ve cambios de requisitos pendientes (CR2 W11 añade KPI al panel pero en un change futuro; comprobar `docs/epicas/CR2.md` y `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: historia`. No se fusiona: la fusiona el equipo.
4. Con este change se completa el change C de E4 (US-49 a US-52). Queda el change B (cola del operario, US-46 a US-48).

## Puerta 2 · US-9 · us-9-recoger-fuera-de-estacion (2026-12-03)
Rama: us-9-recoger-fuera-de-estacion. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Capacidad nueva recogida: POST /api/vehiculos/:id/recoger { estacionId }, solo OPERARIO; el vehículo FUERA_DE_ESTACION queda DISPONIBLE en la estación, sin zona y con la batería intacta.
2. Orden: ROL_NO_AUTORIZADO (422) → PETICION_INVALIDA (422) → VEHICULO_NO_ENCONTRADO (404) → VEHICULO_NO_DISPONIBLE → ESTACION_NO_OPERATIVA → ESTACION_LLENA (409).
3. Validación y escritura en una sola transacción; un rechazo no cambia el vehículo.

## Puerta 3 · US-9 · us-9-recoger-fuera-de-estacion (2026-12-03)
Rama: us-9-recoger-fuera-de-estacion. Aprobado por el usuario ("aprobado, sigue con el entregador") sobre docs/trabajo/revision-US-9-v1.md (APROBADO, vuelta 1).
1. Menor M1 (zod estricto rechaza claves extra con 422) aceptado sin cambios.

## Puerta 2 · US-46 · us-46-cola-del-operario (2026-12-03)
Rama: us-46-cola-del-operario. Aprobado por el usuario («Aprobado. Acepto la forma de las respuestas, los efectos de resolver y los textos»).
1. Change `us-46-cola-del-operario` (`openspec/changes/us-46-cola-del-operario/`): change B de E4 (US-46 a US-48, issues #59, #60 y #61), historia principal US-46. Requisitos ADDED en `incidencias` e `interfaz-web`; sin cambios de esquema ni de semilla.
2. Forma de las respuestas: `GET /api/incidencias` → 200 con un array de `Incidencia` sin envoltorio; `PATCH /api/incidencias/:id` con `{ estado }` → 200 con la incidencia actualizada. Solo `OPERARIO` (`ROL_NO_AUTORIZADO` 422). Orden del PATCH: rol → incidencia existente (404) → cuerpo (`PETICION_INVALIDA`) → transición (`TRANSICION_INVALIDA` 409). Orden del GET: rol → filtro (`FILTRO_INVALIDO` 422).
3. Efectos de resolver (R11): vehículo `AVERIADO` sin graves pendientes y con estación → `DISPONIBLE` en ella; **sin estación (venía de `FUERA_DE_ESTACION`) y con zona → vuelve a `FUERA_DE_ESTACION` en esa zona** (cierra el caso heredado del change A); un vehículo no `AVERIADO` no cambia; **resolver la última grave con el vehículo `EN_USO` no lo cambia** y al devolverlo sale `DISPONIBLE` (regla ya existente); una incidencia `BATERIA` resuelta deja el patinete al 100 % en cualquier estado del vehículo.
4. Interfaz: «Cola del operario» es una vista propia sin router, con botón solo para OPERARIO; `App` pasa a un único estado de vista (estaciones, cuenta, panel o cola) sin cambiar el comportamiento del panel ni de «Mi cuenta». La cola pide todas las incidencias y oculta las `RESUELTAS` en el cliente. Textos aceptados: «No hay incidencias abiertas»; gravedad escrita `GRAVE`/`LEVE` además del punto de color.
5. Escenarios añadidos, aceptados: `[US-46] CA10` y `CA11`, `[US-47] CA9`, `[US-48] CA8` y `CA9` y los `UI`. Las historias no cambian.
6. La tarea 3.4 (prueba manual con u4) la hace el usuario en la Puerta 3: el implementador no la marca y debe constar en la PR.

## Puerta 2 · US-10 · us-10-impedir-reservar-fuera-de-estacion (2026-12-03)
Rama: us-10-impedir-reservar-fuera-de-estacion. Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Sin código de producción: R2 ya rechaza FUERA_DE_ESTACION con VEHICULO_NO_DISPONIBLE (409) al reservar y al desbloquear.
2. MODIFIED reservas y prestamos conservando todos los escenarios y añadiendo US-10 CA1 (reservar) y US-10 CA2 (desbloquear).
3. Tests de API [US-10] CA1 y CA2 en apps/api/test/fuera-de-estacion.api.test.ts; el vehículo no cambia y no se crea reserva ni préstamo.

## Puerta 3 · US-10 · us-10-impedir-reservar-fuera-de-estacion (2026-12-03)
Rama: us-10-impedir-reservar-fuera-de-estacion. Aprobado por el usuario ("aprobado, sigue con el entregador") sobre docs/trabajo/revision-US-10-v1.md (APROBADO, vuelta 1).
1. Menores H1 (prefijo del commit de Puerta 2) y H2 (build completo no ejecutado por el revisor) aceptados sin cambios.

## Puerta 2 · US-11 · us-11-limitar-devoluciones-libres (2026-12-03)
Rama: us-11-limitar-devoluciones-libres (parte de us-9-recoger-fuera-de-estacion). Aprobado por el usuario ("aprobado, sigue con el implementador").
1. Límite de 3 devoluciones libres aceptadas en ventana móvil de 168 h (cuenta si fin > ahora−168h); la cuarta responde DEVOLUCION_LIBRE_BLOQUEADA (409), sin cambiar préstamo ni vehículo.
2. Orden: ZONA_PROHIBIDA antes que DEVOLUCION_LIBRE_BLOQUEADA; solo con destino zona. Solo cuentan las devoluciones libres aceptadas.
3. Conteo en la transacción de devolverPrestamo sobre préstamos FINALIZADO con zona_destino_id; sin cambios de esquema.
4. MODIFIED devoluciones conservando los escenarios existentes; escenarios US-11 CA1..CA7 y tests [US-11] CAx.

## Puerta 3 · US-11 · us-11-limitar-devoluciones-libres (2026-12-03)
Rama: us-11-limitar-devoluciones-libres. Aprobado por el usuario ("aprobado, sigue con el entregador") sobre docs/trabajo/revision-US-11-v1.md (APROBADO, vuelta 1).
1. Menor M1 (filtro de la ventana en JS en vez de SQL) aceptado sin cambios.

## Puerta 3 · US-46 · us-46-cola-del-operario (2026-12-03)
Rama: us-46-cola-del-operario. Veredicto APROBADO (docs/trabajo/revision-US-46-v1.md, vuelta 1) aceptado por el usuario («Aprobado»).
1. Hallazgo menor H1 (faltan tests explícitos del orden de validación: USUARIO con `?estado=PENDIENTE` → `ROL_NO_AUTORIZADO`; PATCH con id inexistente y cuerpo inválido → 404) aceptado como no bloqueante; mejora futura.
2. Tarea 3.4 (prueba manual con u4) hecha por el usuario el 3-dic-2026 con `npm run dev`: cola de u4 con B-060; la leve detrás de la grave; tomar y resolver B-060 la deja `DISPONIBLE` en Acceso Camino de Vera; resolver la `BATERIA` de P-019 la pone al 100 %; el salto desde otra pestaña da `TRANSICION_INVALIDA` a la vista; u1 y u5 no ven el botón; a 360 px sin desbordamiento. Se marca la 3.4 en `tasks.md` como hecha por una persona y debe constar en la PR.
3. La PR usa `Closes #59`, `Closes #60` y `Closes #61` (un `closes` por issue) solo si el entregador no ve cambios de requisitos pendientes (comprobar `docs/epicas/CR2.md` y `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: historia`. No se fusiona: la fusiona el equipo.
4. Con este change se completan las historias de E4 (US-40 a US-52): changes A (#66), C (#68) y B.

## Cierre · E4 (2026-12-03)
Pedido expresamente por el usuario («haz el cierre de E4 ahora, sin pedirme revisión»).
1. E4 completa: US-40 a US-52 entregadas en tres changes, A `us-40-reportar-incidencias` (PR #66), C `us-49-panel-de-flota` (PR #68) y B `us-46-cola-del-operario` (PR #71), todas fusionadas en `main`. Se hizo C antes que B porque CR2 (W11) necesita el panel.
2. `docs/evidencias/coste.md` creado con el dato medido de `node .claude/hooks/budget.js report` bajo «Andrés» (27.77 $ de 50 $, 23 sesiones, a las 12:37 del 3-dic-2026). Las secciones de Ivan y Alfredo quedan «pendiente de medir»; no se estima ninguna cifra de nadie.
3. Lecciones de E4 anotadas en `.claude/memory/lecciones.md`.

## Arreglo fuera de /ciclo · arranque con base limpia (2026-12-03)
Rama: fix-arranque-limpio. No es una historia y no pasa por las puertas: lo pidió expresamente el usuario.
1. Con un clon limpio, `npm install && npm run dev` arrancaba con la base vacía (`server.ts` creaba el esquema pero no sembraba) y la web salía sin estaciones ni usuarios. Ahora la API, al arrancar, llama a `sembrarSiVacia(db)` (en `db/seed.ts`): crea el esquema y aplica la semilla solo si no hay estaciones; si la base ya tiene datos no los toca. `npm run seed` sigue borrando y recreando los datos.
2. Criterio de «vacía»: cero filas en `estacion`. Descartado: sembrar siempre (borraría los datos de quien ya trabaja) y un flag o variable de entorno (más pasos para arrancar).
3. README: nueva sección «Cómo arrancar BiciCampus» encima del texto del template (arranque, `npm run seed`, usuarios demo u1 a u5 con su rol, puertos 3001 y 5173).
4. Verificado: borrando `apps/api/data/bicicampus.db` y ejecutando `npm run dev`, respondían la API (8 estaciones activas, cola de incidencias con la semilla) y la web (200); tras reservar P-002, parar y volver a arrancar, la reserva seguía y no se volvió a sembrar. Test `[Arranque]` en `apps/api/test/seed.test.ts`. Tras la prueba se dejó la base local con `npm run seed`.

## Puerta 1 · CR2 (2026-12-03)

Aprobada expresamente por el usuario el 3-dic-2026: «aprobado con estas 16 respuestas». Historias de `docs/trabajo/historias-CR2.md` (US-12 a US-21 nuevas; US-1 a US-11 sin cambios). La numeración 1–16 es la de las preguntas abiertas del borrador. W11 pasa a «Modifica US-49» (el panel ya está entregado).

1. `reservables` = vehículos `DISPONIBLE` con `reservable = true`; se calcula dentro del proceso y la API de estaciones no cambia (US-1 no se modifica).
2. Fuera de horario: 200 sin acción (`tareasCreadas` 0 y `tareasCanceladas` 0), sin error. Horario `[07:00, 22:00)` (decisión 2 de la Puerta 1 de E2).
3. `POST /api/rebalanceo/ejecutar`, roles `OPERARIO` y `GESTOR` (otro: `ROL_NO_AUTORIZADO` 422). Responde `{ tareasCreadas, tareasCanceladas }`.
4. Aritmética entera (`4 × reservables < capacidad`, `10 × docksLibres < capacidad`); `cantidad` siempre entero positivo.
5. W9: lista vacía → `VEHICULOS_INSUFICIENTES` (422); vehículo fuera del origen o no `DISPONIBLE` → `VEHICULO_NO_DISPONIBLE` (409); destino sin docks → `ESTACION_LLENA` (409); `CUPO_OPERARIO` 409. Orden: rol → tarea → petición → vehículos → docks.
6. Se puede completar con menos o más vehículos que `cantidad`, mientras haya docks. Ids repetidos u origen igual a la estación de la tarea: `PETICION_INVALIDA` (422).
7. Cualquier rechazo deja tarea y vehículos intactos.
8. Solo el operario asignado completa (`NO_ES_TITULAR` 422). Códigos de diseño que amplían el contrato: `TAREA_NO_PENDIENTE` (409, al tomar), `TAREA_NO_ASIGNADA` (409, al completar), `TAREA_NO_ENCONTRADA` (404).
9. `RECOGER`: `estacionId` siempre nulo; `RECARGAR` guarda la estación del patinete.
10. Completar `RECOGER` mantiene `ESTACION_NO_OPERATIVA` (409) de CR1 C7.
11. `RECARGAR` o `RECOGER` obsoletas al completar: `VEHICULO_NO_DISPONIBLE` (409), tarea intacta.
12. `GET /api/tareas?estado`, solo `OPERARIO`; sin `estado` devuelve las abiertas; estado inválido `FILTRO_INVALIDO` (422). Orden: prioridad y luego `creadaEn` ascendente, con id en el empate. Va como sección dentro de la vista «Cola del operario».
13. Solo bloquean las tareas `PENDIENTE` y `ASIGNADA` (W5).
14. Una tarea `PENDIENTE` que sigue cumpliendo la condición se deja como se creó (no se actualizan `cantidad` ni `prioridad`).
15. W11: KPI con 0 tareas `HECHA` = 0; minutos enteros (la mitad sube); ventana estrictamente posterior a ahora − 168 h; de `creadaEn` a `hechaEn`; solo `GESTOR`. Cambia el panel de US-49 sin renombrar sus campos.
16. Las tareas `PENDIENTE` obsoletas siguen visibles hasta el siguiente proceso (aceptado).

## Puerta 2 · US-12 · us-12-generar-tareas-reposicion (2026-12-03)
Rama: us-12-generar-tareas-reposicion. Aprobado por el usuario («aprobado, sigue con el implementador»).
1. Change `us-12-generar-tareas-reposicion` (`openspec/changes/us-12-generar-tareas-reposicion/`): primera historia de CR2 (issue #78). Capacidad nueva `tareas` (solo ADDED); cubre CA1 a CA4 de la historia más los escenarios añadidos `[US-12] CA5` (rol no autorizado) y `CA6` (recuento de la respuesta).
2. `POST /api/rebalanceo/ejecutar` (`OPERARIO` y `GESTOR`; otro rol o sin usuario, `ROL_NO_AUTORIZADO` 422) responde 200 `{ tareasCreadas, tareasCanceladas }` con `tareasCanceladas` en 0 hasta US-21. Tabla `tarea` con el diccionario completo de CR2 y sin filas en la semilla; id `TA-NNNN`.
3. `REPONER` con aritmética entera: se crea si `4 × reservables < capacidad`; `cantidad = ⌈capacidad ÷ 2⌉ − reservables`; prioridad `ALTA` solo con 0 reservables. Reservables = `DISPONIBLE` presentes con `reservable = true`.
4. Ya en US-12 solo se evalúan las estaciones activas (lo exige CA4 con ST-09). Sin horario ni idempotencia (W5) hasta US-14: dos ejecuciones seguidas duplican la tarea, así que US-14 debe fusionarse justo después.
5. Sin `GET /api/tareas` hasta US-16: los tests leen la tabla con `listarTareas(db)`. Sin pantalla en US-12.

## Puerta 3 · US-12 · us-12-generar-tareas-reposicion (2026-12-03)
Rama: us-12-generar-tareas-reposicion. Veredicto APROBADO (docs/trabajo/revision-US-12-v1.md, vuelta 1) aceptado por el usuario («aprobado, sigue con el entregador»).
1. Hallazgo menor M1 (el commit `55b355a` no lleva el prefijo `[US-12]`) aceptado como no bloqueante. El cambio de `seed.ts` (`DELETE FROM tarea;` para poder resembrar) aceptado: no cambia los datos de la semilla.
2. **Debe constar en la PR:** la casilla 3.1 se marcó con la API en verde (628 tests y build); `npm test` y `npm run build` de la raíz no se pudieron ejecutar completos porque a `apps/web` le faltan `jsdom`, `@testing-library/react` y `@testing-library/user-event` en este entorno. US-12 no toca `apps/web`; lo confirmará el CI.
3. La PR usa `Closes #78` solo si el entregador no ve cambios de requisitos pendientes sobre US-12 (comprobar `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: cr` + `CR2`. No se fusiona: la fusiona el equipo. US-14 (idempotencia) debe fusionarse justo después.

## Puerta 2 · US-14 · us-14-ejecutar-rebalanceo (2026-12-03)
Rama: us-14-ejecutar-rebalanceo (parte de us-12-generar-tareas-reposicion; la PR #88 de US-12 debe fusionarse antes). Aprobado por el usuario («aprobado, sigue con el implementador»).
1. Change `us-14-ejecutar-rebalanceo` (`openspec/changes/us-14-ejecutar-rebalanceo/`): issue #80. Modifica la spec vigente `tareas` (MODIFIED «Ejecutar el proceso de rebalanceo», conservando `[US-12] CA5` y `CA6`) y añade «Idempotencia del proceso de rebalanceo». Cubre CA1 a CA10 de la historia.
2. Horario `[07:00, 22:00)` en `Europe/Madrid` con `dentroDeHorario`; fuera de horario, 200 `{ tareasCreadas: 0, tareasCanceladas: 0 }` sin error; el rol se comprueba antes que el horario. Idempotencia (W5) con la función pura `hayTareaAbierta`: solo bloquean `PENDIENTE` y `ASIGNADA`.
3. **Desviación aceptada de `[US-14] CA9`:** la historia espera 3 tareas creadas (`REPONER` de ST-07 y `RECARGAR` de P-019 y P-020), pero `RECARGAR` no existe hasta US-15; el escenario del change afirma 1 y el change de US-15 lo modificará a 3. La historia no cambia.
4. `[US-14] CA8` es el mismo caso que `[US-12] CA5`: un solo escenario en la spec y un test propio con el id `[US-14] CA8`.
5. Sin botón ni pantalla en US-14; si se quiere un botón de ejecutar para la demo, se decide en el change de US-16.

## Puerta 3 · US-12 · corrección del estado de Tarea (2026-12-03)
Rama: us-12-generar-tareas-reposicion (PR #88). Corrección pedida por el usuario («haz lo que mejor sea», eligiendo corregir en la PR #88) tras el bloqueo del implementador de US-14. Veredicto APROBADO (docs/trabajo/revision-US-12-v2.md, vuelta 2) aceptado por el usuario («aprobado, sigue con el entregador»), con el veredicto delante.
1. Defecto: el esquema de `tarea` de US-12 usaba el estado `EN_CURSO` en vez de `ASIGNADA` (diccionario de `Tarea`, W5, W7 y W8 de CR2); la v1 de la revisión no lo detectó. Corregido en el commit `56bfa70` (CHECK, tipo `TareaGuardada` y migración que recrea la tabla `tarea` de bases locales antiguas). La spec no cambia.
2. Hallazgo menor M1 (el `DROP` descarta las tareas de bases locales antiguas, regenerables) y limitación (el test de migración no cubre una tabla antigua con filas) aceptados como no bloqueantes.
3. **Debe constar en la PR #88:** la web sigue sin comprobarse en local (a `apps/web` le faltan dependencias en este entorno); la corrección solo toca `apps/api`; lo confirmará el CI.
4. Lección: al revisar un esquema nuevo, contrastar enums y nulabilidad con el diccionario de la épica. Se retoma US-14 sobre la rama corregida de US-12.

## Puerta 3 · US-14 · us-14-ejecutar-rebalanceo (2026-12-03)
Rama: us-14-ejecutar-rebalanceo (parte de us-12-generar-tareas-reposicion; la PR #88 de US-12 debe fusionarse antes). Veredicto APROBADO (docs/trabajo/revision-US-14-v1.md, vuelta 1) aceptado por el usuario («aprobado con (b), sigue con el entregador»), con el veredicto delante.
1. Hallazgos menores M1 (el test CA1 no comprueba la respuesta de la primera ejecución) y M2 (campos duplicados entre `TareaAbierta` y `TareaGuardada`) aceptados como no bloqueantes.
2. Casilla 3.1 de `tasks.md` (`npm test` y `npm run build` completos): el usuario elige la opción (b). Se marca con la nota de que la API está en verde (645 tests y build) y la web no se comprobó en local por faltar dependencias en este entorno; US-14 no toca `apps/web`; lo confirmará el CI. El entregador la marca y la nota consta en la PR. Esto sustituye al bloqueo por casilla sin marcar.
3. La PR usa `Closes #80` solo si el entregador no ve cambios de requisitos pendientes sobre US-14 (comprobar `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: cr` + `CR2`. No se fusiona: la fusiona el equipo. La spec de `[US-14] CA9` (1 tarea hoy) la modificará el change de US-15 (3).

## Puerta 2 · US-13 · us-13-tareas-retirar-recoger-recargar (2026-12-03)
Rama: us-13-tareas-retirar-recoger-recargar (parte de us-14-ejecutar-rebalanceo; las PR #88 de US-12 y #89 de US-14 deben fusionarse antes). Aprobado por el usuario («aprobado, sigue con el implementador»).
1. Change `us-13-tareas-retirar-recoger-recargar` (`openspec/changes/us-13-tareas-retirar-recoger-recargar/`): change AGRUPADO de US-13 (#79, `RETIRAR`, CA1 a CA3) y US-15 (#81, `RECOGER` y `RECARGAR`, CA1 a CA5), por indicación del usuario («agrupa US-15 con US-13»); historia principal US-13. ADDED en `tareas` de «Crear tarea RETIRAR…», «Crear tarea RECOGER…» y «Crear tarea RECARGAR…»; MODIFIED «Ejecutar el proceso de rebalanceo» e «Idempotencia del proceso de rebalanceo».
2. Reglas: `RETIRAR` si `10 × docksLibres < capacidad`, `cantidad = ⌈capacidad ÷ 4⌉ − docksLibres`, prioridad `ALTA` solo con 0 libres; `RECOGER` por vehículo `FUERA_DE_ESTACION` con `estacionId` nulo y `BAJA`; `RECARGAR` por patinete `DISPONIBLE` en estación con batería < 20, con su `estacionId` y `BAJA`; idempotencia por vehículo con `hayTareaAbierta`. Orden de evaluación: por estación `REPONER` y `RETIRAR`, después `RECOGER` y `RECARGAR` por vehículo, en orden de id.
3. **Cambio aceptado de escenarios vigentes de US-12 y US-14** (el recuento sube porque la semilla tiene 3 patinetes con batería < 20): `[US-12] CA6` de 1 a 3 tareas creadas, `[US-14] CA9` de 1 a 3 (previsto en la Puerta 2 de US-14) y `[US-14] CA2` de 0 a 2 (el «0 creadas» lo había añadido el change de US-14; la historia dice solo «no se crea una segunda `REPONER`»). Cambian las aserciones de los tests `[US-12] CA4` y `CA6` y `[US-14] CA2` y `CA9`; las historias no cambian.
4. `RECARGAR` solo en estaciones activas; una estación puede generar `REPONER` y `RETIRAR` a la vez (sin escenario propio). Sin pantalla (la cola es US-16).

## Puerta 2 · US-13 · us-13-tareas-retirar-recoger-recargar · enmienda tras SPEC-DESVIADA (2026-12-03)
Rama: us-13-tareas-retirar-recoger-recargar. Pedida y aprobada expresamente por el usuario («aprobado, sigue con el implementador») tras el `SPEC-DESVIADA` del implementador.
1. El design (decisión 7) omitía 4 tests vigentes cuyas aserciones también se rompen al añadir `RECARGAR` (el proceso crea además las de P-019 y P-020): `[US-12] CA1` y `CA2` (comparan el listado completo de tareas) y `[US-14] CA6` (listado completo) y `CA10` (`tareasCreadas` 1 → 3).
2. Se amplían la decisión 7 del design y la tarea 2.2: esos 4 tests filtran por `tipo === 'REPONER'` (CA1, CA2 y CA6) y `[US-14] CA10` espera `tareasCreadas` 3. No cambia ningún escenario Gherkin, ninguna historia ni la spec; solo la forma de afirmar de los tests. Siguen sin cambiarse el resto de aserciones.
3. Lección: al añadir un tipo de tarea que cambia el recuento del proceso con la semilla, buscar con grep en los tests TODAS las aserciones sobre `listarTareas` y `tareasCreadas`, no solo las que citan el recuento en el escenario.

## Puerta 3 · US-13 · us-13-tareas-retirar-recoger-recargar (2026-12-03)
Rama: us-13-tareas-retirar-recoger-recargar (parte de us-14-ejecutar-rebalanceo; las PR #88 de US-12 y #89 de US-14 deben fusionarse antes). Veredicto APROBADO (docs/trabajo/revision-US-13-v1.md, vuelta 1) aceptado por el usuario («aprobado con (b), sigue con el entregador»), con el veredicto delante.
1. Hallazgos menores aceptados como no bloqueantes: M1 (casilla 3.1 marcada con la web sin verificar; ver punto 2) y M2 (el id `[US-15] CA5` aparece en dos `it`, inocuo).
2. Casilla 3.1 de `tasks.md`: el usuario elige la opción (b), como en US-14. Se mantiene marcada con la nota, que debe constar en la PR: la API está en verde (663 tests y build); la web no se verificó en local por faltar dependencias en este entorno; US-13 y US-15 no tocan `apps/web`; lo confirmará el CI.
3. La PR usa `Closes #79` y `Closes #81` (un `closes` por issue) solo si el entregador no ve cambios de requisitos pendientes sobre US-13 y US-15 (comprobar `docs/trabajo/historias-CR*.md`); si no, `Refs`. `tipo_pr: cr` + `CR2`. No se fusiona: la fusiona el equipo, después de la #88 y la #89. La PR debe mencionar que modifica escenarios de US-12 y US-14 (la forma de afirmar de 8 tests, por el recuento de `RECARGAR`).

## Cierre · CR2 (2026-12-03)
Pedido expresamente por el usuario («b, haz el cierre de CR2») tras ver el presupuesto medido (43.84 $ de 50 $, 88 %, a las 13:53).
1. CR2 queda **parcial**: entregadas US-12 (PR #88), US-14 (PR #89) y US-13 con US-15 (PR #90), cambio agrupado a petición del usuario. Pendientes, sin construir por presupuesto: US-16 a US-21 (issues #82 a #87) y el cambio de W11 sobre US-49 (issue #62, escenarios CA9 a CA14 ya redactados en `historias-CR2.md`).
2. Las PR #88, #89 y #90 se apoyaban una en otra (cada rama parte de la anterior) y se fusionaron en ese orden el 3-dic-2026 por orden expresa del usuario («mergea #88, #89, #90 y #91 en orden»), con el CI en verde; para fusionar la #89 y la #90 hubo que traer `main` a su rama (sin conflictos de contenido).
3. Evidencias: `docs/evidencias/cambios-requisitos.md` (sección CR2 completa, con historias, changes, tests actualizados e incidentes) y `docs/evidencias/coste.md` (dato medido de Ivan, sin repartir por CR).
4. Lecciones del CR2: contrastar enums y nulabilidad del esquema con el diccionario de la épica (el estado `ASIGNADA` salió como `EN_CURSO` en US-12 y la revisión v1 no lo vio); al añadir un tipo de tarea que cambia el recuento con la semilla, hacer grep de TODAS las aserciones sobre `listarTareas` y `tareasCreadas`; un `SPEC-DESVIADA` del implementador es mejor que inventar.
5. Trailer de commit: los commits del `entregador` llevan `Co-Authored-By: Claude Haiku 5.5` en lugar de Sonnet 5.5 (el agente corre como Haiku); no se reescribieron commits subidos.

## Puerta 2 · US-49 · us-49-cr2-kpi-tareas (2026-12-03)
Rama: us-49-cr2-kpi-tareas (sale de main). Aprobado por el usuario («aprobado»).
1. Change `us-49-cr2-kpi-tareas` (`openspec/changes/us-49-cr2-kpi-tareas/`): W11 de CR2 sobre US-49 (issue #62, ya cerrado; escenarios CA9 a CA14 de `docs/trabajo/historias-CR2.md`). Capacidad `panel`: requisito MODIFIED «Forma de la respuesta del panel» y ADDED «Tareas abiertas» y «Tiempo medio de resolución»; `interfaz-web`: ADDED con los indicadores. Sin cambios de esquema, semilla ni dependencias; no depende de US-18.
2. Campos nuevos de `GET /api/panel`: `tareasAbiertas` (PENDIENTE + ASIGNADA) y `tiempoMedioResolucionMin` (media de `hechaEn − creadaEn` de las HECHA con `hechaEn` estrictamente posterior a ahora − 168 h; minutos enteros, mitad hacia arriba, aritmética entera sobre la media de las duraciones; 0 sin tareas). Los campos existentes no cambian.
3. Cambio aceptado en un test existente: la aserción de `[US-49] CA1` en `panel.api.test.ts` (lista `CAMPOS` y `toEqual`) incluye los dos campos nuevos con valor 0. Debe constar en la Puerta 3 y en la PR.
4. Escenario añadido `[US-49] CA15` (las tareas que no están HECHA no cuentan); los de pantalla se nombran `[US-49] UI …` (el `CA14` de la historia).
5. La PR usa `Refs #62` (el issue ya está cerrado). `tipo_pr: cr` + `CR2`.
6. La tarea 3.2 (prueba manual con u5) la resuelve el usuario en la Puerta 3: el implementador no la marca. Si la PR de US-18 no está en `main`, solo se prueba «Tareas abiertas».

## Puerta 2 · US-18 · us-18-completar-tareas (2026-12-03)
Rama: us-18-completar-tareas (sale de us-16-cola-tomar-cancelar-tareas, PR #92). Aprobado por el usuario («aprobado»).
1. Change `us-18-completar-tareas` (`openspec/changes/us-18-completar-tareas/`): change B1 de CR2, agrupa US-18 (#84), US-19 (#85) y US-20 (#86), historia principal US-18. Añade requisitos a las capacidades `tareas` e `interfaz-web` (solo ADDED). Sin cambios de esquema, semilla ni dependencias. W11 sobre US-49 (#62) queda para otro change.
2. API: `POST /api/tareas/:id/completar` (solo `OPERARIO`), cuerpo por tipo: `REPONER` `{ origenId, vehiculoIds }`, `RETIRAR` `{ destinoId, vehiculoIds }`, `RECOGER` `{ estacionId }`, `RECARGAR` sin cuerpo. Responde 200 con la tarea `HECHA` y `hechaEn` del reloj. Orden: rol → `TAREA_NO_ENCONTRADA` (404) → `TAREA_NO_ASIGNADA` (409) → `NO_ES_TITULAR` (422) → `PETICION_INVALIDA` → `VEHICULOS_INSUFICIENTES` → `VEHICULO_NO_DISPONIBLE` → `ESTACION_LLENA`. Una transacción; un rechazo deja tarea y vehículos intactos. `RECOGER` reutiliza `recogerVehiculo` de CR1.
3. Supuestos aceptados: ruta `completar`; `TAREA_NO_ASIGNADA` antes que `NO_ES_TITULAR`; destino inexistente o inactivo en `RETIRAR` = `ESTACION_NO_OPERATIVA` (`[US-19] CA7`); escenarios añadidos `[US-18] CA13` a `CA15` y `[US-20] CA7`; `RECARGAR` ignora el cuerpo; completar no depende del horario.
4. Interfaz: botón «Completar» solo en las `ASIGNADA` al usuario elegido, con formulario en la fila (selectores de estación y ids de vehículo separados por comas).
5. La tarea 4.3 (prueba manual con u4) se resuelve en la Puerta 3: el implementador no la marca.
6. Nota de orden: esta sección se insertó antes de «Puerta 2 · US-16» para no chocar con el texto que añade la PR #92 al final del fichero.

## Puerta 2 · US-16 · us-16-cola-tomar-cancelar-tareas (2026-12-03)
Rama: us-16-cola-tomar-cancelar-tareas. Aprobado por el usuario («aprobado»).
1. Change `us-16-cola-tomar-cancelar-tareas` (`openspec/changes/us-16-cola-tomar-cancelar-tareas/`): un solo change que agrupa US-16 (#82), US-17 (#83) y US-21 (#87), historia principal US-16. Modifica la capacidad `tareas` (MODIFIED «Ejecutar el proceso de rebalanceo», con `tareasCanceladas` real; ADDED cola, tomar y cancelar) y añade requisitos a `interfaz-web`. Sin cambios de esquema, semilla ni dependencias.
2. API: `GET /api/tareas?estado` (array sin envoltorio, solo `OPERARIO`, rol antes que filtro, `FILTRO_INVALIDO` 422) y `POST /api/tareas/:id/tomar` (rol → `TAREA_NO_ENCONTRADA` 404 → `TAREA_NO_PENDIENTE` 409 → `CUPO_OPERARIO` 409, en una transacción). El proceso de rebalanceo cancela primero las `PENDIENTE` obsoletas.
3. Supuestos aceptados: `RECARGAR` obsoleta también se cancela (`[US-21] CA7`); una `PENDIENTE` de una estación inactiva no se evalúa ni se cancela (`[US-21] CA9`); escenarios añadidos `[US-16] CA10` y `CA11` y `[US-21] CA8`.
4. Fuera de alcance: completar tareas (US-18 a US-20), W11 sobre US-49 (#62) y un botón en la interfaz para ejecutar el rebalanceo.
5. La tarea 4.3 (prueba manual con u4) la hace el usuario en la Puerta 3: el implementador no la marca y debe constar en la PR.

## Puerta 3 · US-16 · us-16-cola-tomar-cancelar-tareas (2026-12-03)
Rama: us-16-cola-tomar-cancelar-tareas. Veredicto APROBADO (docs/trabajo/revision-US-16-v1.md, vuelta 1) aceptado por el usuario («aprobado»).
1. Hallazgos menores aceptados como no bloqueantes: M1 (`estadoTareaValido` definida y sin usar; la ruta valida con `z.enum`) y M2 (las `RECARGAR` de una estación inactiva no se cancelan, coherente con `[US-21] CA9`). Un `:id` mal formado responde `TAREA_NO_ENCONTRADA` (404). Cambio de una línea en el helper `abrirCola` de `ColaOperario.test.tsx` (ruta por defecto `GET /api/tareas` → `[]`) aceptado: no altera aserciones.
2. **Pendiente documentado (debe constar en la PR):** la tarea 4.3 (prueba manual con u4: ejecutar el rebalanceo, ver las tareas por urgencia, tomar hasta `CUPO_OPERARIO`, 360 px) sigue sin marcar. El usuario aprobó la Puerta 3 sin comunicar su resultado; no se da por hecha.
3. La PR usa `Closes #82`, `Closes #83` y `Closes #87` (un `closes` por issue). `tipo_pr: cr` + `CR2`. No se fusiona: solo con «mergea» expreso del usuario.

## Puerta 3 · US-16 · us-16-cola-tomar-cancelar-tareas · aclaración (2026-12-03)
1. El entregador se paró (`BLOQUEADO`, 7 de 8 tareas) por la casilla 4.3 sin marcar. El usuario comunicó expresamente el resultado de la prueba manual: «hecha y pasa»; probado en navegador. Resultado: el rebalanceo crea 3 `RECARGAR` y una `REPONER` `MEDIA` de cantidad 4 en ST-07; la cola sale ordenada; tomar 3 tareas y la cuarta da `CUPO_OPERARIO` a la vista y sigue `PENDIENTE`; 360 px sin desbordamiento.
2. Se marca la 4.3 en `tasks.md` con ese resultado y su origen, y se archiva sin excepción. Esto sustituye al punto 2 de la Puerta 3 de US-16 en lo relativo a la casilla.

## Puerta 3 · US-18 · us-18-completar-tareas (2026-12-03)
Rama: us-18-completar-tareas. Veredicto APROBADO (docs/trabajo/revision-US-18-v1.md, vuelta 1) aceptado por el usuario («aprobado»).
1. Hallazgos menores aceptados como no bloqueantes: MENOR-1 (rama `!e.destino` casi inalcanzable en `validarMovimiento`) y MENOR-2 (el mensaje de `NO_ES_TITULAR` en `errores.ts` es ahora genérico: «el préstamo o la tarea»). Cambio del helper `abrir` de `SeccionTareas.test.tsx` (`GET /api/estaciones` con 4 estaciones y parámetro `usuario`) aceptado: no borra ni debilita ninguna aserción.
2. Tarea 4.3 (prueba manual con u4) hecha por Andrés el 3-dic-2026 con `npm run dev` y pasa: completar una `REPONER` con bicis de otra estación, el error sale a la vista, una `RECARGAR` deja la batería al 100 % y a 360 px no hay desbordamiento. Se marca la 4.3 en `tasks.md` con ese resultado y se archiva sin excepción.
3. La PR usa `Closes #84`, `Closes #85` y `Closes #86` (un `closes` por issue). `tipo_pr: cr` + `CR2`. No se fusiona: solo con «mergea» expreso del usuario.

## Puerta 3 · US-49 · us-49-cr2-kpi-tareas (2026-12-03)
Rama: us-49-cr2-kpi-tareas. Veredicto APROBADO (docs/trabajo/revision-US-49-v2.md, vuelta 1; la v1 es la revisión de la entrega original de E4) aceptado por el usuario («aprobado»).
1. Hallazgos menores registrados, sin rechazar: M1 (colisión del id `[US-49] CA9`: el original de E4 «sin usuario identificado» en `panel.api.test.ts` y el de CR2 «panel semilla sin tareas» en `panel-tareas.api.test.ts`; la numeración la fija la historia de CR2; la corrección limpia sería renumerar el escenario original con un change aparte) y M2 (aviso de `openspec validate` por requisito largo, viene de la spec delta).
2. Cambio aceptado en tests existentes (el de la Puerta 2): `CAMPOS` y `toEqual` de `[US-49] CA1` en `panel.api.test.ts` y `PANEL_BASE` en `PanelFlota.test.tsx`, solo con los dos campos nuevos; el revisor confirmó que no se borró ni relajó ninguna aserción.
3. Tarea 3.2 (prueba manual con u5) hecha con `npm run dev` a las 16:34 del 3-dic-2026 y comunicada por el usuario, todo OK: semilla con Tareas abiertas 0 y Tiempo medio 0 min; el rebalanceo con u4 crea 3 `RECARGAR` y el panel pasa a 3 abiertas; u4 toma y completa TA-0001 en 13 s y quedan 2 abiertas con Tiempo medio 0 min (redondeo correcto); u1 y u4 no ven el botón «Panel de flota»; 360 px sin desbordamiento. Se marca la 3.2 en `tasks.md` con ese resultado y se archiva sin excepción.
4. La PR usa `Refs #62` (el issue ya está cerrado). `tipo_pr: cr` + `CR2`. No se fusiona: solo con «mergea» expreso del usuario.
