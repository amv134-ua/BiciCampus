# Spec Delta

## ADDED Requirements

### Requirement: La confirmación de devolución muestra el importe
Tras una devolución correcta, la interfaz SHALL mostrar el importe, el recargo (si es mayor que 0), el total y el bono aplicado (si lo hay), en euros con coma decimal, p. ej. «1,00 €». Los controles y el aviso MUST tener nombre accesible y quedar a la vista.

#### Scenario: Se muestra el importe al devolver (US-31)
- **GIVEN** que u1 tiene un préstamo en curso y la API responde `importeCent` 50, `recargoCent` 0 y `totalCent` 50
- **WHEN** u1 pulsa «Devolver»
- **THEN** la interfaz muestra «0,50 €» como importe y no muestra recargo

#### Scenario: Se muestra el recargo y el total (US-35)
- **GIVEN** que la API responde `importeCent` 600, `recargoCent` 500 y `totalCent` 1100
- **WHEN** u1 devuelve el préstamo
- **THEN** la interfaz muestra «6,00 €» de importe, «5,00 €» de recargo y «11,00 €» de total

#### Scenario: Se indica el bono aplicado (US-32)
- **GIVEN** que la API responde `bonoAplicado` `PLUS`
- **WHEN** u2 devuelve el préstamo
- **THEN** la interfaz indica que se ha aplicado el bono Plus
