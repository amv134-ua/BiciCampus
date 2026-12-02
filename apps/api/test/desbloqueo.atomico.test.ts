import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { sembrar } from '../src/db/seed.js';
import { desbloquearVehiculo, vehiculoPorId } from '../src/repositorio.js';

const AHORA = new Date('2026-12-01T08:10:00.000Z');

let db: Database.Database;
beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
});

const prestamos = () => (db.prepare('SELECT COUNT(*) AS n FROM prestamo').get() as { n: number }).n;

describe('desbloquearVehiculo (validación atómica)', () => {
  it('[US-23] atomicidad: crea el préstamo si la validación pasa dentro de la transacción', () => {
    const antes = prestamos();
    const r = desbloquearVehiculo(db, 'B-001', 'u1', AHORA);
    expect(r?.ok).toBe(true);
    expect(prestamos()).toBe(antes + 1);
    expect(vehiculoPorId(db, 'B-001')?.estado).toBe('EN_USO');
  });

  it('[US-23] atomicidad: si el vehículo cambió de estado tras la lectura previa, se rechaza sin escribir', () => {
    // Un desbloqueo previo deja el vehículo EN_USO, como si otra petición se hubiera adelantado.
    expect(desbloquearVehiculo(db, 'B-001', 'u1', AHORA)?.ok).toBe(true);
    const antes = prestamos();
    const r = desbloquearVehiculo(db, 'B-001', 'u2', AHORA);
    expect(r).toEqual({ ok: false, code: 'VEHICULO_NO_DISPONIBLE' });
    expect(prestamos()).toBe(antes);
  });

  it('[US-23] atomicidad: si el usuario ya tiene un préstamo en curso, se rechaza sin escribir (R4)', () => {
    expect(desbloquearVehiculo(db, 'B-001', 'u1', AHORA)?.ok).toBe(true);
    const antes = prestamos();
    const r = desbloquearVehiculo(db, 'B-002', 'u1', AHORA);
    expect(r).toEqual({ ok: false, code: 'PRESTAMO_ACTIVO' });
    expect(prestamos()).toBe(antes);
    expect(vehiculoPorId(db, 'B-002')?.estado).toBe('DISPONIBLE');
  });

  it('[US-23] atomicidad: vehículo inexistente devuelve undefined y no escribe', () => {
    const antes = prestamos();
    expect(desbloquearVehiculo(db, 'X-999', 'u1', AHORA)).toBeUndefined();
    expect(prestamos()).toBe(antes);
  });
});
