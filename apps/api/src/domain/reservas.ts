import type { EstadoVehiculo, TipoVehiculo } from './estaciones.js';

export const MINUTOS_RESERVA = 10;
export const BATERIA_MINIMA_RESERVA = 20;

export type CodigoRechazoReserva = 'VEHICULO_NO_DISPONIBLE' | 'PRESTAMO_ACTIVO' | 'BATERIA_INSUFICIENTE';

export interface Reserva {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  creadaEn: string;
  expiraEn: string;
  estado: 'ACTIVA' | 'CONSUMIDA' | 'CADUCADA';
}

export interface ContextoReserva {
  vehiculo: { tipo: TipoVehiculo; estado: EstadoVehiculo; bateria: number | null };
  /** El usuario ya tiene una reserva vigente o un préstamo en curso. */
  usuarioOcupado: boolean;
}

type Regla = (c: ContextoReserva) => CodigoRechazoReserva | null;

// Orden de validación: R2, R4, R5 (US-24 insertará R1 y R3 delante).
const REGLAS: readonly Regla[] = [
  (c) => (c.vehiculo.estado === 'DISPONIBLE' ? null : 'VEHICULO_NO_DISPONIBLE'), // R2
  (c) => (c.usuarioOcupado ? 'PRESTAMO_ACTIVO' : null), // R4
  (c) =>
    c.vehiculo.tipo === 'PATINETE' && (c.vehiculo.bateria ?? 0) < BATERIA_MINIMA_RESERVA
      ? 'BATERIA_INSUFICIENTE'
      : null, // R5
];

/** Devuelve el primer fallo según el orden de reglas. `ahora` se reserva para reglas temporales futuras. */
export function validarReserva(
  contexto: ContextoReserva,
  _ahora: Date,
): { ok: true } | { ok: false; code: CodigoRechazoReserva } {
  for (const regla of REGLAS) {
    const code = regla(contexto);
    if (code) return { ok: false, code };
  }
  return { ok: true };
}

/** Desbloqueo directo: mismas reglas y orden que la reserva (R2 → R4 → R5). */
export function validarDesbloqueo(
  contexto: ContextoReserva,
  ahora: Date,
): { ok: true } | { ok: false; code: CodigoRechazoReserva } {
  return validarReserva(contexto, ahora);
}

/** Una reserva ACTIVA está vigente mientras ahora < expiraEn. */
export function reservaVigente(r: { estado: string; expiraEn: string }, ahora: Date): boolean {
  return r.estado === 'ACTIVA' && ahora.getTime() < new Date(r.expiraEn).getTime();
}

export function nuevaReserva(vehiculoId: string, usuarioId: string, ahora: Date): Omit<Reserva, 'id'> {
  return {
    vehiculoId,
    usuarioId,
    creadaEn: ahora.toISOString(),
    expiraEn: new Date(ahora.getTime() + MINUTOS_RESERVA * 60_000).toISOString(),
    estado: 'ACTIVA',
  };
}

/** Siguiente id `RES-NNNN` a partir de los existentes. */
export function siguienteIdReserva(ids: string[]): string {
  const max = ids.reduce((m, id) => {
    const n = /^RES-(\d+)$/.exec(id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return `RES-${String(max + 1).padStart(4, '0')}`;
}
