import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Madrid es CET (UTC+1) desde el 25-oct-2026 y CEST (UTC+2) antes.
const madrid = (dia: number, hhmm: string, mes = 11) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, mes - 1, dia, h - (mes < 11 ? 2 : 1), m));
};

let n = 0;
/** Siembra un préstamo excedido de u1 que terminó en `fin`. */
const excesoDeU1 = (fin: Date) => {
  n++;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, inicio, fin, minutos,
                           estado, excedido, importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, 'B-010', 'u1', 'ST-01', 'ST-01', ?, ?, 300, 'FINALIZADO', 1, 600, 500, NULL)`,
  ).run(`PR-T${n}`, `BC-T${n}X`, new Date(fin.getTime() - 300 * 60_000).toISOString(), fin.toISOString());
};

const desbloquear = (usuario: string, vehiculo: string) =>
  request(app).post(`/api/vehiculos/${vehiculo}/desbloquear`).set('X-Usuario-Id', usuario);
const estado = (id: string) => (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;

beforeEach(() => {
  n = 0;
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => ahora });
});

describe('Bloqueo por excesos (semilla de u3)', () => {
  it('[US-36] CA1 el 25-nov a las 09:10 u3 no puede desbloquear', async () => {
    ahora = madrid(25, '09:10');
    const res = await desbloquear('u3', 'B-001');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
    expect(estado('B-001')).toBe('DISPONIBLE');
  });

  it('[US-36] CA2 el 27-nov a las 09:59 sigue bloqueada', async () => {
    ahora = madrid(27, '09:59');
    const res = await desbloquear('u3', 'B-001');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-36] CA3 el 27-nov a las 10:00 desbloquea', async () => {
    ahora = madrid(27, '10:00');
    const res = await desbloquear('u3', 'B-001');
    expect(res.status).toBe(201);
    expect(estado('B-001')).toBe('EN_USO');
  });

  it('[US-36] CA4 un solo exceso no bloquea', async () => {
    ahora = madrid(25, '09:10');
    excesoDeU1(madrid(20, '10:00'));
    const res = await desbloquear('u1', 'B-003');
    expect(res.status).toBe(201);
    expect(estado('B-003')).toBe('EN_USO');
  });

  it('[US-36] CA5 dos excesos a 30 días exactos bloquean', async () => {
    ahora = madrid(1, '09:10');
    // 1-oct y 31-oct a las 10:00 Madrid: hay 30 días y una hora de reloj de pared por el cambio horario,
    // así que se fijan en UTC los 30 días exactos entre ambos instantes.
    const b = madrid(31, '10:00', 10);
    excesoDeU1(new Date(b.getTime() - 30 * 24 * 3_600_000));
    excesoDeU1(b);
    const res = await desbloquear('u1', 'B-003');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-36] CA6 dos excesos a más de 30 días no bloquean', async () => {
    ahora = madrid(2, '09:10');
    excesoDeU1(madrid(1, '10:00', 10));
    excesoDeU1(madrid(1, '10:00'));
    const res = await desbloquear('u1', 'B-003');
    expect(res.status).toBe(201);
    expect(estado('B-003')).toBe('EN_USO');
  });
});
