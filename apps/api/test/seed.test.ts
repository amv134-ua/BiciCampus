import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { sembrar } from '../src/db/seed.js';

const count = (db: Database.Database, sql: string) => (db.prepare(sql).get() as { n: number }).n;

describe('semilla', () => {
  it('[US-1] CA10 totales de la semilla: 9 estaciones, 80 vehículos, 112 docks activos, solo B-060 averiado, 3 zonas', () => {
    const db = new Database(':memory:');
    sembrar(db);
    expect(count(db, 'SELECT COUNT(*) n FROM estacion')).toBe(9);
    expect(count(db, 'SELECT COUNT(*) n FROM vehiculo')).toBe(80);
    expect(count(db, "SELECT COUNT(*) n FROM vehiculo WHERE tipo = 'BICI'")).toBe(60);
    expect(count(db, "SELECT COUNT(*) n FROM vehiculo WHERE tipo = 'PATINETE'")).toBe(20);
    expect(count(db, 'SELECT SUM(capacidad) n FROM estacion WHERE activa = 1')).toBe(112);
    expect(db.prepare("SELECT id FROM vehiculo WHERE estado = 'AVERIADO'").all()).toEqual([{ id: 'B-060' }]);
    expect(db.prepare('SELECT id, tipo FROM zona ORDER BY id').all()).toEqual([
      { id: 'Z-01', tipo: 'LIBRE' },
      { id: 'Z-02', tipo: 'PROHIBIDA' },
      { id: 'Z-03', tipo: 'LIBRE' },
    ]);
    expect(db.prepare("SELECT bateria FROM vehiculo WHERE id IN ('P-001','P-016','P-017','P-018','P-019','P-020') ORDER BY id").all())
      .toEqual([{ bateria: 100 }, { bateria: 40 }, { bateria: 20 }, { bateria: 19 }, { bateria: 10 }, { bateria: 5 }]);
  });

  it('[US-32] la semilla incluye el PLUS de u2 y el BASICO de u3 y se repite sin duplicar', () => {
    const db = new Database(':memory:');
    sembrar(db);
    sembrar(db);
    expect(db.prepare('SELECT usuario_id, tipo, desde, hasta FROM bono ORDER BY usuario_id').all()).toEqual([
      { usuario_id: 'u2', tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' },
      { usuario_id: 'u3', tipo: 'BASICO', desde: '2026-11-01', hasta: '2026-11-30' },
    ]);
  });

  it('[US-36] la semilla incluye los dos préstamos excedidos de u3 y se repite sin duplicar', () => {
    const db = new Database(':memory:');
    sembrar(db);
    sembrar(db);
    const comun = { usuario_id: 'u3', minutos: 780, estado: 'FINALIZADO', excedido: 1, importe_cent: 600, recargo_cent: 500, bono_aplicado: 'BASICO' };
    expect(
      db
        .prepare(
          `SELECT id, codigo, usuario_id, inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado
           FROM prestamo ORDER BY id`,
        )
        .all(),
    ).toEqual([
      { id: 'PR-S001', codigo: 'BC-SE01', inicio: '2026-11-01T20:00:00.000Z', fin: '2026-11-02T09:00:00.000Z', ...comun },
      { id: 'PR-S002', codigo: 'BC-SE02', inicio: '2026-11-19T20:00:00.000Z', fin: '2026-11-20T09:00:00.000Z', ...comun },
    ]);
  });

  it('[US-1] la semilla es repetible con el mismo resultado', () => {
    const db = new Database(':memory:');
    sembrar(db);
    sembrar(db);
    expect(count(db, 'SELECT COUNT(*) n FROM vehiculo')).toBe(80);
    expect(count(db, 'SELECT COUNT(*) n FROM estacion')).toBe(9);
  });
});
