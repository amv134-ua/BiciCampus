---
name: formato-historia
description: Úsala al escribir o revisar historias de usuario a partir de una épica o de un cambio de requisitos (CR).
---

# Formato de historias de usuario

Convierte una épica (o un CR) en historias listas para copiar a GitHub Issues, y revisa las que ya existan.

## Entrada
Recibe la **ruta** de la épica (`docs/epicas/E2.md`) o del CR, y, si es una revisión o un CR, la ruta del fichero de historias existente en `docs/trabajo/`. Lee los ficheros tú. Nunca edites la épica.
Salida: `docs/trabajo/historias-<ID>.md` (por ejemplo `historias-E2.md`, `historias-CR1.md`).

## Formato de cada historia
El título y el cuerpo van tal cual a un issue: título = línea `###`; cuerpo = todo hasta la siguiente historia.

```markdown
### [US-n] Verbo + objeto
Parte de la épica <ID> (`docs/epicas/<ID>.md`)
**Reglas que cubre:** R1, R3

Como <rol> quiero <acción> para <beneficio>.

**Criterios de aceptación**
<escenarios Gherkin>
```

Reglas:
1. **Título:** `[US-n] verbo en infinitivo + objeto` (`[US-4] Reservar un vehículo`). Sin "como usuario" ni detalles de implementación.
2. **Numeración:** continúa desde la última `US` que exista en `docs/trabajo/` (busca en todos los ficheros). Nunca se repite ni se reutiliza entre épicas. Si no hay ninguna, empieza en `US-1`.
3. **Roles:** solo `USUARIO`, `OPERARIO`, `GESTOR` (los del CLAUDE.md). Sin autenticación real: no hagas historias de login.
4. **Reglas:** usa la numeración de la épica (R1, R2…). Si no la tiene, nómbralas por su texto. Toda historia cubre al menos una regla.
5. **Criterios:** siguen la skill `gherkin` (formato, numeración CA, códigos de error, estado HTTP, valores calculados). No los redactes de memoria: aplícala.
6. **Tamaño:** una historia = una rama = una PR. Si necesita varios endpoints independientes, varias pantallas o varios bloques de reglas sin relación, pártela. Señal de alarma: más de ~6 escenarios o dos roles con objetivos distintos.
7. **Fuera de alcance** de la épica: no genera historias.
8. **Sin invenciones:** si la épica no aclara algo, no lo supongas; anótalo en "Preguntas abiertas" y, en el criterio afectado, escribe `PENDIENTE: <duda>`.

## Cierre del fichero
Al final del fichero, en este orden:

### Cobertura de reglas
Tabla `Regla | Descripción breve | Historias`. Ninguna regla sin historia. Si queda alguna, crea la historia o justifica por qué no aplica.

### Preguntas abiertas
Lista numerada de lo que la épica no aclara (valores, códigos de error, estados HTTP, casos límite), cada una con la historia afectada.

## Si la entrada es un CR
Un CR no sustituye a la épica: se trabaja sobre las historias existentes.
1. Lee el CR y las historias existentes en `docs/trabajo/`.
2. **No renumeres** las existentes. Las nuevas continúan la numeración global.
3. Añade al principio del fichero del CR una sección **Impacto**:

   | Historia | Acción | Cambio |
   |---|---|---|
   | US-4 | Modifica | CA1: la reserva pasa de 10 a 15 min (R6) |
   | US-21 | Nueva | … |

   "Modifica" indica qué criterios cambian y cómo (antes → después); "Nueva" lleva la historia completa; si una historia queda obsoleta, "Retira" con motivo (no se borra ni se reutiliza su número).
4. La tabla de cobertura se actualiza con las reglas nuevas o cambiadas.
5. El CR se enlaza como "Parte de la épica <ID>" + "Cambio: <CR>" con su ruta.

## Revisión
Lista discrepancias: (a) regla sin historia, (b) historia sin regla, (c) numeración repetida o con huecos respecto a `docs/trabajo/`, (d) rol fuera de los tres, (e) historia demasiado grande, (f) título que no sea verbo + objeto, (g) criterios que incumplen la skill `gherkin` (aplícala), (h) falta ruta de épica, (i) dudas de la épica no recogidas en "Preguntas abiertas", (j) en un CR: historia renumerada o cambio sin indicar.

## Ejemplo corto
Extracto con un solo escenario; una historia real lleva todos los que correspondan.

````markdown
### [US-4] Reservar un vehículo
Parte de la épica E2 (`docs/epicas/E2.md`)
**Reglas que cubre:** R2, R6

Como USUARIO quiero reservar un vehículo disponible para tenerlo bloqueado 10 minutos antes de desbloquearlo.

**Criterios de aceptación**
```gherkin
# language: es
Característica: Reservar un vehículo   # US-4 · Épica E2
  Escenario: CA1 · Reserva que caduca (R6)   # Origen: ejemplo "Caduca"
    Dado que u1 reservó P-002 a las 09:10
    Cuando a las 09:21 se ejecuta el proceso de mantenimiento
    Entonces P-002 vuelve a estar DISPONIBLE
```

### Cobertura de reglas
| Regla | Descripción breve | Historias |
|---|---|---|
| R2 | El vehículo debe estar DISPONIBLE | US-4 |
| R6 | La reserva dura 10 min y caduca | US-4 |

### Preguntas abiertas
1. ¿Qué estado HTTP lleva `RESERVA_CADUCADA`? (afecta a US-4)
````
