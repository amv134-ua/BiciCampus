import { representarVehiculo, vehiculosPresentes, type VehiculoConBateria } from './estaciones.js';

export type PrioridadTarea = 'ALTA' | 'MEDIA' | 'BAJA';

export interface EvaluacionReposicion {
  cantidad: number;
  prioridad: PrioridadTarea;
}

/** Vehículos DISPONIBLE presentes en la estación y reservables (E1 R6: un patinete con batería < 20 % no cuenta). */
export function reservablesDe(estacionId: string, vehiculos: VehiculoConBateria[]): number {
  return vehiculosPresentes(estacionId, vehiculos).filter((v) => representarVehiculo(v).reservable).length;
}

/** REPONER si 4 × reservables < capacidad (aritmética entera). cantidad = ⌈capacidad ÷ 2⌉ − reservables. */
export function evaluarReposicion(entrada: { capacidad: number; reservables: number }): EvaluacionReposicion | null {
  const { capacidad, reservables } = entrada;
  if (4 * reservables >= capacidad) return null;
  return {
    cantidad: Math.floor((capacidad + 1) / 2) - reservables,
    prioridad: reservables === 0 ? 'ALTA' : 'MEDIA',
  };
}

export function siguienteIdTarea(ids: string[]): string {
  const max = ids.reduce((m, id) => {
    const n = /^TA-(\d+)$/.exec(id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return `TA-${String(max + 1).padStart(4, '0')}`;
}
