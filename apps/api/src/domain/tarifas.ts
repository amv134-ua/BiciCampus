export type TipoBono = 'BASICO' | 'PLUS';
export type TipoVehiculoTarifa = 'BICI' | 'PATINETE';

export interface Bono {
  tipo: TipoBono;
  /** Primer día de vigencia (YYYY-MM-DD), incluido. */
  desde: string;
  /** Último día de vigencia (YYYY-MM-DD), incluido. */
  hasta: string;
}

const TOPE_DIARIO_CENT = 600;
const RECARGO_EXCESO_CENT = 500;

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Día natural (YYYY-MM-DD) de un instante en Europe/Madrid. */
export function diaMadrid(instante: Date): string {
  return formatoDia.format(instante);
}

/**
 * Importe del viaje en céntimos: tarifa estándar más ventaja del bono (sin tope ni recargo).
 * Bici: 30 min gratis (60 con bono) y 50 cent por bloque de 15 min o fracción.
 * Patinete: 50 cent + 15 cent/min; con PLUS, 50 % redondeado con .5 hacia arriba.
 */
export function importeBase(tipo: TipoVehiculoTarifa, minutos: number, bono: TipoBono | null): number {
  if (tipo === 'BICI') {
    const gratis = bono ? 60 : 30;
    return minutos <= gratis ? 0 : 50 * Math.ceil((minutos - gratis) / 15);
  }
  const estandar = 50 + 15 * minutos;
  return bono === 'PLUS' ? Math.round(estandar / 2) : estandar;
}

/** Limita el importe a lo que falte hasta el tope diario de 600 cent. */
export function aplicarTope(importeCent: number, yaPagadoHoyCent: number): number {
  return Math.max(0, Math.min(importeCent, TOPE_DIARIO_CENT - yaPagadoHoyCent));
}

/** Recargo por exceso de uso: 500 cent si el préstamo está excedido. */
export function recargoPorExceso(excedido: boolean): number {
  return excedido ? RECARGO_EXCESO_CENT : 0;
}

/** Bono vigente el día natural (Europe/Madrid) de `inicio`; con varios, gana el de `desde` más reciente. */
export function bonoVigente(bonos: Bono[], inicio: Date): Bono | null {
  const dia = diaMadrid(inicio);
  const vigentes = bonos.filter((b) => b.desde <= dia && dia <= b.hasta);
  if (vigentes.length === 0) return null;
  return vigentes.reduce((a, b) => (b.desde > a.desde ? b : a));
}

export interface EntradaTarifa {
  tipo: TipoVehiculoTarifa;
  minutos: number;
  excedido: boolean;
  inicio: Date;
  bonos: Bono[];
  /** Suma de `importeCent` de los préstamos devueltos hoy por el usuario. */
  yaPagadoHoyCent: number;
  /** Otros recargos que se suman al de exceso (p. ej. devolución en zona libre). */
  otrosRecargosCent?: number;
  /** R7: viaje sin cobro (avería grave del titular): importe y recargo a 0; `excedido` no se toca. */
  sinCobro?: boolean;
}

export interface ResultadoTarifa {
  importeCent: number;
  recargoCent: number;
  totalCent: number;
  bonoAplicado: TipoBono | null;
}

/** Orden de cálculo: tarifa -> bono -> tope -> recargos (el recargo no cuenta para el tope). */
export function calcularTarifa(e: EntradaTarifa): ResultadoTarifa {
  const bono = bonoVigente(e.bonos, e.inicio)?.tipo ?? null;
  if (e.sinCobro) return { importeCent: 0, recargoCent: 0, totalCent: 0, bonoAplicado: bono };
  const importeCent = aplicarTope(importeBase(e.tipo, e.minutos, bono), e.yaPagadoHoyCent);
  const recargoCent = recargoPorExceso(e.excedido) + (e.otrosRecargosCent ?? 0);
  return { importeCent, recargoCent, totalCent: importeCent + recargoCent, bonoAplicado: bono };
}
