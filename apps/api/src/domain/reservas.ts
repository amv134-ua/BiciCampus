import type { EstadoVehiculo, TipoVehiculo } from './estaciones.js';

export const MINUTOS_RESERVA = 10;
export const BATERIA_MINIMA_RESERVA = 20;

import { dentroDeHorario } from './horario.js';

export type CodigoRechazoReserva =
  | 'FUERA_DE_SERVICIO'
  | 'VEHICULO_NO_DISPONIBLE'
  | 'USUARIO_BLOQUEADO'
  | 'PRESTAMO_ACTIVO'
  | 'BATERIA_INSUFICIENTE'
  | 'RESERVA_CADUCADA';

export interface Reserva {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  creadaEn: string;
  expiraEn: string;
  estado: 'ACTIVA' | 'CONSUMIDA' | 'CADUCADA' | 'CANCELADA';
}

export interface ContextoReserva {
  vehiculo: { tipo: TipoVehiculo; estado: EstadoVehiculo; bateria: number | null };
  /** El usuario ya tiene una reserva vigente o un préstamo en curso. */
  usuarioOcupado: boolean;
  /** R3: el usuario está bloqueado en `ahora` (por defecto, no). */
  usuarioBloqueado?: boolean;
  /**
   * Solo al desbloquear: la última reserva del usuario sobre este vehículo (si la hay) y si el
   * vehículo ha tenido un préstamo iniciado después de ella. Si falta, R6 no se evalúa.
   */
  reservaPropia?: { estado: Reserva['estado']; creadaEn: string; expiraEn: string } | null;
  prestamoPosterior?: boolean;
  /** Desbloquear admite `RESERVADO` con reserva propia (R2). */
  alDesbloquear?: boolean;
}

type Regla = (c: ContextoReserva, ahora: Date) => CodigoRechazoReserva | null;

// Orden de validación: R1, R2, R3, R4, R5, R6.
const REGLAS: readonly Regla[] = [
  (_c, ahora) => (dentroDeHorario(ahora) ? null : 'FUERA_DE_SERVICIO'), // R1
  (c) =>
    c.vehiculo.estado === 'DISPONIBLE' ||
    (c.alDesbloquear && c.vehiculo.estado === 'RESERVADO' && c.reservaPropia?.estado === 'ACTIVA')
      ? null
      : 'VEHICULO_NO_DISPONIBLE', // R2
  (c) => (c.usuarioBloqueado ? 'USUARIO_BLOQUEADO' : null), // R3
  (c) => (c.usuarioOcupado ? 'PRESTAMO_ACTIVO' : null), // R4
  (c) =>
    c.vehiculo.tipo === 'PATINETE' && (c.vehiculo.bateria ?? 0) < BATERIA_MINIMA_RESERVA
      ? 'BATERIA_INSUFICIENTE'
      : null, // R5
  (c, ahora) =>
    c.reservaPropia && !c.prestamoPosterior && reservaCaducada(c.reservaPropia, ahora) ? 'RESERVA_CADUCADA' : null, // R6
];

/** Reserva caducada: `CADUCADA`, o `ACTIVA` con expiraEn <= ahora. */
export function reservaCaducada(r: { estado: string; expiraEn: string }, ahora: Date): boolean {
  return r.estado === 'CADUCADA' || (r.estado === 'ACTIVA' && ahora.getTime() >= new Date(r.expiraEn).getTime());
}

/** Devuelve el primer fallo según el orden de reglas. */
export function validarReserva(
  contexto: ContextoReserva,
  ahora: Date,
): { ok: true } | { ok: false; code: CodigoRechazoReserva } {
  for (const regla of REGLAS) {
    const code = regla(contexto, ahora);
    if (code) return { ok: false, code };
  }
  return { ok: true };
}

/** Desbloqueo: R1 → R6; R2 admite el vehículo `RESERVADO` por el propio usuario. */
export function validarDesbloqueo(
  contexto: ContextoReserva,
  ahora: Date,
): { ok: true } | { ok: false; code: CodigoRechazoReserva } {
  return validarReserva({ ...contexto, alDesbloquear: true }, ahora);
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
