import { diaMadrid } from './tarifas.js';

/** Reglas del panel de flota (E4). Funciones puras; el reloj entra como parámetro. */

export interface VehiculoPanel {
  estado: string;
}

export interface PrestamoPanel {
  estado: 'EN_CURSO' | 'FINALIZADO' | string;
  inicio: string;
  fin: string | null;
  estacionOrigenId: string;
  importeCent: number | null;
  recargoCent: number | null;
}

export interface IncidenciaPanel {
  estado: string;
  gravedad: string;
}

export interface Disponibilidad {
  disponibles: number;
  operativos: number;
  pct: number;
}

export interface SalidasEstacion {
  estacionId: string;
  salidas: number;
}

export interface TareaPanel {
  estado: string;
  creadaEn: string;
  hechaEn: string | null;
}

const SIETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;
const MINUTO_MS = 60 * 1000;

/** Tareas PENDIENTE o ASIGNADA, de cualquier fecha. */
export function contarTareasAbiertas(tareas: readonly TareaPanel[]): number {
  return tareas.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'ASIGNADA').length;
}

/**
 * Media de hechaEn − creadaEn de las tareas HECHA con hechaEn estrictamente posterior a ahora − 168 h,
 * en minutos enteros (mitad hacia arriba, aritmética entera sobre la media). 0 si no hay ninguna.
 */
export function tiempoMedioResolucionMin(tareas: readonly TareaPanel[], ahora: Date): number {
  const desde = ahora.getTime() - SIETE_DIAS_MS;
  let suma = 0;
  let n = 0;
  for (const t of tareas) {
    if (t.estado !== 'HECHA' || t.hechaEn === null) continue;
    const fin = new Date(t.hechaEn).getTime();
    if (fin > desde) {
      suma += fin - new Date(t.creadaEn).getTime();
      n++;
    }
  }
  if (n === 0) return 0;
  return Math.floor((2 * suma + n * MINUTO_MS) / (2 * n * MINUTO_MS));
}

/** Disponibles ÷ operativos (total menos AVERIADO), en % con un decimal (mitad hacia arriba); 0 si no hay operativos. */
export function calcularDisponibilidad(vehiculos: readonly VehiculoPanel[]): Disponibilidad {
  const operativos = vehiculos.filter((v) => v.estado !== 'AVERIADO').length;
  const disponibles = vehiculos.filter((v) => v.estado === 'DISPONIBLE').length;
  const pct = operativos === 0 ? 0 : Math.round((disponibles * 1000) / operativos) / 10;
  return { disponibles, operativos, pct };
}

/** Préstamos (en curso o finalizados) cuyo inicio cae en el día `hoy` (YYYY-MM-DD, Europe/Madrid). */
export function contarViajesHoy(prestamos: readonly PrestamoPanel[], hoy: string): number {
  return prestamos.filter((p) => diaMadrid(new Date(p.inicio)) === hoy).length;
}

/** Importe + recargo de los préstamos FINALIZADOS cuyo fin cae en el día `hoy`. */
export function ingresosHoyCent(prestamos: readonly PrestamoPanel[], hoy: string): number {
  return prestamos
    .filter((p) => p.estado === 'FINALIZADO' && p.fin !== null && diaMadrid(new Date(p.fin)) === hoy)
    .reduce((t, p) => t + (p.importeCent ?? 0) + (p.recargoCent ?? 0), 0);
}

/** Incidencias ABIERTA y EN_REPARACION con desglose por gravedad. */
export function desgloseIncidencias(incidencias: readonly IncidenciaPanel[]): { total: number; graves: number; leves: number } {
  const abiertas = incidencias.filter((i) => i.estado === 'ABIERTA' || i.estado === 'EN_REPARACION');
  const graves = abiertas.filter((i) => i.gravedad === 'GRAVE').length;
  return { total: abiertas.length, graves, leves: abiertas.length - graves };
}

/** Top 3 de estaciones de origen en los últimos 7 días (ventana estrictamente posterior a ahora − 7 d). */
export function topSalidas(prestamos: readonly PrestamoPanel[], ahora: Date): SalidasEstacion[] {
  const desde = ahora.getTime() - SIETE_DIAS_MS;
  const cuenta = new Map<string, number>();
  for (const p of prestamos) {
    if (new Date(p.inicio).getTime() > desde) cuenta.set(p.estacionOrigenId, (cuenta.get(p.estacionOrigenId) ?? 0) + 1);
  }
  return [...cuenta.entries()]
    .map(([estacionId, salidas]) => ({ estacionId, salidas }))
    .sort((a, b) => b.salidas - a.salidas || (a.estacionId < b.estacionId ? -1 : a.estacionId > b.estacionId ? 1 : 0))
    .slice(0, 3);
}
