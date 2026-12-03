# Spec Delta

## ADDED Requirements

### Requirement: La devolución registra el importe
Al devolver en estación, la respuesta 200 y el préstamo guardado SHALL incluir `importeCent`, `recargoCent`, `totalCent` y `bonoAplicado`, calculados según la capacidad `tarifas`, en la misma transacción que la finalización. Un préstamo `EN_CURSO` MUST tener esos campos nulos, y un rechazo MUST NOT guardarlos.

#### Scenario: La respuesta incluye los importes (US-31)
- **GIVEN** el reloj fijado en el martes 1-dic-2026 a las 09:10 (Europe/Madrid), el estado semilla de E1 y que u1 desbloquea B-001 a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-01 a las 09:41
- **THEN** la respuesta es 200 con `importeCent` 50, `recargoCent` 0, `totalCent` 50 y `bonoAplicado` nulo

#### Scenario: Un rechazo no guarda importes (US-31)
- **GIVEN** que u1 tiene B-001 en curso
- **WHEN** u2 intenta devolver ese préstamo en ST-01
- **THEN** recibe `NO_ES_TITULAR` y el préstamo de u1 sigue `EN_CURSO` con `importeCent`, `recargoCent` y `bonoAplicado` nulos
