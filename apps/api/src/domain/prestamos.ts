import type { TipoBono } from './tarifas.js';

export interface Prestamo {
  id: string;
  codigo: string;
  vehiculoId: string;
  usuarioId: string;
  estacionOrigenId: string;
  estacionDestinoId: string | null;
  zonaDestinoId: string | null;
  inicio: string;
  fin: string | null;
  minutos: number | null;
  estado: 'EN_CURSO' | 'FINALIZADO';
  excedido: boolean;
  /** Tarifa tras bono y tope, sin recargo (céntimos). Nulo hasta finalizar. */
  importeCent: number | null;
  /** Suma de recargos (céntimos). Nulo hasta finalizar. */
  recargoCent: number | null;
  /** `importeCent` + `recargoCent`, calculado al serializar. Nulo si está en curso. */
  totalCent: number | null;
  bonoAplicado: TipoBono | null;
}

/** Datos de un préstamo recién desbloqueado, aún sin id (lo asigna el repositorio). */
export type NuevoPrestamo = Omit<Prestamo, 'id'>;

/** Préstamo EN_CURSO que empieza en `ahora` desde la estación del vehículo. */
export function nuevoPrestamo(
  vehiculo: { id: string; estacionId: string },
  usuarioId: string,
  ahora: Date,
  codigo: string,
): NuevoPrestamo {
  return {
    codigo,
    vehiculoId: vehiculo.id,
    usuarioId,
    estacionOrigenId: vehiculo.estacionId,
    estacionDestinoId: null,
    zonaDestinoId: null,
    inicio: ahora.toISOString(),
    fin: null,
    minutos: null,
    estado: 'EN_CURSO',
    excedido: false,
    importeCent: null,
    recargoCent: null,
    totalCent: null,
    bonoAplicado: null,
  };
}

/** Siguiente id `PR-NNNN` a partir de los existentes. */
export function siguienteIdPrestamo(ids: string[]): string {
  const max = ids.reduce((m, id) => {
    const n = /^PR-(\d+)$/.exec(id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return `PR-${String(max + 1).padStart(4, '0')}`;
}

/** Minutos de uso desde `inicio` hasta `ahora`, redondeados hacia arriba. */
export function minutosDeUso(inicio: string, ahora: Date): number {
  return Math.ceil((ahora.getTime() - new Date(inicio).getTime()) / 60_000);
}

/** Un préstamo es excedido si dura más de 4 horas (240 minutos). */
export function esExcedido(minutos: number): boolean {
  return minutos > 240;
}

/** Préstamo finalizado en una estación: `fin` = `ahora`, minutos redondeados hacia arriba. */
export function finalizarPrestamo(prestamo: Prestamo, estacionId: string, ahora: Date): Prestamo {
  const minutos = minutosDeUso(prestamo.inicio, ahora);
  return {
    ...prestamo,
    excedido: esExcedido(minutos),
    estado: 'FINALIZADO',
    fin: ahora.toISOString(),
    estacionDestinoId: estacionId,
    zonaDestinoId: null,
    minutos,
  };
}

/** Préstamo finalizado en una zona libre: `zonaDestinoId` con valor y estación de destino nula. */
export function finalizarPrestamoEnZona(prestamo: Prestamo, zonaId: string, ahora: Date): Prestamo {
  return { ...finalizarPrestamo(prestamo, '', ahora), estacionDestinoId: null, zonaDestinoId: zonaId };
}
