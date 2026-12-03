import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let reloj: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1) a la hora local indicada.
const dic1 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 11, 1, h - 1, m));
};
const nov25 = new Date('2026-11-25T08:10:00.000Z'); // 09:10 Madrid

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  reloj = dic1('09:10');
  app = createApp(db, { ahora: () => reloj });
});

const estado = (id: string) => (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;
const cuenta = (tabla: 'prestamo' | 'reserva') =>
  // En `prestamo` no se cuentan los excesos sembrados de u3 (PR-S…).
  (db.prepare(`SELECT COUNT(*) AS n FROM ${tabla}${tabla === 'prestamo' ? " WHERE id NOT LIKE 'PR-S%'" : ''}`).get() as { n: number }).n;
const reservar = (id: string, u: string) => request(app).post(`/api/vehiculos/${id}/reservar`).set('X-Usuario-Id', u);
const desbloquear = (id: string, u: string) => request(app).post(`/api/vehiculos/${id}/desbloquear`).set('X-Usuario-Id', u);

/** Dado: préstamo FINALIZADO y excedido de u3 que termina en `fin`. */
const exceso = (n: number, fin: string) =>
  db
    .prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                             inicio, fin, minutos, estado, excedido)
       VALUES (?, ?, 'B-002', 'u3', 'ST-01', 'ST-01', ?, ?, 300, 'FINALIZADO', 1)`,
    )
    .run(`PR-90${n}`, `BC-90${n}`, new Date(new Date(fin).getTime() - 5 * 3_600_000).toISOString(), fin);
const dosExcesos = () => {
  exceso(1, '2026-11-02T09:00:00.000Z');
  exceso(2, '2026-11-20T09:00:00.000Z');
};

describe('R1 y R3 al reservar', () => {
  it('[US-24] CA2 reservar a las 22:05 es FUERA_DE_SERVICIO', async () => {
    reloj = dic1('22:05');
    const res = await reservar('B-003', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(typeof res.body.message).toBe('string');
    expect(estado('B-003')).toBe('DISPONIBLE');
    expect(cuenta('reserva')).toBe(0);
  });

  it('[US-24] CA3 reservar a las 07:00 en punto devuelve 201', async () => {
    reloj = dic1('07:00');
    const res = await reservar('B-003', 'u1');
    expect(res.status).toBe(201);
  });

  it('[US-24] CA6 un usuario bloqueado no puede reservar', async () => {
    dosExcesos();
    reloj = nov25;
    const res = await reservar('B-001', 'u3');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
    expect(estado('B-001')).toBe('DISPONIBLE');
    expect(cuenta('reserva')).toBe(0);
  });
});

describe('R1 y R3 al desbloquear', () => {
  it('[US-24] CA1 desbloquear a las 22:05 es FUERA_DE_SERVICIO', async () => {
    reloj = dic1('22:05');
    const res = await desbloquear('B-003', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(estado('B-003')).toBe('DISPONIBLE');
    expect(cuenta('prestamo')).toBe(0);
  });

  it('[US-24] CA4 desbloquear a las 22:00 en punto es FUERA_DE_SERVICIO', async () => {
    reloj = dic1('22:00');
    const res = await desbloquear('B-003', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-24] CA5 un usuario bloqueado no puede desbloquear', async () => {
    dosExcesos();
    reloj = nov25;
    const antes = cuenta('prestamo');
    const res = await desbloquear('B-001', 'u3');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
    expect(estado('B-001')).toBe('DISPONIBLE');
    expect(cuenta('prestamo')).toBe(antes);
  });

  it('[US-24] un solo exceso no bloquea (201)', async () => {
    db.exec("DELETE FROM prestamo WHERE id = 'PR-S001'"); // Dado: u3 con un único exceso (el del 20-nov)
    reloj = nov25;
    const res = await desbloquear('B-001', 'u3');
    expect(res.status).toBe(201);
  });

  it('[US-24] el bloqueo termina a los 7 días (201)', async () => {
    dosExcesos();
    reloj = new Date('2026-11-27T09:00:00.000Z'); // vie 27-nov 10:00 Madrid
    const res = await desbloquear('B-001', 'u3');
    expect(res.status).toBe(201);
  });
});
