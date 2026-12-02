import { z } from 'zod';

export type TipoZona = 'LIBRE' | 'PROHIBIDA';

export interface Zona {
  id: string;
  nombre: string;
  tipo: TipoZona;
}

export interface AltaZona {
  nombre: string;
  tipo: TipoZona;
}

const esquemaAlta = z.object({
  nombre: z.string().trim().min(1),
  tipo: z.enum(['LIBRE', 'PROHIBIDA']),
});

export type ResultadoAlta = { ok: true; alta: AltaZona } | { ok: false; message: string };

/** Valida el cuerpo del alta; el nombre se devuelve recortado. */
export function validarAltaZona(cuerpo: unknown): ResultadoAlta {
  const r = esquemaAlta.safeParse(cuerpo);
  if (!r.success) {
    return {
      ok: false,
      message: 'Cuerpo inválido: "nombre" debe ser un texto no vacío y "tipo" debe ser LIBRE o PROHIBIDA.',
    };
  }
  return { ok: true, alta: r.data };
}

/** Número del sufijo de un id `Z-<n>`; NaN si no encaja. */
export function sufijoNumerico(id: string): number {
  const m = /^Z-(\d+)$/.exec(id);
  return m ? Number(m[1]) : NaN;
}

/** Id siguiente al mayor sufijo existente, con mínimo de dos cifras. */
export function siguienteIdZona(idsExistentes: string[]): string {
  const mayor = idsExistentes.map(sufijoNumerico).filter(Number.isFinite).reduce((a, b) => Math.max(a, b), 0);
  return `Z-${String(mayor + 1).padStart(2, '0')}`;
}

/** Ordena por sufijo numérico ascendente (Z-99 antes que Z-100). */
export function ordenarZonas(zonas: Zona[]): Zona[] {
  return [...zonas].sort((a, b) => sufijoNumerico(a.id) - sufijoNumerico(b.id));
}

export function representarZona(z: Zona): Zona {
  return { id: z.id, nombre: z.nombre, tipo: z.tipo };
}
