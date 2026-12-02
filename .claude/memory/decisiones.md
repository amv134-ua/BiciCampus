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
