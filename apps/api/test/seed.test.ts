import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { sembrar, sembrarSiVacia } from '../src/db/seed.js';
import { crearEsquema } from '../src/db/schema.js';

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

  it('[US-40] CA11 la semilla incluye la incidencia de B-060 y se repite sin duplicar', () => {
    const db = new Database(':memory:');
    sembrar(db);
    sembrar(db);
    expect(
      db.prepare('SELECT id, vehiculo_id, usuario_id, tipo, gravedad, estado, descripcion, creada_en, resuelta_en FROM incidencia').all(),
    ).toEqual([
      {
        id: 'INC-0001',
        vehiculo_id: 'B-060',
        usuario_id: 'u2',
        tipo: 'FRENOS',
        gravedad: 'GRAVE',
        estado: 'ABIERTA',
        descripcion: 'Freno trasero sin respuesta',
        creada_en: '2026-11-29T09:00:00.000Z',
        resuelta_en: null,
      },
    ]);
  });

  it('[US-42] una base con el esquema antiguo de reserva admite CANCELADA tras crearEsquema y conserva sus datos', () => {
    const db = new Database(':memory:');
    db.pragma('foreign_keys = ON');
    db.exec(`
      CREATE TABLE usuario (id TEXT PRIMARY KEY, nombre TEXT NOT NULL, rol TEXT NOT NULL);
      CREATE TABLE vehiculo (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, estacion_id TEXT, estado TEXT NOT NULL, bateria INTEGER, zona_id TEXT);
      CREATE TABLE reserva (
        id TEXT PRIMARY KEY,
        vehiculo_id TEXT NOT NULL REFERENCES vehiculo(id),
        usuario_id TEXT NOT NULL REFERENCES usuario(id),
        creada_en TEXT NOT NULL,
        expira_en TEXT NOT NULL,
        estado TEXT NOT NULL CHECK (estado IN ('ACTIVA','CONSUMIDA','CADUCADA'))
      );
      INSERT INTO usuario VALUES ('u1', 'Laia', 'USUARIO');
      INSERT INTO vehiculo VALUES ('B-001', 'BICI', NULL, 'DISPONIBLE', NULL, NULL);
      INSERT INTO reserva VALUES ('RES-0001', 'B-001', 'u1', 'a', 'b', 'ACTIVA');
    `);
    expect(() => db.prepare("UPDATE reserva SET estado = 'CANCELADA'").run()).toThrow();
    crearEsquema(db);
    db.prepare("INSERT INTO reserva VALUES ('RES-0002', 'B-001', 'u1', 'a', 'b', 'CANCELADA')").run();
    expect(db.prepare('SELECT id, estado FROM reserva ORDER BY id').all()).toEqual([
      { id: 'RES-0001', estado: 'ACTIVA' },
      { id: 'RES-0002', estado: 'CANCELADA' },
    ]);
    crearEsquema(db);
    expect(count(db, 'SELECT COUNT(*) n FROM reserva')).toBe(2);
  });

  it('[Arranque] una base vacía se siembra al arrancar y una base con datos no se toca', () => {
    const db = new Database(':memory:');
    expect(sembrarSiVacia(db)).toBe(true);
    expect(count(db, 'SELECT COUNT(*) n FROM estacion')).toBe(9);
    expect(count(db, 'SELECT COUNT(*) n FROM usuario')).toBe(5);
    db.prepare("UPDATE estacion SET nombre = 'Cambiada' WHERE id = 'ST-01'").run();
    db.prepare('DELETE FROM usuario WHERE id = ?').run('u5');
    expect(sembrarSiVacia(db)).toBe(false);
    expect(db.prepare("SELECT nombre FROM estacion WHERE id = 'ST-01'").get()).toEqual({ nombre: 'Cambiada' });
    expect(count(db, 'SELECT COUNT(*) n FROM usuario')).toBe(4);
  });
});
