import { useEffect, useState } from 'react';
import { ErrorApi, type Api, type Panel } from './api';
import { AvisoError, type ErrorMostrado } from './AvisoError';
import { formatearEuros } from './euros';

const diaIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });

/** «01/12» (dd/mm) del día de Europe/Madrid. */
const diaMes = {
  format: (d: Date) => {
    const [, m, dia] = diaIso.format(d).split('-');
    return `${dia}/${m}`;
  },
};

function comoError(e: unknown): ErrorMostrado {
  if (e instanceof ErrorApi) return { code: e.code, message: e.message };
  return { code: 'SIN_CONEXION', message: '' };
}

/** 98.7 -> «98,7»; 0 -> «0,0». */
const porcentaje = (pct: number) => pct.toFixed(1).replace('.', ',');

export function PanelFlota({ api, ahora }: { api: Api; ahora: () => number }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [error, setError] = useState<ErrorMostrado | null>(null);

  useEffect(() => {
    let vigente = true;
    setError(null);
    api
      .panel()
      .then((p) => vigente && setPanel(p))
      .catch((e) => vigente && setError(comoError(e)));
    return () => {
      vigente = false;
    };
  }, [api]);

  const graves = panel?.incidenciasAbiertas.graves ?? 0;
  const top = panel?.topEstaciones ?? [];

  return (
    <section className="panel-flota" aria-labelledby="titulo-panel">
      <h2 id="titulo-panel">Panel de flota · hoy {diaMes.format(new Date(ahora()))}</h2>
      <AvisoError error={error} />
      {!panel && !error && <p role="status">Cargando el panel…</p>}
      {panel && (
        <>
          <ul className="indicadores" aria-label="Indicadores de la flota">
            <li>Disponibilidad {porcentaje(panel.disponibilidadPct)} %</li>
            <li>Viajes hoy {panel.viajesHoy}</li>
            <li>Ingresos {formatearEuros(panel.ingresosHoyCent)}</li>
            <li>
              Incidencias {panel.incidenciasAbiertas.total} ({graves} {graves === 1 ? 'grave' : 'graves'})
            </li>
            <li>Tareas abiertas {panel.tareasAbiertas}</li>
            <li>Tiempo medio de resolución {panel.tiempoMedioResolucionMin} min</li>
          </ul>
          <p className="top">
            Top salidas (7 d): {top.length === 0 ? 'sin salidas' : top.map((e) => `${e.estacionId} ${e.nombre}`).join(' · ')}
          </p>
        </>
      )}
    </section>
  );
}
