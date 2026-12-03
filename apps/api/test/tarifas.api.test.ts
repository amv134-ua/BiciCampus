import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Madrid en diciembre es UTC+1 (09:10 Madrid = 08:10Z); en noviembre también (CET).
const instante = (iso: string) => new Date(iso);

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = instante('2026-12-01T08:10:00.000Z');
  app = createApp(db, { ahora: () => ahora });
});

const desbloquear = async (vehiculo: string, usuario: string) => {
  const r = await request(app).post(`/api/vehiculos/${vehiculo}/desbloquear`).set('X-Usuario-Id', usuario);
  expect(r.status).toBe(201);
  return r.body.id as string;
};
const devolver = (pid: string, usuario: string, estacionId = 'ST-01') =>
  request(app).post(`/api/prestamos/${pid}/devolver`).set('X-Usuario-Id', usuario).send({ estacionId });

/** Estado previo: un préstamo FINALIZADO del usuario con ese importe, devuelto en `fin` (UTC). */
let seq = 0;
function pagadoAntes(usuario: string, importeCent: number, recargoCent: number, fin: string, excedido = false) {
  seq += 1;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, inicio, fin, minutos,
                           estado, excedido, importe_cent, recargo_cent)
     VALUES (?, ?, 'B-050', ?, 'ST-01', 'ST-01', ?, ?, 60, 'FINALIZADO', ?, ?, ?)`,
  ).run(`PR-9${seq}`, `BC-ZZ${seq}`, usuario, '2026-11-01T00:00:00.000Z', fin, excedido ? 1 : 0, importeCent, recargoCent);
}

async function viaje(vehiculo: string, usuario: string, inicio: string, fin: string, estacion = 'ST-01') {
  ahora = instante(inicio);
  const pid = await desbloquear(vehiculo, usuario);
  ahora = instante(fin);
  const res = await devolver(pid, usuario, estacion);
  expect(res.status).toBe(200);
  return res.body as Record<string, unknown>;
}

describe('tarifa estándar (API)', () => {
  it('[US-31] CA1 bici gratis', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:40:00Z');
    expect(b).toMatchObject({ minutos: 30, importeCent: 0, recargoCent: 0, totalCent: 0, bonoAplicado: null });
  });
  it('[US-31] CA2 primer bloque', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:41:00Z');
    expect(b).toMatchObject({ minutos: 31, importeCent: 50, recargoCent: 0, totalCent: 50, bonoAplicado: null });
  });
  it('[US-31] CA3 bloques', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:56:00Z');
    expect(b).toMatchObject({ minutos: 46, importeCent: 100 });
  });
  it('[US-31] CA4 los segundos cuentan como un minuto más', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:40:01Z');
    expect(b).toMatchObject({ minutos: 31, importeCent: 50 });
  });
  it('[US-31] CA5 patinete', async () => {
    const b = await viaje('P-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:20:00Z');
    expect(b).toMatchObject({ minutos: 10, importeCent: 200 });
  });
  it('[US-31] CA6 un bloque completo de 15 minutos extra', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:55:00Z');
    expect(b).toMatchObject({ minutos: 45, importeCent: 50 });
  });
  it('[US-31] CA7 la respuesta incluye los importes y el préstamo los guarda', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:41:00Z');
    expect(b).toMatchObject({ importeCent: 50, recargoCent: 0, totalCent: 50, bonoAplicado: null });
    expect(
      db.prepare('SELECT importe_cent AS i, recargo_cent AS r, bono_aplicado AS b FROM prestamo WHERE id = ?').get(b.id),
    ).toEqual({ i: 50, r: 0, b: null });
  });
  it('[US-31] CA8 un rechazo no guarda importes y el préstamo sigue EN_CURSO con campos nulos', async () => {
    const pid = await desbloquear('B-001', 'u1');
    const res = await devolver(pid, 'u2');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(
      db
        .prepare('SELECT estado, importe_cent AS i, recargo_cent AS r, bono_aplicado AS b FROM prestamo WHERE id = ?')
        .get(pid),
    ).toEqual({ estado: 'EN_CURSO', i: null, r: null, b: null });
  });
});

describe('ventajas del bono (API)', () => {
  it('[US-32] CA1 bono Plus en bici', async () => {
    const b = await viaje('B-002', 'u2', '2026-12-01T08:10:00Z', '2026-12-01T09:40:00Z');
    expect(b).toMatchObject({ minutos: 90, importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-32] CA2 bono Plus en patinete', async () => {
    const b = await viaje('P-001', 'u2', '2026-12-01T08:10:00Z', '2026-12-01T08:20:00Z');
    expect(b).toMatchObject({ minutos: 10, importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-32] CA3 bono caducado', async () => {
    const b = await viaje('B-001', 'u3', '2026-12-01T08:10:00Z', '2026-12-01T09:10:00Z');
    expect(b).toMatchObject({ minutos: 60, importeCent: 100, bonoAplicado: null });
  });
  it('[US-32] CA4 bono básico en bici', async () => {
    db.prepare("INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES ('BN-900', 'u1', 'BASICO', '2026-12-01', '2026-12-30')").run();
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T09:20:00Z');
    expect(b).toMatchObject({ minutos: 70, importeCent: 50, bonoAplicado: 'BASICO' });
  });
  it('[US-32] CA5 el bono básico no cambia el patinete', async () => {
    db.prepare("INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES ('BN-900', 'u1', 'BASICO', '2026-12-01', '2026-12-30')").run();
    const b = await viaje('P-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:20:00Z');
    expect(b).toMatchObject({ minutos: 10, importeCent: 200 });
  });
  it('[US-32] CA6 el 50 % redondea .5 hacia arriba', async () => {
    const b = await viaje('P-001', 'u2', '2026-12-01T08:10:00Z', '2026-12-01T08:21:00Z');
    expect(b).toMatchObject({ minutos: 11, importeCent: 108 });
  });
});

describe('bono vigente al inicio (API)', () => {
  it('[US-33] CA1 el bono del inicio cubre un viaje que acaba tras su caducidad', async () => {
    const b = await viaje('B-001', 'u3', '2026-11-30T20:30:00Z', '2026-11-30T23:30:00Z');
    expect(b).toMatchObject({ minutos: 180, importeCent: 400, bonoAplicado: 'BASICO' });
  });
  it('[US-33] CA2 un bono que empieza después del inicio no se aplica', async () => {
    db.prepare("INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES ('BN-900', 'u1', 'PLUS', '2026-12-02', '2027-01-01')").run();
    const b = await viaje('B-001', 'u1', '2026-12-01T20:30:00Z', '2026-12-01T23:30:00Z');
    expect(b).toMatchObject({ minutos: 180, importeCent: 500, bonoAplicado: null });
  });
  it('[US-33] CA3 el día desde está incluido', async () => {
    const b = await viaje('B-002', 'u2', '2026-11-15T08:10:00Z', '2026-11-15T09:40:00Z');
    expect(b).toMatchObject({ minutos: 90, importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-33] CA4 el día hasta está incluido', async () => {
    const b = await viaje('B-002', 'u2', '2026-12-14T08:10:00Z', '2026-12-14T09:40:00Z');
    expect(b).toMatchObject({ minutos: 90, importeCent: 100, bonoAplicado: 'PLUS' });
  });
  it('[US-33] CA5 el día siguiente a hasta ya no hay bono', async () => {
    const b = await viaje('B-002', 'u2', '2026-12-15T08:10:00Z', '2026-12-15T09:40:00Z');
    expect(b).toMatchObject({ minutos: 90, importeCent: 200, bonoAplicado: null });
  });
});

describe('tope diario (API)', () => {
  it('[US-34] CA1 tope', async () => {
    pagadoAntes('u1', 500, 0, '2026-12-01T07:00:00Z');
    const b = await viaje('P-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:20:00Z');
    expect(b).toMatchObject({ importeCent: 100 });
  });
  it('[US-34] CA2 tope ya alcanzado', async () => {
    pagadoAntes('u1', 600, 0, '2026-12-01T07:00:00Z');
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:50:00Z');
    expect(b).toMatchObject({ importeCent: 0, totalCent: 0 });
  });
  it('[US-34] CA3 el viaje llega justo al tope', async () => {
    pagadoAntes('u1', 400, 0, '2026-12-01T07:00:00Z');
    const b = await viaje('P-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T08:20:00Z');
    expect(b).toMatchObject({ importeCent: 200 });
  });
  it('[US-34] CA4 el día es el de la devolución', async () => {
    pagadoAntes('u1', 600, 0, '2026-11-30T12:00:00Z');
    const b = await viaje('B-001', 'u1', '2026-11-30T20:55:00Z', '2026-11-30T23:05:00Z');
    expect(b).toMatchObject({ minutos: 130, importeCent: 350 });
  });
  it('[US-34] CA5 el tope se aplica después del bono', async () => {
    pagadoAntes('u2', 550, 0, '2026-12-01T07:00:00Z');
    const b = await viaje('P-001', 'u2', '2026-12-01T08:10:00Z', '2026-12-01T08:20:00Z');
    expect(b).toMatchObject({ importeCent: 50, bonoAplicado: 'PLUS' });
  });
});

describe('recargo por exceso (API)', () => {
  it('[US-35] CA1 recargo', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T12:30:00Z', 'ST-05');
    expect(b).toMatchObject({ excedido: true, importeCent: 600, recargoCent: 500, totalCent: 1100 });
  });
  it('[US-35] CA2 sin exceso no hay recargo', async () => {
    const b = await viaje('B-001', 'u1', '2026-12-01T08:10:00Z', '2026-12-01T12:10:00Z', 'ST-05');
    expect(b).toMatchObject({ recargoCent: 0, importeCent: 600, totalCent: 600 });
  });
  it('[US-35] CA3 el recargo no cuenta para el tope', async () => {
    pagadoAntes('u1', 100, 500, '2026-12-01T12:00:00Z', true);
    const b = await viaje('P-001', 'u1', '2026-12-01T13:00:00Z', '2026-12-01T13:10:00Z');
    expect(b).toMatchObject({ importeCent: 200, recargoCent: 0 });
  });
  it('[US-35] CA4 el descuento del bono no rebaja el recargo', async () => {
    const b = await viaje('P-001', 'u2', '2026-12-01T08:10:00Z', '2026-12-01T12:30:00Z', 'ST-05');
    expect(b).toMatchObject({ importeCent: 600, recargoCent: 500, totalCent: 1100, bonoAplicado: 'PLUS' });
  });
});
