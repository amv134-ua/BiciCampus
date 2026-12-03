import { esExcedido, minutosDeUso } from './prestamos.js';

/** Préstamos `EN_CURSO` sin marcar cuya duración (redondeada hacia arriba) supera 240 minutos. */
export function prestamosAExceder<T extends { estado: string; excedido: boolean; inicio: string }>(
  prestamos: T[],
  ahora: Date,
): T[] {
  return prestamos.filter((p) => p.estado === 'EN_CURSO' && !p.excedido && esExcedido(minutosDeUso(p.inicio, ahora)));
}

/** Reservas `ACTIVA` con `expiraEn <= ahora`: las que el mantenimiento debe caducar. */
export function reservasACaducar<T extends { estado: string; expiraEn: string }>(reservas: T[], ahora: Date): T[] {
  return reservas.filter((r) => r.estado === 'ACTIVA' && new Date(r.expiraEn).getTime() <= ahora.getTime());
}
