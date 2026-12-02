import { representarVehiculo } from './estaciones.js';
import type { EstadoVehiculo, TipoVehiculo, VehiculoConBateria, VehiculoRepresentado } from './estaciones.js';

export interface Filtros {
  tipo?: TipoVehiculo;
  estacionId?: string;
  soloDisponibles?: boolean;
  bateriaMin?: number;
  estado?: EstadoVehiculo;
}

export interface VehiculoBusqueda extends VehiculoRepresentado {
  estacionId: string | null;
  zonaId: string | null;
  zonaNombre: string | null;
}

/** Búsqueda con filtros combinados con Y, ordenada por id. Función pura. */
export function buscarVehiculos(vehiculos: VehiculoConBateria[], filtros: Filtros): VehiculoBusqueda[] {
  return vehiculos
    .filter((v) => {
      if (filtros.tipo !== undefined && v.tipo !== filtros.tipo) return false;
      if (filtros.estacionId !== undefined && v.estacionId !== filtros.estacionId) return false;
      if (filtros.soloDisponibles === true && v.estado !== 'DISPONIBLE') return false;
      if (filtros.estado !== undefined && v.estado !== filtros.estado) return false;
      if (filtros.bateriaMin !== undefined) {
        if (v.tipo !== 'PATINETE' || v.bateria === null || v.bateria < filtros.bateriaMin) return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((v) => {
      const fuera = v.estado === 'FUERA_DE_ESTACION';
      return {
        ...representarVehiculo(v),
        estacionId: v.estacionId,
        zonaId: fuera ? (v.zonaId ?? null) : null,
        zonaNombre: fuera ? (v.zonaNombre ?? null) : null,
      };
    });
}
