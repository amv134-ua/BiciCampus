import { describe, expect, it } from 'vitest';
import { efectoDeResolver, ordenarCola, transicionValida } from '../src/domain/incidencias.js';

const inc = (id: string, gravedad: 'GRAVE' | 'LEVE', creadaEn: string) => ({ id, gravedad, creadaEn });

describe('ordenarCola', () => {
  const frenos = inc('INC-0001', 'GRAVE', '2026-11-29T09:00:00.000Z');

  it('[US-46] CA4 la gravedad va antes que la antigüedad', () => {
    const leve = inc('INC-0002', 'LEVE', '2026-11-28T09:00:00.000Z');
    expect(ordenarCola([leve, frenos]).map((i) => i.id)).toEqual(['INC-0001', 'INC-0002']);
  });

  it('[US-46] CA5 con la misma gravedad, por antigüedad', () => {
    const a = inc('INC-0003', 'LEVE', '2026-11-30T09:00:00.000Z');
    const b = inc('INC-0002', 'LEVE', '2026-11-28T09:00:00.000Z');
    expect(ordenarCola([a, b, frenos]).map((i) => i.id)).toEqual(['INC-0001', 'INC-0002', 'INC-0003']);
  });

  it('[US-46] CA9 todas ordenadas: grave, y después las leves por fecha', () => {
    const resuelta = inc('INC-0003', 'LEVE', '2026-11-27T09:00:00.000Z');
    const abierta = inc('INC-0002', 'LEVE', '2026-11-28T09:00:00.000Z');
    expect(ordenarCola([abierta, resuelta, frenos]).map((i) => i.id)).toEqual(['INC-0001', 'INC-0003', 'INC-0002']);
  });

  it('[US-46] CA11 misma gravedad y fecha: por id; compara instantes, no cadenas', () => {
    const a = inc('INC-0005', 'LEVE', '2026-11-28T09:00:00.000Z');
    const b = inc('INC-0004', 'LEVE', '2026-11-28T09:00:00.000Z');
    expect(ordenarCola([a, b]).map((i) => i.id)).toEqual(['INC-0004', 'INC-0005']);
    const x = inc('INC-0007', 'LEVE', '2026-11-28T10:00:00.000+01:00'); // 09:00Z
    const y = inc('INC-0006', 'LEVE', '2026-11-28T09:30:00.000Z');
    expect(ordenarCola([y, x]).map((i) => i.id)).toEqual(['INC-0007', 'INC-0006']);
  });
});

describe('transicionValida', () => {
  it('[US-47] CA1 saltar de ABIERTA a RESUELTA no vale', () => {
    expect(transicionValida('ABIERTA', 'RESUELTA')).toBe(false);
  });
  it('[US-47] CA2 ABIERTA a EN_REPARACION vale (y EN_REPARACION a RESUELTA)', () => {
    expect(transicionValida('ABIERTA', 'EN_REPARACION')).toBe(true);
    expect(transicionValida('EN_REPARACION', 'RESUELTA')).toBe(true);
  });
  it('[US-47] CA3 volver atrás no vale', () => {
    expect(transicionValida('EN_REPARACION', 'ABIERTA')).toBe(false);
    expect(transicionValida('RESUELTA', 'EN_REPARACION')).toBe(false);
  });
  it('[US-47] CA4 una resuelta no se reabre', () => {
    expect(transicionValida('RESUELTA', 'ABIERTA')).toBe(false);
    expect(transicionValida('RESUELTA', 'EN_REPARACION')).toBe(false);
  });
  it('[US-47] CA5 repetir el estado no vale', () => {
    expect(transicionValida('ABIERTA', 'ABIERTA')).toBe(false);
    expect(transicionValida('EN_REPARACION', 'EN_REPARACION')).toBe(false);
    expect(transicionValida('RESUELTA', 'RESUELTA')).toBe(false);
  });
});

