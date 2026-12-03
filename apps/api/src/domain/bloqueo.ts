const DIA_MS = 24 * 60 * 60 * 1000;
export const VENTANA_EXCESOS_MS = 30 * DIA_MS;
export const DURACION_BLOQUEO_MS = 7 * DIA_MS;
export const HORAS_EXCESO_EN_CURSO = 4;

/**
 * R3: dos excesos a no más de 30 días entre sí bloquean desde el segundo exceso
 * hasta 7 días después (intervalo [segundo, segundo + 7 días)).
 * Devuelve el instante en que termina el bloqueo activo en `ahora` (el más tardío si hay
 * varios) o `null` si no hay bloqueo. `excesos` son los instantes de exceso; el orden no importa.
 */
export function finBloqueo(excesos: Date[], ahora: Date): Date | null {
  const t = excesos.map((d) => d.getTime()).sort((a, b) => a - b);
  const ahoraMs = ahora.getTime();
  let fin: number | null = null;
  for (let i = 1; i < t.length; i++) {
    if (t[i] - t[i - 1] > VENTANA_EXCESOS_MS) continue;
    const hasta = t[i] + DURACION_BLOQUEO_MS;
    if (ahoraMs >= t[i] && ahoraMs < hasta && (fin === null || hasta > fin)) fin = hasta;
  }
  return fin === null ? null : new Date(fin);
}

export function usuarioBloqueado(excesos: Date[], ahora: Date): boolean {
  return finBloqueo(excesos, ahora) !== null;
}

/** Excesos con instante en [ahora − 30 días, ahora] (los 30 días exactos cuentan). */
export function contarExcesos30Dias(excesos: Date[], ahora: Date): number {
  const ahoraMs = ahora.getTime();
  return excesos.filter((d) => {
    const t = d.getTime();
    return t <= ahoraMs && t >= ahoraMs - VENTANA_EXCESOS_MS;
  }).length;
}
