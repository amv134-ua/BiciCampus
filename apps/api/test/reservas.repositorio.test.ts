import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { sembrar } from '../src/db/seed.js';
import { nuevaReserva } from '../src/domain/reservas.js';
import { crearReserva, usuarioTieneReservaOPrestamo, vehiculoPorId } from '../src/repositorio.js';

let db: Database.Database;
const AHORA = new Date('2026-12-01T08:10:00.000Z');

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
});

const n = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;

const insertarPrestamo = (id: string, codigo: string, vehiculo: string, usuario: string) =>
  db
    .prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, inicio, estado)
       VALUES (?, ?, ?, ?, 'ST-01', '2026-12-01T08:00:00.000Z', 'EN_CURSO')`,
    )
    .run(id, codigo, vehiculo, usuario);

describe('esquema de reservas y préstamos', () => {
  it('las tablas existen y están vacías tras la semilla', () => {
    expect(n('reserva')).toBe(0);
    expect(n('prestamo')).toBe(2); // los dos excesos sembrados de u3 (US-36)
  });

  it('prestamo.codigo es único', () => {
    insertarPrestamo('PR-1', 'BC-7K3Q', 'B-001', 'u1');
    expect(() => insertarPrestamo('PR-2', 'BC-7K3Q', 'B-002', 'u2')).toThrow();
  });

  it('volver a sembrar con reservas y préstamos existentes no falla', () => {
    crearReserva(db, nuevaReserva('P-002', 'u1', AHORA));
    insertarPrestamo('PR-1', 'BC-7K3Q', 'B-001', 'u2');
    expect(() => sembrar(db)).not.toThrow();
    expect(n('reserva')).toBe(0);
    expect(n('prestamo')).toBe(2); // solo quedan los dos excesos sembrados de u3
  });
});

describe('repositorio de reservas', () => {
  it('reservar P-002 lo deja RESERVADO en su estación con una reserva ACTIVA', () => {
    const antes = vehiculoPorId(db, 'P-002')!;
    const r = crearReserva(db, nuevaReserva('P-002', 'u1', AHORA));
    const v = vehiculoPorId(db, 'P-002')!;
    expect(r.id).toBe('RES-0001');
    expect(v.estado).toBe('RESERVADO');
    expect(v.estacionId).toBe(antes.estacionId);
    expect(db.prepare('SELECT estado, usuario_id AS u FROM reserva WHERE id = ?').get(r.id)).toEqual({
      estado: 'ACTIVA',
      u: 'u1',
    });
  });

  it('dos altas no repiten id', () => {
    const a = crearReserva(db, nuevaReserva('P-002', 'u1', AHORA));
    const b = crearReserva(db, nuevaReserva('P-003', 'u2', AHORA));
    expect(a.id).not.toBe(b.id);
  });

  it('un fallo no deja datos a medias', () => {
    expect(() => crearReserva(db, nuevaReserva('P-002', 'u9', AHORA))).toThrow();
    expect(n('reserva')).toBe(0);
    expect(vehiculoPorId(db, 'P-002')!.estado).toBe('DISPONIBLE');
  });

  it('usuarioTieneReservaOPrestamo: reserva vigente, caducada sin procesar y préstamo en curso', () => {
    expect(usuarioTieneReservaOPrestamo(db, 'u1', AHORA)).toBe(false);
    const r = crearReserva(db, nuevaReserva('P-002', 'u1', AHORA));
    expect(usuarioTieneReservaOPrestamo(db, 'u1', AHORA)).toBe(true);
    expect(usuarioTieneReservaOPrestamo(db, 'u1', new Date(r.expiraEn))).toBe(false);
    expect(usuarioTieneReservaOPrestamo(db, 'u2', AHORA)).toBe(false);
    insertarPrestamo('PR-1', 'BC-AAAA', 'B-001', 'u2');
    expect(usuarioTieneReservaOPrestamo(db, 'u2', AHORA)).toBe(true);
  });
});
