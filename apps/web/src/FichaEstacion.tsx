import type { FichaEstacion as Ficha } from './api';
import { TarjetaVehiculo, type AccionesVehiculo } from './TarjetaVehiculo';

export function FichaEstacion({ ficha, acciones }: { ficha: Ficha; acciones: AccionesVehiculo }) {
  return (
    <div className="ficha">
      <p>
        Ficha de {ficha.nombre}: {ficha.bicisDisponibles} bicis y {ficha.patinetesDisponibles} patinetes
        disponibles, {ficha.docksLibres} docks libres de {ficha.capacidad}.
      </p>
      <ul className="lista">
        {ficha.vehiculos.map((v) => (
          <TarjetaVehiculo key={v.id} vehiculo={v} acciones={acciones} />
        ))}
      </ul>
    </div>
  );
}
