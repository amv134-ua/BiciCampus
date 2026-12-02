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
