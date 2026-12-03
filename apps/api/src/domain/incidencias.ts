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

/** Ciclo de vida: solo ABIERTA→EN_REPARACION y EN_REPARACION→RESUELTA (repetir el estado no es avance). */
export function transicionValida(actual: EstadoIncidencia, nuevo: EstadoIncidencia): boolean {
  return (
    (actual === 'ABIERTA' && nuevo === 'EN_REPARACION') || (actual === 'EN_REPARACION' && nuevo === 'RESUELTA')
  );
}

/** Cola: GRAVE antes que LEVE, después `creadaEn` ascendente (por instante) y por último id ascendente. */
export function ordenarCola<T extends Pick<Incidencia, 'id' | 'gravedad' | 'creadaEn'>>(incidencias: T[]): T[] {
  const peso = (g: GravedadIncidencia) => (g === 'GRAVE' ? 0 : 1);
  return [...incidencias].sort((a, b) => {
    const dg = peso(a.gravedad) - peso(b.gravedad);
    if (dg !== 0) return dg;
    const dt = new Date(a.creadaEn).getTime() - new Date(b.creadaEn).getTime();
    if (dt !== 0) return dt;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export interface EntradaEfectoResolver {
  vehiculo: { estado: string; estacionId: string | null; zonaId: string | null; tipo: 'BICI' | 'PATINETE' };
  /** Incidencias del vehículo con el estado previo a resolver. */
  incidenciasDelVehiculo: Pick<Incidencia, 'id' | 'gravedad' | 'estado'>[];
  /** La incidencia que se resuelve. */
  resuelta: Pick<Incidencia, 'id' | 'tipo'>;
}

export interface EfectoResolver {
  /** Nuevo estado del vehículo (undefined: no cambia). */
  estadoVehiculo: 'DISPONIBLE' | 'FUERA_DE_ESTACION' | undefined;
  /** Batería a fijar (undefined: no cambia). */
  bateria: 100 | undefined;
}

/** R11: efecto de resolver una incidencia sobre el vehículo y su batería. */
export function efectoDeResolver(e: EntradaEfectoResolver): EfectoResolver {
  const quedanGraves = e.incidenciasDelVehiculo.some(
    (i) => i.id !== e.resuelta.id && i.gravedad === 'GRAVE' && i.estado !== 'RESUELTA',
  );
  let estadoVehiculo: EfectoResolver['estadoVehiculo'];
  if (e.vehiculo.estado === 'AVERIADO' && !quedanGraves) {
    if (e.vehiculo.estacionId !== null) estadoVehiculo = 'DISPONIBLE';
    else if (e.vehiculo.zonaId !== null) estadoVehiculo = 'FUERA_DE_ESTACION';
  }
  const bateria = e.resuelta.tipo === 'BATERIA' && e.vehiculo.tipo === 'PATINETE' ? 100 : undefined;
  return { estadoVehiculo, bateria };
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
