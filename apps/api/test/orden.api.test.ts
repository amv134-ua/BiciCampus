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
const nov25 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 10, 25, h - 1, m));
};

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
const desbloquear = (id: string, u: string) => request(app).post(`/api/vehiculos/${id}/desbloquear`).set('X-Usuario-Id', u);
const reservar = (id: string, u: string) => request(app).post(`/api/vehiculos/${id}/reservar`).set('X-Usuario-Id', u);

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
const u1ConB001EnCurso = () => {
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, inicio, estado)
     VALUES ('PR-0001', 'BC-7K3Q', 'B-001', 'u1', 'ST-01', '2026-12-01T08:00:00.000Z', 'EN_CURSO')`,
  ).run();
  db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();
};

describe('Orden de validación al desbloquear', () => {
  it('[US-25] CA1 la hora va antes que el estado del vehículo (R1 antes que R2)', async () => {
    reloj = dic1('22:05');
    const antes = estado('B-060');
    const res = await desbloquear('B-060', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(estado('B-060')).toBe(antes);
    expect(cuenta('prestamo')).toBe(0);
  });

  it('[US-25] CA2 la hora va antes que el bloqueo (R1 antes que R3)', async () => {
    dosExcesos();
    const previos = cuenta('prestamo');
    reloj = nov25('22:05');
    const res = await desbloquear('B-001', 'u3');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(estado('B-001')).toBe('DISPONIBLE');
    expect(cuenta('prestamo')).toBe(previos);
  });

  it('[US-25] CA3 el estado del vehículo va antes que el bloqueo (R2 antes que R3)', async () => {
    dosExcesos();
    const previos = cuenta('prestamo');
    const antes = estado('B-060');
    reloj = nov25('09:10');
    const res = await desbloquear('B-060', 'u3');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estado('B-060')).toBe(antes);
    expect(cuenta('prestamo')).toBe(previos);
  });

  it('[US-25] CA4 el estado del vehículo va antes que el préstamo activo (R2 antes que R4)', async () => {
    u1ConB001EnCurso();
    const previos = cuenta('prestamo');
    const antes = estado('B-060');
    const res = await desbloquear('B-060', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estado('B-060')).toBe(antes);
    expect(cuenta('prestamo')).toBe(previos);
  });

  it('[US-25] CA5 el préstamo activo va antes que la batería (R4 antes que R5)', async () => {
    u1ConB001EnCurso();
    const previos = cuenta('prestamo');
    const antes = estado('P-018');
    const res = await desbloquear('P-018', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estado('P-018')).toBe(antes);
    expect(cuenta('prestamo')).toBe(previos);
  });
});

describe('Orden de validación al reservar', () => {
  it('la hora va antes que el estado del vehículo al reservar (R1 antes que R2)', async () => {
    reloj = dic1('22:05');
    const res = await reservar('B-060', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(estado('B-060')).toBe('AVERIADO');
    expect(cuenta('reserva')).toBe(0);
  });
});
