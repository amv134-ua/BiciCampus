import { useEffect, useState } from 'react';
import type { Estacion, Prestamo } from './api';
import { FormularioIncidencia, type Reportar } from './FormularioIncidencia';

export function formatearTranscurrido(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(Math.floor(total / 3600))}:${dos(Math.floor((total % 3600) / 60))}:${dos(total % 60)}`;
}

export function PanelPrestamo({
  prestamo,
  estaciones,
  ahora,
  onDevolver,
  onReportar,
}: {
  prestamo: Prestamo;
  estaciones: Estacion[];
  ahora: () => number;
  onDevolver: (prestamoId: string, estacionId: string) => void;
  onReportar: Reportar;
}) {
  const [, setTic] = useState(0);
  const [destino, setDestino] = useState('');
  const [reportando, setReportando] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTic((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const origen = estaciones.find((e) => e.id === prestamo.estacionOrigenId)?.nombre ?? prestamo.estacionOrigenId;
  const elegido = destino || estaciones[0]?.id || '';

  return (
    <section className="panel-prestamo" aria-labelledby="titulo-prestamo">
      <h2 id="titulo-prestamo">Tu préstamo {prestamo.codigo}</h2>
      <p>
        {prestamo.vehiculoId} · desde {origen} · {formatearTranscurrido(ahora() - Date.parse(prestamo.inicio))}
      </p>
      <div className="devolucion">
        <div className="campo">
          <label htmlFor="devolver-en">Devolver en</label>
          <select id="devolver-en" value={elegido} onChange={(e) => setDestino(e.target.value)}>
            {estaciones.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </div>
        <button type="button" disabled={elegido === ''} onClick={() => onDevolver(prestamo.id, elegido)}>
          Devolver
        </button>
        <button type="button" aria-expanded={reportando} onClick={() => setReportando((r) => !r)}>
          Reportar incidencia
        </button>
      </div>
      {reportando && (
        <FormularioIncidencia
          vehiculoId={prestamo.vehiculoId}
          onReportar={onReportar}
          onTerminar={() => setReportando(false)}
        />
      )}
    </section>
  );
}
