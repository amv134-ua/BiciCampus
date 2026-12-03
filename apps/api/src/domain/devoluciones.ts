import { docksLibres, type Estacion } from './estaciones.js';
import type { Prestamo } from './prestamos.js';
import type { Zona } from './zonas.js';

export type CodigoRechazoDevolucion =
  | 'NO_ES_TITULAR'
  | 'PRESTAMO_NO_EN_CURSO'
  | 'DEVOLUCION_LIBRE_NO_PERMITIDA'
  | 'ZONA_NO_ENCONTRADA'
  | 'ZONA_PROHIBIDA'
  | 'ESTACION_NO_OPERATIVA'
  | 'ESTACION_LLENA';

export interface EntradaDevolucion {
  prestamo: Pick<Prestamo, 'usuarioId' | 'estado'>;
  usuarioId: string;
  /** Destino de la devolución. */
  destino: 'ESTACION' | 'ZONA';
  /** Tipo del vehículo; solo un patinete puede devolverse en zona. */
  tipoVehiculo: 'BICI' | 'PATINETE';
  /** undefined = la estación no existe (se trata como no operativa). */
  estacion: Estacion | undefined;
  /** Solo con destino zona; undefined = la zona no existe. */
  zona?: Zona | undefined;
  /** Número de vehículos presentes (que ocupan dock) en la estación. */
  presentes: number;
}

export type ResultadoValidacionDevolucion = { ok: true } | { ok: false; code: CodigoRechazoDevolucion };

/** E2 R11: un patinete pierde ⌊minutos/3⌋ puntos de batería (mínimo 0); una bici no cambia. */
export function bateriaTrasViaje(
  tipo: 'BICI' | 'PATINETE',
  bateria: number | null,
  minutos: number,
): number | null {
  if (tipo !== 'PATINETE' || bateria === null) return bateria;
  return Math.max(0, bateria - Math.floor(minutos / 3));
}

/** Primer fallo en el orden: titular, préstamo en curso, tipo (zona), zona inexistente, zona prohibida, estación operativa, dock libre. */
export function validarDevolucion(e: EntradaDevolucion): ResultadoValidacionDevolucion {
  if (e.prestamo.usuarioId !== e.usuarioId) return { ok: false, code: 'NO_ES_TITULAR' };
  if (e.prestamo.estado !== 'EN_CURSO') return { ok: false, code: 'PRESTAMO_NO_EN_CURSO' };
  if (e.destino === 'ZONA') {
    if (e.tipoVehiculo !== 'PATINETE') return { ok: false, code: 'DEVOLUCION_LIBRE_NO_PERMITIDA' };
    if (!e.zona) return { ok: false, code: 'ZONA_NO_ENCONTRADA' };
    if (e.zona.tipo === 'PROHIBIDA') return { ok: false, code: 'ZONA_PROHIBIDA' };
    return { ok: true };
  }
  if (!e.estacion || !e.estacion.activa) return { ok: false, code: 'ESTACION_NO_OPERATIVA' };
  if (docksLibres(e.estacion.capacidad, e.presentes) <= 0) return { ok: false, code: 'ESTACION_LLENA' };
  return { ok: true };
}
