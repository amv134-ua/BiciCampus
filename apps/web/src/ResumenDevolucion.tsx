import type { Prestamo } from './api';
import { formatearEuros } from './euros';

const NOMBRE_BONO: Record<string, string> = { BASICO: 'Básico', PLUS: 'Plus' };

/** Importe, recargo (si > 0), total y bono aplicado de una devolución correcta. */
export function ResumenDevolucion({ prestamo }: { prestamo: Prestamo }) {
  const { importeCent, recargoCent, totalCent, bonoAplicado } = prestamo;
  if (typeof importeCent !== 'number' || typeof totalCent !== 'number') return null;
  return (
    <section className="resumen-devolucion" aria-labelledby="titulo-resumen" aria-live="polite">
      <h2 id="titulo-resumen">Importe de tu viaje</h2>
      <dl>
        <dt>Importe</dt>
        <dd>{formatearEuros(importeCent)}</dd>
        {typeof recargoCent === 'number' && recargoCent > 0 && (
          <>
            <dt>Recargo</dt>
            <dd>{formatearEuros(recargoCent)}</dd>
          </>
        )}
        <dt>Total</dt>
        <dd>{formatearEuros(totalCent)}</dd>
      </dl>
      {bonoAplicado && <p>Se ha aplicado el bono {NOMBRE_BONO[bonoAplicado] ?? bonoAplicado}.</p>}
    </section>
  );
}
