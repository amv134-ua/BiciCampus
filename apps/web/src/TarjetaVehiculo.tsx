import { useState } from 'react';
import type { Vehiculo } from './api';
import { FormularioIncidencia, type Reportar } from './FormularioIncidencia';

export interface AccionesVehiculo {
  onReservar: (id: string) => void;
  onDesbloquear: (id: string) => void;
  onReportar: Reportar;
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
        <FormularioIncidencia
          vehiculoId={vehiculo.id}
          onReportar={acciones.onReportar}
          onTerminar={() => setAbierto(false)}
        />
      )}
    </li>
  );
}
