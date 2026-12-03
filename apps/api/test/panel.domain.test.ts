import { describe, expect, it } from 'vitest';
import {
  calcularDisponibilidad,
  contarViajesHoy,
  desgloseIncidencias,
  ingresosHoyCent,
  topSalidas,
  type PrestamoPanel,
} from '../src/domain/panel.js';

// Martes 1-dic-2026 09:10 Madrid (CET) = 08:10Z.
const AHORA = new Date('2026-12-01T08:10:00.000Z');
const HOY = '2026-12-01';

const flota = (estados: Record<string, number>) =>
  Object.entries(estados).flatMap(([estado, n]) => Array.from({ length: n }, () => ({ estado })));

const prestamo = (p: Partial<PrestamoPanel> = {}): PrestamoPanel => ({
  estado: 'FINALIZADO',
  inicio: '2026-12-01T08:10:00.000Z',
  fin: '2026-12-01T08:40:00.000Z',
  estacionOrigenId: 'ST-01',
  importeCent: 0,
  recargoCent: 0,
  ...p,
});
const salidas = (estacionId: string, n: number, inicio = '2026-11-30T10:00:00.000Z') =>
  Array.from({ length: n }, () => prestamo({ estacionOrigenId: estacionId, inicio }));

describe('calcularDisponibilidad', () => {
  it('[US-49] CA1 flota semilla: 79 de 79 es 100', () => {
    expect(calcularDisponibilidad(flota({ DISPONIBLE: 79, AVERIADO: 1 }))).toEqual({ disponibles: 79, operativos: 79, pct: 100 });
  });
  it('[US-49] CA5 los averiados no cuentan en el denominador', () => {
    const d = calcularDisponibilidad(flota({ DISPONIBLE: 78, AVERIADO: 2 }));
    expect(d).toMatchObject({ operativos: 78, pct: 100 });
  });
  it('[US-49] CA6 un reservado cuenta en el denominador pero no como disponible', () => {
    const d = calcularDisponibilidad(flota({ DISPONIBLE: 78, RESERVADO: 1, AVERIADO: 1 }));
    expect(d).toEqual({ disponibles: 78, operativos: 79, pct: 98.7 });
  });
  it('[US-49] CA8 sin vehículos operativos el porcentaje es 0', () => {
    expect(calcularDisponibilidad(flota({ AVERIADO: 80 }))).toEqual({ disponibles: 0, operativos: 0, pct: 0 });
  });
  it('[US-49] CA6 EN_USO y FUERA_DE_ESTACION tampoco son disponibles y la mitad sube', () => {
    expect(calcularDisponibilidad(flota({ DISPONIBLE: 1, EN_USO: 1, FUERA_DE_ESTACION: 1 })).pct).toBe(33.3);
    expect(calcularDisponibilidad(flota({ DISPONIBLE: 1, EN_USO: 7 })).pct).toBe(12.5);
  });
});

describe('contarViajesHoy', () => {
  it('[US-50] CA4 un viaje en curso iniciado hoy cuenta', () => {
    expect(contarViajesHoy([prestamo({ estado: 'EN_CURSO', fin: null })], HOY)).toBe(1);
  });
  it('[US-50] CA5 un viaje iniciado ayer (21:55) y devuelto hoy no cuenta', () => {
    const p = prestamo({ inicio: '2026-11-30T20:55:00.000Z', fin: '2026-11-30T23:05:00.000Z' });
    expect(contarViajesHoy([p], HOY)).toBe(0);
  });
  it('[US-50] CA6 un viaje de ayer no cuenta', () => {
    expect(contarViajesHoy([prestamo({ inicio: '2026-11-30T09:00:00.000Z' })], HOY)).toBe(0);
  });
  it('[US-50] CA7 varios viajes de usuarios distintos se suman', () => {
    expect(contarViajesHoy([prestamo(), prestamo()], HOY)).toBe(2);
  });
});

describe('ingresosHoyCent', () => {
  it('[US-50] CA1 un viaje gratis no ingresa nada', () => {
    expect(ingresosHoyCent([prestamo()], HOY)).toBe(0);
  });
  it('[US-50] CA2 suma el importe', () => {
    expect(ingresosHoyCent([prestamo({ importeCent: 100 })], HOY)).toBe(100);
  });
  it('[US-50] CA3 suma importe y recargo', () => {
    expect(ingresosHoyCent([prestamo({ importeCent: 600, recargoCent: 500 })], HOY)).toBe(1100);
  });
  it('[US-50] CA4b un préstamo en curso no suma', () => {
    expect(ingresosHoyCent([prestamo({ estado: 'EN_CURSO', fin: null, importeCent: null, recargoCent: null })], HOY)).toBe(0);
  });
  it('[US-50] CA5b un viaje que termina hoy ingresa hoy aunque empezara ayer', () => {
    const p = prestamo({ inicio: '2026-11-30T20:55:00.000Z', fin: '2026-11-30T23:05:00.000Z', importeCent: 350 });
    expect(ingresosHoyCent([p], HOY)).toBe(350);
  });
  it('[US-50] CA6 un viaje que terminó ayer no suma hoy', () => {
    const p = prestamo({ inicio: '2026-11-30T09:00:00.000Z', fin: '2026-11-30T09:46:00.000Z', importeCent: 100 });
    expect(ingresosHoyCent([p], HOY)).toBe(0);
  });
  it('[US-50] CA7 varios viajes se suman', () => {
    expect(ingresosHoyCent([prestamo({ importeCent: 100 }), prestamo({ importeCent: 100 })], HOY)).toBe(200);
  });
});

