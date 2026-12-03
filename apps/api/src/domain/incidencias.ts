export const TIPOS_INCIDENCIA = ['FRENOS', 'PINCHAZO', 'BATERIA', 'LUCES', 'CADENA', 'OTRO'] as const;
export type TipoIncidencia = (typeof TIPOS_INCIDENCIA)[number];
export type GravedadIncidencia = 'GRAVE' | 'LEVE';
export type EstadoIncidencia = 'ABIERTA' | 'EN_REPARACION' | 'RESUELTA';

export const LIMITE_DIARIO = 5;
export const DESCRIPCION_MIN = 5;
export const DESCRIPCION_MAX = 200;

export interface Incidencia {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  tipo: TipoIncidencia;
  gravedad: GravedadIncidencia;
  descripcion: string;
  estado: EstadoIncidencia;
  creadaEn: string;
  resueltaEn: string | null;
}

export type CodigoRechazoReporte =
  | 'PETICION_INVALIDA'
  | 'DESCRIPCION_INVALIDA'
  | 'TIPO_NO_APLICABLE'
  | 'INCIDENCIA_DUPLICADA'
  | 'LIMITE_INCIDENCIAS';

/** FRENOS y PINCHAZO son graves; el resto, leves. */
export function gravedadDeTipo(tipo: TipoIncidencia): GravedadIncidencia {
  return tipo === 'FRENOS' || tipo === 'PINCHAZO' ? 'GRAVE' : 'LEVE';
}

export function esTipoIncidencia(valor: unknown): valor is TipoIncidencia {
  return typeof valor === 'string' && (TIPOS_INCIDENCIA as readonly string[]).includes(valor);
}

/** Descripción recortada de 5 a 200 caracteres (un emoji cuenta como uno); undefined si no es válida. */
export function validarDescripcion(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined;
  const texto = valor.trim();
  const n = [...texto].length;
  return n >= DESCRIPCION_MIN && n <= DESCRIPCION_MAX ? texto : undefined;
}

export interface EntradaReporte {
  /** Cuerpo de la petición tal como llega (puede ser cualquier cosa). */
  cuerpo: unknown;
  vehiculoTipo: 'BICI' | 'PATINETE';
  /** El usuario ya tiene una incidencia ABIERTA/EN_REPARACION del mismo tipo sobre el vehículo. */
  duplicada: boolean;
  /** Incidencias creadas hoy (Europe/Madrid) por el usuario, de cualquier estado. */
  reportadasHoy: number;
}

export type ResultadoReporte =
  | { ok: true; tipo: TipoIncidencia; gravedad: GravedadIncidencia; descripcion: string }
  | { ok: false; code: CodigoRechazoReporte };

/** Orden: petición, descripción, tipo aplicable, duplicada, límite. */
export function validarReporte(e: EntradaReporte): ResultadoReporte {
  const c = e.cuerpo;
  if (typeof c !== 'object' || c === null || Array.isArray(c)) return { ok: false, code: 'PETICION_INVALIDA' };
  const { tipo, descripcion } = c as { tipo?: unknown; descripcion?: unknown };
  if (!esTipoIncidencia(tipo)) return { ok: false, code: 'PETICION_INVALIDA' };
  const texto = validarDescripcion(descripcion);
  if (texto === undefined) return { ok: false, code: 'DESCRIPCION_INVALIDA' };
  if (tipo === 'BATERIA' && e.vehiculoTipo !== 'PATINETE') return { ok: false, code: 'TIPO_NO_APLICABLE' };
  if (e.duplicada) return { ok: false, code: 'INCIDENCIA_DUPLICADA' };
  if (e.reportadasHoy >= LIMITE_DIARIO) return { ok: false, code: 'LIMITE_INCIDENCIAS' };
  return { ok: true, tipo, gravedad: gravedadDeTipo(tipo), descripcion: texto };
}

/** `INC-NNNN` siguiente al máximo existente. */
export function siguienteIdIncidencia(ids: string[]): string {
  const max = ids.reduce((m, id) => {
    const n = /^INC-(\d+)$/.exec(id);
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return `INC-${String(max + 1).padStart(4, '0')}`;
}

/** Al devolver: AVERIADO si el vehículo tiene alguna incidencia GRAVE sin resolver; si no, DISPONIBLE. */
export function estadoAlDevolver(incidencias: Pick<Incidencia, 'gravedad' | 'estado'>[]): 'AVERIADO' | 'DISPONIBLE' {
  return incidencias.some((i) => i.gravedad === 'GRAVE' && i.estado !== 'RESUELTA') ? 'AVERIADO' : 'DISPONIBLE';
}

/** R7: el titular reportó una GRAVE sobre ese vehículo en o después del inicio del préstamo. */
export function sinCobroPorAveria(
  prestamo: { usuarioId: string; vehiculoId: string; inicio: string },
  incidencias: Pick<Incidencia, 'usuarioId' | 'vehiculoId' | 'gravedad' | 'creadaEn'>[],
): boolean {
  const inicio = new Date(prestamo.inicio).getTime();
  return incidencias.some(
    (i) =>
      i.gravedad === 'GRAVE' &&
      i.usuarioId === prestamo.usuarioId &&
      i.vehiculoId === prestamo.vehiculoId &&
      new Date(i.creadaEn).getTime() >= inicio,
  );
}
