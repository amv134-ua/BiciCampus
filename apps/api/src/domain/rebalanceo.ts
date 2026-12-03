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

const RANGO_PRIORIDAD: Record<string, number> = { ALTA: 0, MEDIA: 1, BAJA: 2 };

/** Estados válidos del filtro de la cola de tareas (US-16). */
export const ESTADOS_TAREA = ['PENDIENTE', 'ASIGNADA', 'HECHA', 'CANCELADA'] as const;
export type EstadoTarea = (typeof ESTADOS_TAREA)[number];

export function estadoTareaValido(valor: unknown): valor is EstadoTarea {
  return typeof valor === 'string' && (ESTADOS_TAREA as readonly string[]).includes(valor);
}

/** Orden de la cola (US-16): prioridad, instante de creadaEn (parseado) y, en el empate, el id. No muta la entrada. */
export function ordenarTareas<T extends { id: string; prioridad: string; creadaEn: string }>(tareas: T[]): T[] {
  return [...tareas].sort((a, b) => {
    const p = (RANGO_PRIORIDAD[a.prioridad] ?? 99) - (RANGO_PRIORIDAD[b.prioridad] ?? 99);
    if (p !== 0) return p;
    const t = Date.parse(a.creadaEn) - Date.parse(b.creadaEn);
    if (t !== 0) return t;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export const CUPO_ASIGNADAS = 3;

export type ResultadoToma = { ok: true } | { ok: false; code: 'TAREA_NO_ENCONTRADA' | 'TAREA_NO_PENDIENTE' | 'CUPO_OPERARIO' };

/** Tomar una tarea (US-17): existe → PENDIENTE → cupo de 3 ASIGNADA del operario. */
export function validarToma(tarea: { estado: string } | undefined | null, asignadasDelOperario: number): ResultadoToma {
  if (!tarea) return { ok: false, code: 'TAREA_NO_ENCONTRADA' };
  if (tarea.estado !== 'PENDIENTE') return { ok: false, code: 'TAREA_NO_PENDIENTE' };
  if (asignadasDelOperario >= CUPO_ASIGNADAS) return { ok: false, code: 'CUPO_OPERARIO' };
  return { ok: true };
}

export type CodigoCompletarTarea = 'TAREA_NO_ENCONTRADA' | 'TAREA_NO_ASIGNADA' | 'NO_ES_TITULAR';

/** Completar una tarea (US-18): existe → ASIGNADA → titular. */
export function validarCompletarTarea(
  tarea: { estado: string; asignadaA: string | null } | undefined | null,
  usuarioId: string,
): { ok: true } | { ok: false; code: CodigoCompletarTarea } {
  if (!tarea) return { ok: false, code: 'TAREA_NO_ENCONTRADA' };
  if (tarea.estado !== 'ASIGNADA') return { ok: false, code: 'TAREA_NO_ASIGNADA' };
  if (tarea.asignadaA !== usuarioId) return { ok: false, code: 'NO_ES_TITULAR' };
  return { ok: true };
}

export type CodigoMovimiento =
  | 'PETICION_INVALIDA'
  | 'VEHICULOS_INSUFICIENTES'
  | 'VEHICULO_NO_DISPONIBLE'
  | 'ESTACION_NO_OPERATIVA'
  | 'ESTACION_LLENA';

export interface EntradaMovimiento {
  tipo: 'REPONER' | 'RETIRAR';
  /** Estación de la tarea. */
  estacionTareaId: string;
  /** El origen (REPONER) o el destino (RETIRAR) indicado en el cuerpo. */
  otraEstacionId: string;
  vehiculoIds: string[];
  /** Los vehículos encontrados por id (los que no existen no aparecen). */
  vehiculos: { id: string; estado: string; estacionId: string | null }[];
  /** Estación que recibe los vehículos; undefined si no existe. */
  destino: { capacidad: number; activa: boolean } | undefined;
  /** Vehículos presentes (ocupan dock) en el destino. */
  presentesDestino: number;
}

/** Mover vehículos (US-18, US-19): petición → lista vacía → vehículos → destino operativo → docks. */
export function validarMovimiento(e: EntradaMovimiento): { ok: true } | { ok: false; code: CodigoMovimiento } {
  if (new Set(e.vehiculoIds).size !== e.vehiculoIds.length || e.otraEstacionId === e.estacionTareaId) {
    return { ok: false, code: 'PETICION_INVALIDA' };
  }
  if (e.vehiculoIds.length === 0) return { ok: false, code: 'VEHICULOS_INSUFICIENTES' };
  const origenId = e.tipo === 'REPONER' ? e.otraEstacionId : e.estacionTareaId;
  for (const id of e.vehiculoIds) {
    const v = e.vehiculos.find((x) => x.id === id);
    if (!v || v.estado !== 'DISPONIBLE' || v.estacionId !== origenId) return { ok: false, code: 'VEHICULO_NO_DISPONIBLE' };
  }
  if (!e.destino || (e.tipo === 'RETIRAR' && !e.destino.activa)) return { ok: false, code: 'ESTACION_NO_OPERATIVA' };
  if (e.presentesDestino + e.vehiculoIds.length > e.destino.capacidad) return { ok: false, code: 'ESTACION_LLENA' };
  return { ok: true };
}

/** RECARGAR (US-20): el patinete debe estar DISPONIBLE en una estación. */
export function validarRecarga(
  vehiculo: { tipo: string; estado: string; estacionId: string | null } | undefined,
): { ok: true } | { ok: false; code: 'VEHICULO_NO_DISPONIBLE' } {
  if (!vehiculo || vehiculo.tipo !== 'PATINETE' || vehiculo.estado !== 'DISPONIBLE' || vehiculo.estacionId === null) {
    return { ok: false, code: 'VEHICULO_NO_DISPONIBLE' };
  }
  return { ok: true };
}

export interface ContextoVigencia {
  /** Datos de la estación de la tarea (REPONER y RETIRAR). */
  estacion?: { capacidad: number; reservables: number; docksLibres: number };
  /** Vehículo de la tarea (RECOGER y RECARGAR); undefined si ya no existe. */
  vehiculo?: { tipo: string; estado: string; estacionId: string | null; bateria: number | null };
}

/** US-21: una tarea sigue vigente si se cumple la misma condición que la crea (se reutilizan las reglas de creación). */
export function tareaVigente(tarea: { tipo: string }, contexto: ContextoVigencia): boolean {
  switch (tarea.tipo) {
    case 'REPONER':
      return !!contexto.estacion && evaluarReposicion(contexto.estacion) !== null;
    case 'RETIRAR':
      return !!contexto.estacion && evaluarRetirada(contexto.estacion) !== null;
    case 'RECOGER':
      return !!contexto.vehiculo && vehiculosARecoger([contexto.vehiculo]).length === 1;
    case 'RECARGAR':
      return !!contexto.vehiculo && patinetesARecargar([contexto.vehiculo]).length === 1;
    default:
      return true;
  }
}
