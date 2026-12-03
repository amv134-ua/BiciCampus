import { docksLibres, type Estacion, type VehiculoEnEstacion } from './estaciones.js';
import type { Rol } from './usuarios.js';

export type CodigoRechazoRecogida =
  | 'ROL_NO_AUTORIZADO'
  | 'VEHICULO_NO_DISPONIBLE'
  | 'ESTACION_NO_OPERATIVA'
  | 'ESTACION_LLENA';

export type ResultadoRecogida = { ok: true } | { ok: false; code: CodigoRechazoRecogida };

export interface EntradaRecogida {
  rol: Rol | undefined;
  vehiculo: Pick<VehiculoEnEstacion, 'estado'>;
  /** Estación de destino; undefined si no existe. */
  estacion: Estacion | undefined;
  presentes: number;
}

/** Regla pura (US-9): devuelve el primer fallo en el orden ROL, VEHICULO, ESTACION_NO_OPERATIVA, ESTACION_LLENA. */
export function validarRecogida(e: EntradaRecogida): ResultadoRecogida {
  if (e.rol !== 'OPERARIO') return { ok: false, code: 'ROL_NO_AUTORIZADO' };
  if (e.vehiculo.estado !== 'FUERA_DE_ESTACION') return { ok: false, code: 'VEHICULO_NO_DISPONIBLE' };
  if (!e.estacion || !e.estacion.activa) return { ok: false, code: 'ESTACION_NO_OPERATIVA' };
  if (docksLibres(e.estacion.capacidad, e.presentes) < 1) return { ok: false, code: 'ESTACION_LLENA' };
  return { ok: true };
}