describe('efectoDeResolver', () => {
  const averiadaEnEstacion = { estado: 'AVERIADO', estacionId: 'ST-08', zonaId: null, tipo: 'BICI' as const };
  const frenos = { id: 'INC-0001', gravedad: 'GRAVE' as const, estado: 'EN_REPARACION' as const };

  it('[US-48] CA1 resolver la única grave deja el vehículo DISPONIBLE', () => {
    expect(
      efectoDeResolver({ vehiculo: averiadaEnEstacion, incidenciasDelVehiculo: [frenos], resuelta: { id: 'INC-0001', tipo: 'FRENOS' } }),
    ).toEqual({ estadoVehiculo: 'DISPONIBLE', bateria: undefined });
  });

  it('[US-48] CA2 si queda otra grave sin resolver sigue averiado', () => {
    const otra = { id: 'INC-0002', gravedad: 'GRAVE' as const, estado: 'ABIERTA' as const };
    const e = efectoDeResolver({
      vehiculo: averiadaEnEstacion,
      incidenciasDelVehiculo: [frenos, otra],
      resuelta: { id: 'INC-0001', tipo: 'FRENOS' },
    });
    expect(e.estadoVehiculo).toBeUndefined();
    const e2 = efectoDeResolver({
      vehiculo: averiadaEnEstacion,
      incidenciasDelVehiculo: [{ ...frenos, estado: 'RESUELTA' }, otra],
      resuelta: { id: 'INC-0002', tipo: 'PINCHAZO' },
    });
    expect(e2.estadoVehiculo).toBe('DISPONIBLE');
  });

  it('[US-48] CA3 resolver una leve con una grave pendiente no libera el vehículo', () => {
    const leve = { id: 'INC-0002', gravedad: 'LEVE' as const, estado: 'EN_REPARACION' as const };
    const e = efectoDeResolver({
      vehiculo: averiadaEnEstacion,
      incidenciasDelVehiculo: [{ ...frenos, estado: 'ABIERTA' }, leve],
      resuelta: { id: 'INC-0002', tipo: 'LUCES' },
    });
    expect(e.estadoVehiculo).toBeUndefined();
  });

  it('[US-48] CA4 un vehículo no averiado no cambia', () => {
    const leve = { id: 'INC-0002', gravedad: 'LEVE' as const, estado: 'EN_REPARACION' as const };
    for (const estado of ['DISPONIBLE', 'RESERVADO', 'EN_USO']) {
      const e = efectoDeResolver({
        vehiculo: { estado, estacionId: 'ST-01', zonaId: null, tipo: 'BICI' },
        incidenciasDelVehiculo: [leve],
        resuelta: { id: 'INC-0002', tipo: 'LUCES' },
      });
      expect(e.estadoVehiculo).toBeUndefined();
    }
  });

  it('[US-48] CA5 resolver BATERIA de un patinete fija la batería a 100', () => {
    const bat = { id: 'INC-0002', gravedad: 'LEVE' as const, estado: 'EN_REPARACION' as const };
    const e = efectoDeResolver({
      vehiculo: { estado: 'DISPONIBLE', estacionId: 'ST-02', zonaId: null, tipo: 'PATINETE' },
      incidenciasDelVehiculo: [bat],
      resuelta: { id: 'INC-0002', tipo: 'BATERIA' },
    });
    expect(e).toEqual({ estadoVehiculo: undefined, bateria: 100 });
  });

  it('[US-48] CA6 la batería se recarga aunque el vehículo siga averiado', () => {
    const bat = { id: 'INC-0003', gravedad: 'LEVE' as const, estado: 'EN_REPARACION' as const };
    const e = efectoDeResolver({
      vehiculo: { estado: 'AVERIADO', estacionId: 'ST-02', zonaId: null, tipo: 'PATINETE' },
      incidenciasDelVehiculo: [{ ...frenos, estado: 'ABIERTA' }, bat],
      resuelta: { id: 'INC-0003', tipo: 'BATERIA' },
    });
    expect(e).toEqual({ estadoVehiculo: undefined, bateria: 100 });
  });

  it('[US-48] CA8 sin estación y con zona vuelve a FUERA_DE_ESTACION', () => {
    const e = efectoDeResolver({
      vehiculo: { estado: 'AVERIADO', estacionId: null, zonaId: 'Z-01', tipo: 'BICI' },
      incidenciasDelVehiculo: [frenos],
      resuelta: { id: 'INC-0001', tipo: 'FRENOS' },
    });
    expect(e.estadoVehiculo).toBe('FUERA_DE_ESTACION');
  });
});
