/** Reservas `ACTIVA` con `expiraEn <= ahora`: las que el mantenimiento debe caducar. */
export function reservasACaducar<T extends { estado: string; expiraEn: string }>(reservas: T[], ahora: Date): T[] {
  return reservas.filter((r) => r.estado === 'ACTIVA' && new Date(r.expiraEn).getTime() <= ahora.getTime());
}
