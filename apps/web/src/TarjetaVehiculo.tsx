import type { Vehiculo } from './api';

export interface AccionesVehiculo {
  onReservar: (id: string) => void;
  onDesbloquear: (id: string) => void;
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
        <button type="button" onClick={() => acciones.onDesbloquear(vehiculo.id)}>
          Desbloquear
        </button>
      </div>
    </li>
  );
}
