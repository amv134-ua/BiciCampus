import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { sembrar } from '../src/db/seed.js';
import { nuevoPrestamo } from '../src/domain/prestamos.js';
import { crearPrestamo, generarCodigoPrestamo, vehiculoPorId } from '../src/repositorio.js';

const AHORA = new Date('2026-12-01T08:10:00.000Z');
let db: Database.Database;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
});

// Cuenta los préstamos creados por el test, sin los excesos sembrados de u3 (PR-S…).
const n = () => (db.prepare("SELECT COUNT(*) AS n FROM prestamo WHERE id NOT LIKE 'PR-S%'").get() as { n: number }).n;
const datos = (vehiculo: string, estacion: string, usuario: string) => {
  const { codigo: _c, ...resto } = nuevoPrestamo({ id: vehiculo, estacionId: estacion }, usuario, AHORA, 'x');
  return resto;
};

describe('repositorio de préstamos', () => {
  it('crea el préstamo EN_CURSO de B-001 y deja el vehículo EN_USO sin estación', () => {
    const p = crearPrestamo(db, datos('B-001', 'ST-01', 'u1'));
    expect(p.id).toBe('PR-0001');
    expect(p.codigo).toMatch(/^BC-[A-Z0-9]{4}$/);
    expect(p.estado).toBe('EN_CURSO');
    expect(p.estacionOrigenId).toBe('ST-01');
    const fila = db.prepare('SELECT estado, estacion_origen_id AS o, excedido FROM prestamo WHERE id = ?').get(p.id);
    expect(fila).toEqual({ estado: 'EN_CURSO', o: 'ST-01', excedido: 0 });
    const v = vehiculoPorId(db, 'B-001')!;
    expect(v.estado).toBe('EN_USO');
    expect(v.estacionId).toBeNull();
  });

  it('dos altas no repiten id ni código, aun si el generador choca una vez', () => {
    const p1 = crearPrestamo(db, datos('B-001', 'ST-01', 'u1'), () => 'BC-AAAA');
    const secuencia = ['BC-AAAA', 'BC-BBBB'];
    const p2 = crearPrestamo(db, datos('B-002', 'ST-01', 'u2'), () => secuencia.shift()!);
    expect(p1.id).not.toBe(p2.id);
    expect(p1.codigo).toBe('BC-AAAA');
    expect(p2.codigo).toBe('BC-BBBB');
  });

  it('un fallo no deja datos a medias', () => {
    db.exec("CREATE TRIGGER falla BEFORE UPDATE ON vehiculo BEGIN SELECT RAISE(ABORT, 'fallo forzado'); END;");
    expect(() => crearPrestamo(db, datos('B-001', 'ST-01', 'u1'))).toThrow();
    expect(n()).toBe(0);
    expect(vehiculoPorId(db, 'B-001')!.estado).toBe('DISPONIBLE');
  });

  it('generarCodigoPrestamo respeta el formato', () => {
    for (let i = 0; i < 50; i++) expect(generarCodigoPrestamo()).toMatch(/^BC-[A-Z0-9]{4}$/);
  });
});
