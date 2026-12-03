import type { FichaEstacion as Ficha } from './api';
import { bicis, patinetes } from './plural';
import { TarjetaVehiculo, type AccionesVehiculo } from './TarjetaVehiculo';

export function FichaEstacion({ ficha, acciones }: { ficha: Ficha; acciones: AccionesVehiculo }) {
  return (
    <div className="ficha">
      <p>
        Ficha de {ficha.nombre}: {bicis(ficha.bicisDisponibles)} y {patinetes(ficha.patinetesDisponibles)}{' '}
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
