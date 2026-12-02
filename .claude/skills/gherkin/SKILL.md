---
name: gherkin
description: Úsala al escribir o revisar criterios de aceptación (historias de usuario, specs de OpenSpec, tests de aceptación) de una épica.
---

# Criterios de aceptación en Gherkin

Convierte las reglas y los ejemplos de una épica en criterios de aceptación Gherkin, y revisa los que ya existan.

## Entrada
Recibe la **ruta** de la épica (por ejemplo `docs/epicas/E2.md`) y, si se trata de una revisión, la ruta de la historia o spec. Lee los ficheros tú; no esperes que te pasen su contenido. Nunca edites la épica.

## Reglas de redacción

1. **Castellano**, con las palabras clave `Dado`, `Cuando`, `Entonces` (y `Y` / `Pero` si hace falta). Una sola acción en `Cuando`.
2. **Orden para evitar duplicados:** primero un escenario por fila de "Ejemplos para los tests de aceptación"; después añade escenarios solo para las reglas que no queden cubiertas por ningún ejemplo. Si una regla tiene varias ramas (permitido y denegado), cada rama sin cubrir es un escenario.
3. **Numeración `CA1`, `CA2`, …** consecutiva dentro de la historia, sin huecos ni reutilizar números. El título del escenario es `CAx · <nombre breve>`. Esa numeración es la que usarán los tests: `it('[US-n] CAx …')`.
4. **Copia tal cual** los números, importes, plazos, ids (`B-001`, `ST-08`, `u2`) y **códigos de error** (`RESERVA_CADUCADA`, `DESCRIPCION_INVALIDA`…). No los parafrasees, no redondees, no traduzcas ni inventes códigos. Si la épica no da el código o el valor, escribe `PENDIENTE: <duda>` en vez de suponerlo.
5. **Estado HTTP:** solo se escribe si la épica lo indica. Si no, no lo pongas: describe el resultado ("recibe el error `RESERVA_CADUCADA`") y la decisión del estado (`409`/`422`) se toma en la spec y se apunta en `.claude/memory/decisiones.md`.
6. Importes en **euros con coma decimal** como en la épica (`0,50 €`); en el test se compararán en céntimos.
7. Los escenarios son **verificables**: el `Entonces` indica código de error, estado resultante o valor concreto, nunca "funciona correctamente".
8. Fija siempre el reloj en el `Dado` cuando importe el tiempo (`Dado que son las 09:10 del martes 1-dic-2026`).
9. No escribas escenarios sobre lo que la épica marca como Fuera de alcance.
10. **Valores calculados:** si el resultado esperado no está escrito en la épica y lo calculas a partir de los datos semilla, pon el cálculo como comentario `#` junto al `Entonces` (o al `Y`) para que se pueda revisar. Ejemplo: `# P-003 = 100 − 4×2 = 92 >= 90`. Los valores que la épica ya da no llevan comentario.

## Ejemplos de la épica → escenarios

La sección **"Ejemplos para los tests de aceptación"** de cada épica es una tabla `Caso | Entrada | Resultado esperado`.
- **Siempre un escenario por fila**, aunque varias filas compartan regla: son casos distintos (p. ej. batería 19 % y 20 %).
- **Solo se juntan dos filas si la entrada y el resultado son idénticos.**
- Cada escenario indica la **regla que cubre**, p. ej. `(R5)`, además del origen (`# Origen: ejemplo "Caduca"`). Usa la numeración de reglas de la épica; si no la tiene, nómbrala por su texto.
- Los ejemplos van **primero** y llevan los primeros números `CA`; los escenarios de reglas sin ejemplo continúan la numeración después.
- El **preámbulo** de la tabla (reloj fijado, estado semilla, usuarios) va en `Antecedentes:` o en el `Dado`.
- `Entrada` → `Cuando`; `Resultado esperado` → `Entonces`, con los valores sin cambiar.

## Revisión
Al revisar, comprueba y lista las discrepancias: (a) fila de ejemplo sin escenario, o regla sin cubrir por ningún ejemplo ni escenario propio, (a2) escenario de regla duplicado cuando un ejemplo ya la cubre, (a3) escenarios de reglas colocados antes que los de ejemplos, (b) numeración con huecos o duplicados, (c) cifra o código distinto del de la épica, (d) `Entonces` no verificable, (e) escenario que no aparece en la épica, (f) estado HTTP escrito sin que la épica lo indique, (g) escenario sin regla indicada, (h) filas distintas fundidas en un solo escenario, (i) valor calculado a partir de los datos semilla sin su comentario de cálculo (regla 10) o con un cálculo que no cuadra con los datos de la épica.

## Formato de salida

```gherkin
# language: es
Característica: <título de la historia>   # US-n · Épica E2

  Antecedentes:
    Dado que el reloj está fijado en el martes 1-dic-2026 a las 09:10
    Y el estado semilla de E1

  Escenario: CA1 · Reserva que caduca (R6)   # Origen: ejemplo "Caduca"
    Dado que u1 reservó P-002 a las 09:10
    Cuando a las 09:21 se ejecuta el proceso de mantenimiento
    Entonces P-002 vuelve a estar DISPONIBLE
    Y si u1 intenta desbloquear P-002 recibe el error RESERVA_CADUCADA
```

Cada escenario se implementa con un test cuyo nombre empieza por el id de la historia y el CA: `it('[US-12] CA1 reserva que caduca …')`.
