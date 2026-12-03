import { useState } from 'react';
import type { Vehiculo } from './api';
import { AvisoError, type ErrorMostrado } from './AvisoError';

export const TIPOS_INCIDENCIA = ['FRENOS', 'PINCHAZO', 'BATERIA', 'LUCES', 'CADENA', 'OTRO'] as const;

export interface AccionesVehiculo {
  onReservar: (id: string) => void;
  onDesbloquear: (id: string) => void;
  /** Reporta la incidencia; devuelve el error de la API o null si se registró. */
  onReportar: (id: string, tipo: string, descripcion: string) => Promise<ErrorMostrado | null>;
}

export function TarjetaVehiculo({
  vehiculo,
  estacion,
  acciones,
}: {
  vehiculo: Vehiculo;
  estacion?: string;
  acciones: AccionesVehiculo;
}) {
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<string>('FRENOS');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState<ErrorMostrado | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    const fallo = await acciones.onReportar(vehiculo.id, tipo, descripcion);
    setEnviando(false);
    if (fallo) {
      setError(fallo);
      return;
    }
    setAbierto(false);
    setDescripcion('');
  }

  return (
    <li className="tarjeta" aria-label={vehiculo.id}>
      <div className="tarjeta-datos">
        <strong>{vehiculo.id}</strong> <span>{vehiculo.tipo}</span> <span>{vehiculo.estado}</span>
        {vehiculo.bateria !== null && <span>Batería {vehiculo.bateria} %</span>}
        {vehiculo.marca && <span className="marca">{vehiculo.marca}</span>}
        {estacion && <span>Estación: {estacion}</span>}
      </div>
      <div className="acciones">
        <button type="button" disabled={!vehiculo.reservable} onClick={() => acciones.onReservar(vehiculo.id)}>
          Reservar (10 min)
        </button>
        <button
          type="button"
          disabled={vehiculo.estado === 'AVERIADO'}
          onClick={() => acciones.onDesbloquear(vehiculo.id)}
        >
          Desbloquear
        </button>
        <button type="button" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
          Reportar incidencia
        </button>
      </div>
      {abierto && (
        <form className="form-incidencia" onSubmit={guardar}>
          <div className="campo">
            <label>
              Tipo de incidencia
              <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                {TIPOS_INCIDENCIA.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="campo">
            <label>
              Descripción
              <textarea value={descripcion} rows={3} onChange={(e) => setDescripcion(e.target.value)} />
            </label>
          </div>
          <button type="submit" disabled={enviando}>
            Guardar incidencia
          </button>
          <AvisoError error={error} />
        </form>
      )}
    </li>
  );
}
