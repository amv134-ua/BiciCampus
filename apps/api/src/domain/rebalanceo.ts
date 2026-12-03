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

/** RETIRAR si 10 × docksLibres < capacidad (aritmética entera). cantidad = ⌈capacidad ÷ 4⌉ − docksLibres. */
export function evaluarRetirada(entrada: { capacidad: number; docksLibres: number }): EvaluacionReposicion | null {
  const { capacidad, docksLibres } = entrada;
  if (10 * docksLibres >= capacidad) return null;
  return {
    cantidad: Math.floor((capacidad + 3) / 4) - docksLibres,
    prioridad: docksLibres === 0 ? 'ALTA' : 'MEDIA',
  };
}

/** RECOGER: vehículos FUERA_DE_ESTACION. */
export function vehiculosARecoger<T extends { estado: string }>(vehiculos: T[]): T[] {
  return vehiculos.filter((v) => v.estado === 'FUERA_DE_ESTACION');
}

/** RECARGAR: patinetes DISPONIBLE en estación con batería < 20 % (la batería nula no es baja). */
export function patinetesARecargar<
  T extends { tipo: string; estado: string; estacionId: string | null; bateria: number | null },
>(vehiculos: T[]): T[] {
  return vehiculos.filter(
    (v) =>
      v.tipo === 'PATINETE' &&
      v.estado === 'DISPONIBLE' &&
      v.estacionId !== null &&
      v.bateria !== null &&
      v.bateria < 20,
  );
}

export interface TareaAbierta {
  tipo: string;
  estacionId: string | null;
  vehiculoId: string | null;
  estado: string;
}

/** Idempotencia (US-14): hay una tarea PENDIENTE o ASIGNADA del mismo tipo para la misma estación o el mismo vehículo. */
export function hayTareaAbierta(
  tareas: TareaAbierta[],
  buscada: { tipo: string; estacionId?: string; vehiculoId?: string },
): boolean {
  if (buscada.estacionId === undefined && buscada.vehiculoId === undefined) return false;
  return tareas.some(
    (t) =>
      (t.estado === 'PENDIENTE' || t.estado === 'ASIGNADA') &&
      t.tipo === buscada.tipo &&
      ((buscada.estacionId !== undefined && t.estacionId === buscada.estacionId) ||
        (buscada.vehiculoId !== undefined && t.vehiculoId === buscada.vehiculoId)),
  );
}

export function siguienteIdTarea(ids: string[]): string {
  const max = ids.reduce((m, id) => {
    const n = /^TA-(\d+)$/.exec(id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return `TA-${String(max + 1).padStart(4, '0')}`;
}