describe('desgloseIncidencias', () => {
  const inc = (estado: string, gravedad: string) => ({ estado, gravedad });
  it('[US-51] CA1 semilla: una grave abierta', () => {
    expect(desgloseIncidencias([inc('ABIERTA', 'GRAVE')])).toEqual({ total: 1, graves: 1, leves: 0 });
  });
  it('[US-51] CA2 una leve se suma', () => {
    expect(desgloseIncidencias([inc('ABIERTA', 'GRAVE'), inc('ABIERTA', 'LEVE')])).toEqual({ total: 2, graves: 1, leves: 1 });
  });
  it('[US-51] CA3 una grave se suma', () => {
    expect(desgloseIncidencias([inc('ABIERTA', 'GRAVE'), inc('ABIERTA', 'GRAVE')])).toEqual({ total: 2, graves: 2, leves: 0 });
  });
  it('[US-51] CA4 en reparación sigue abierta', () => {
    expect(desgloseIncidencias([inc('EN_REPARACION', 'GRAVE')])).toEqual({ total: 1, graves: 1, leves: 0 });
  });
  it('[US-51] CA5 una resuelta no cuenta', () => {
    expect(desgloseIncidencias([inc('RESUELTA', 'GRAVE')])).toEqual({ total: 0, graves: 0, leves: 0 });
  });
});

describe('topSalidas', () => {
  it('[US-52] CA1 orden y límite de 3', () => {
    const p = [...salidas('ST-01', 4), ...salidas('ST-06', 3), ...salidas('ST-03', 2), ...salidas('ST-02', 1)];
    expect(topSalidas(p, AHORA)).toEqual([
      { estacionId: 'ST-01', salidas: 4 },
      { estacionId: 'ST-06', salidas: 3 },
      { estacionId: 'ST-03', salidas: 2 },
    ]);
  });
  it('[US-52] CA2 las salidas antiguas no cuentan', () => {
    const p = [...salidas('ST-04', 5, '2026-11-20T10:00:00.000Z'), ...salidas('ST-01', 1, '2026-11-30T10:00:00.000Z')];
    expect(topSalidas(p, AHORA)).toEqual([{ estacionId: 'ST-01', salidas: 1 }]);
  });
  it('[US-52] CA3 menos de 3 estaciones', () => {
    expect(topSalidas([...salidas('ST-01', 2), ...salidas('ST-06', 1)], AHORA).map((e) => e.estacionId)).toEqual(['ST-01', 'ST-06']);
  });
  it('[US-52] CA4 cuenta la estación de origen', () => {
    expect(topSalidas([prestamo({ estacionOrigenId: 'ST-01', inicio: '2026-11-29T08:10:00.000Z' })], AHORA)).toEqual([
      { estacionId: 'ST-01', salidas: 1 },
    ]);
  });
  it('[US-52] CA5 un préstamo en curso cuenta', () => {
    expect(topSalidas([prestamo({ estado: 'EN_CURSO', fin: null })], AHORA)).toEqual([{ estacionId: 'ST-01', salidas: 1 }]);
  });
  it('[US-52] CA6 empate en el tercer puesto: id ascendente', () => {
    const p = [...salidas('ST-01', 4), ...salidas('ST-06', 3), ...salidas('ST-03', 2), ...salidas('ST-02', 2)];
    expect(topSalidas(p, AHORA).map((e) => e.estacionId)).toEqual(['ST-01', 'ST-06', 'ST-02']);
  });
  it('[US-52] CA8 una salida justo a 7 días no cuenta', () => {
    const p = [
      prestamo({ estacionOrigenId: 'ST-04', inicio: '2026-11-24T08:10:00.000Z' }),
      prestamo({ estacionOrigenId: 'ST-01', inicio: '2026-11-24T08:11:00.000Z' }),
    ];
    expect(topSalidas(p, AHORA)).toEqual([{ estacionId: 'ST-01', salidas: 1 }]);
  });
});
