import { representarVehiculo } from './estaciones.js';
import type { TipoVehiculo, VehiculoConBateria, VehiculoRepresentado } from './estaciones.js';

export interface Filtros {
  tipo?: TipoVehiculo;
  estacionId?: string;
  soloDisponibles?: boolean;
  bateriaMin?: number;
}

export interface VehiculoBusqueda extends VehiculoRepresentado {
  estacionId: string | null;
}

/** Búsqueda con filtros combinados con Y, ordenada por id. Función pura. */
export function buscarVehiculos(vehiculos: VehiculoConBateria[], filtros: Filtros): VehiculoBusqueda[] {
  return vehiculos
    .filter((v) => {
      if (filtros.tipo !== undefined && v.tipo !== filtros.tipo) return false;
      if (filtros.estacionId !== undefined && v.estacionId !== filtros.estacionId) return false;
      if (filtros.soloDisponibles === true && v.estado !== 'DISPONIBLE') return false;
      if (filtros.bateriaMin !== undefined) {
        if (v.tipo !== 'PATINETE' || v.bateria === null || v.bateria < filtros.bateriaMin) return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((v) => ({ ...representarVehiculo(v), estacionId: v.estacionId }));
}
