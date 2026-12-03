import { useState } from 'react';
import type { Estacion, Filtros, VehiculoBuscado } from './api';
import { AvisoError, type ErrorMostrado } from './AvisoError';
import { TarjetaVehiculo, type AccionesVehiculo } from './TarjetaVehiculo';

export function Busqueda({
  estaciones,
  resultados,
  error,
  onBuscar,
  acciones,
}: {
  estaciones: Estacion[];
  resultados: VehiculoBuscado[] | null;
  error: ErrorMostrado | null;
  onBuscar: (filtros: Filtros) => void;
  acciones: AccionesVehiculo;
}) {
  const [tipo, setTipo] = useState('');
  const [estacionId, setEstacionId] = useState('');
  const [bateriaMin, setBateriaMin] = useState('');
  const [soloDisponibles, setSoloDisponibles] = useState(false);

  const nombre = (id: string) => estaciones.find((e) => e.id === id)?.nombre ?? id;

  return (
    <section aria-labelledby="titulo-busqueda">
      <h2 id="titulo-busqueda">Buscar vehículos</h2>
      <form
        className="filtros"
        onSubmit={(ev) => {
          ev.preventDefault();
          onBuscar({ tipo, estacionId, bateriaMin, soloDisponibles });
        }}
      >
        <div className="campo">
          <label htmlFor="filtro-tipo">Tipo</label>
          <select id="filtro-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos</option>
            <option value="BICI">Bici</option>
            <option value="PATINETE">Patinete</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="filtro-estacion">Estación</label>
          <select id="filtro-estacion" value={estacionId} onChange={(e) => setEstacionId(e.target.value)}>
            <option value="">Todas</option>
            {estaciones.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="filtro-bateria">Batería ≥</label>
          <input
            id="filtro-bateria"
            type="text"
            inputMode="numeric"
            value={bateriaMin}
            onChange={(e) => setBateriaMin(e.target.value)}
          />
        </div>
        <div className="campo campo-casilla">
          <input
            id="filtro-disponibles"
            type="checkbox"
            checked={soloDisponibles}
            onChange={(e) => setSoloDisponibles(e.target.checked)}
          />
          <label htmlFor="filtro-disponibles">Solo disponibles</label>
        </div>
        <button type="submit">Buscar</button>
      </form>
      <AvisoError error={error} />
      {resultados !== null &&
        (resultados.length === 0 ? (
          <p>No hay vehículos que cumplan los filtros</p>
        ) : (
          <ul className="lista">
            {resultados.map((v) => (
              <TarjetaVehiculo key={v.id} vehiculo={v} estacion={nombre(v.estacionId)} acciones={acciones} />
            ))}
          </ul>
        ))}
    </section>
  );
}
