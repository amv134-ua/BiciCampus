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

  it('[US-1] la semilla es repetible con el mismo resultado', () => {
    const db = new Database(':memory:');
    sembrar(db);
    sembrar(db);
    expect(count(db, 'SELECT COUNT(*) n FROM vehiculo')).toBe(80);
    expect(count(db, 'SELECT COUNT(*) n FROM estacion')).toBe(9);
  });
});
