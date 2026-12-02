const DIA_MS = 24 * 60 * 60 * 1000;
export const VENTANA_EXCESOS_MS = 30 * DIA_MS;
export const DURACION_BLOQUEO_MS = 7 * DIA_MS;
export const HORAS_EXCESO_EN_CURSO = 4;

/**
 * R3: dos excesos a no más de 30 días entre sí bloquean desde el segundo exceso
 * hasta 7 días después (intervalo [segundo, segundo + 7 días)).
 * `excesos` son los instantes de exceso; el orden de entrada no importa.
 */
export function usuarioBloqueado(excesos: Date[], ahora: Date): boolean {
  const t = excesos.map((d) => d.getTime()).sort((a, b) => a - b);
  const ahoraMs = ahora.getTime();
  for (let i = 1; i < t.length; i++) {
    if (t[i] - t[i - 1] > VENTANA_EXCESOS_MS) continue;
    if (ahoraMs >= t[i] && ahoraMs < t[i] + DURACION_BLOQUEO_MS) return true;
  }
  return false;
}
