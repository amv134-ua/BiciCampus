import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { sembrar } from '../src/db/seed.js';
import { crearZona, todasLasZonas, usuarioPorId } from '../src/repositorio.js';

let db: Database.Database;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
});

describe('semilla de usuarios', () => {
  it('siembra 5 usuarios y u5 es GESTOR', () => {
    const n = (db.prepare('SELECT COUNT(*) AS n FROM usuario').get() as { n: number }).n;
    expect(n).toBe(5);
    expect(usuarioPorId(db, 'u5')).toEqual({ id: 'u5', nombre: 'Joan Martí', rol: 'GESTOR' });
    expect(usuarioPorId(db, 'u4')?.rol).toBe('OPERARIO');
    expect(usuarioPorId(db, 'u9')).toBeUndefined();
  });
});

describe('repositorio de zonas', () => {
  it('lista las 3 zonas semilla ordenadas por sufijo numérico', () => {
    expect(todasLasZonas(db).map((z) => z.id)).toEqual(['Z-01', 'Z-02', 'Z-03']);
  });

  it('la zona creada recibe un id con patrón y distinto de los existentes', () => {
    const antes = todasLasZonas(db).map((z) => z.id);
    const z = crearZona(db, { nombre: 'Nueva', tipo: 'LIBRE' });
    expect(z.id).toMatch(/^Z-\d{2,}$/);
    expect(antes).not.toContain(z.id);
  });

  it('dos altas seguidas no repiten id y con nombres iguales se crean dos zonas', () => {
    const a = crearZona(db, { nombre: 'Igual', tipo: 'LIBRE' });
    const b = crearZona(db, { nombre: 'Igual', tipo: 'LIBRE' });
    expect(a.id).not.toBe(b.id);
    expect(todasLasZonas(db)).toHaveLength(5);
  });

  it('guarda el nombre recortado', () => {
    crearZona(db, { nombre: '  Zona de prueba  ', tipo: 'PROHIBIDA' });
    const guardada = todasLasZonas(db).at(-1)!;
    expect(guardada.nombre).toBe('Zona de prueba');
  });

  it('tras Z-99 el siguiente es Z-100 y se lista después de Z-99', () => {
    db.prepare('INSERT INTO zona (id, nombre, tipo) VALUES (?, ?, ?)').run('Z-99', 'Última', 'LIBRE');
    const z = crearZona(db, { nombre: 'Siguiente', tipo: 'LIBRE' });
    expect(z.id).toBe('Z-100');
    const ids = todasLasZonas(db).map((x) => x.id);
    expect(ids.indexOf('Z-100')).toBeGreaterThan(ids.indexOf('Z-99'));
  });
});
