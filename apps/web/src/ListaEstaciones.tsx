import type { ReactNode } from 'react';
import { bicis, patinetes } from './plural';
import type { Estacion } from './api';

export function ListaEstaciones({
  estaciones,
  fichaAbierta,
  onVer,
  children,
}: {
  estaciones: Estacion[];
  fichaAbierta: string | null;
  onVer: (id: string) => void;
  /** Ficha de la estación abierta; se pinta debajo de su fila. */
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="titulo-estaciones">
      <h2 id="titulo-estaciones">Estaciones</h2>
      <ul className="lista">
        {estaciones.map((e) => (
          <li key={e.id} className="estacion" aria-labelledby={`estacion-${e.id}`}>
            <div className="estacion-fila">
              <h3 id={`estacion-${e.id}`}>{e.nombre}</h3>
              <span>{bicis(e.bicisDisponibles)}</span>
              <span>{patinetes(e.patinetesDisponibles)}</span>
              <span>Docks libres {e.docksLibres}</span>
              <span className={`semaforo semaforo-${e.semaforo}`}>{e.semaforo}</span>
              <button type="button" aria-expanded={fichaAbierta === e.id} onClick={() => onVer(e.id)}>
                Ver
              </button>
            </div>
            {fichaAbierta === e.id && children}
          </li>
        ))}
      </ul>
    </section>
  );
}
