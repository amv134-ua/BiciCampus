import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Noviembre/diciembre 2026: CET (UTC+1).
const madrid = (mes: number, dia: number, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, mes - 1, dia, h - 1, m));
};
const hoy = (hhmm: string) => madrid(12, 1, hhmm);

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = hoy('09:40');
  app = createApp(db, { ahora: () => ahora });
});

let n = 0;
const insertarLibre = (fin: Date) => {
  n++;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, zona_destino_id,
                           inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, 'P-018', 'u2', 'ST-01', NULL, 'Z-01', ?, ?, 20, 'FINALIZADO', 0, 0, 100, NULL)`,
  ).run(`PR-L${n}`, `BC-L${n}X`, new Date(fin.getTime() - 20 * 60_000).toISOString(), fin.toISOString());
};
const previas = (...fines: Date[]) => fines.forEach(insertarLibre);

const desbloquear = async () =>
  (await request(app).post('/api/vehiculos/P-017/desbloquear').set('X-Usuario-Id', 'u2')).body.id as string;
const devolver = (pid: string, zonaId: string) =>
  request(app).post(`/api/prestamos/${pid}/devolver`).set('X-Usuario-Id', 'u2').send({ zonaId });
const estadoVehiculo = () => (db.prepare("SELECT estado FROM vehiculo WHERE id = 'P-017'").get() as { estado: string }).estado;
const estadoPrestamo = (id: string) => (db.prepare('SELECT estado FROM prestamo WHERE id = ?').get(id) as { estado: string }).estado;

const esperarRechazo = async (pid: string, zonaId: string, code: string, status: number) => {
  const res = await devolver(pid, zonaId);
  expect(res.status).toBe(status);
  expect(res.body.code).toBe(code);
  expect(estadoVehiculo()).toBe('EN_USO');
  expect(estadoPrestamo(pid)).toBe('EN_CURSO');
};
const esperarLibre = async (pid: string) => {
  const res = await devolver(pid, 'Z-03');
  expect(res.status).toBe(200);
  expect(estadoVehiculo()).toBe('FUERA_DE_ESTACION');
  expect(db.prepare("SELECT zona_id AS z FROM vehiculo WHERE id = 'P-017'").get()).toEqual({ z: 'Z-03' });
};

describe('Límite de devoluciones libres en 168 horas', () => {
  it('[US-11] CA1 la cuarta devolución libre en 168 h se bloquea', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'), madrid(11, 26, '09:00'));
    const pid = await desbloquear();
    ahora = hoy('09:50');
    await esperarRechazo(pid, 'Z-03', 'DEVOLUCION_LIBRE_BLOQUEADA', 409);
  });

  it('[US-11] CA2 la tercera devolución libre en 168 h se acepta', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'));
    const pid = await desbloquear();
    ahora = hoy('09:50');
    await esperarLibre(pid);
  });

  it('[US-11] CA3 zona prohibida con el cupo agotado: ZONA_PROHIBIDA', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'), madrid(11, 26, '09:00'));
    const pid = await desbloquear();
    ahora = hoy('09:50');
    await esperarRechazo(pid, 'Z-02', 'ZONA_PROHIBIDA', 422);
  });

  it('[US-11] CA4 una devolución anterior fuera de las 168 h no cuenta', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'), madrid(11, 23, '09:00'));
    const pid = await desbloquear();
    ahora = hoy('09:50');
    await esperarLibre(pid);
  });

  it('[US-11] CA5 una devolución anterior en el instante límite no cuenta', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'), madrid(11, 24, '09:50'));
    const pid = await desbloquear();
    ahora = hoy('09:50');
    await esperarLibre(pid);
  });

  it('[US-11] CA6 una devolución anterior un minuto dentro de las 168 h sí cuenta', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'), madrid(11, 24, '09:51'));
    const pid = await desbloquear();
    ahora = hoy('09:50');
    await esperarRechazo(pid, 'Z-03', 'DEVOLUCION_LIBRE_BLOQUEADA', 409);
  });

  it('[US-11] CA7 las devoluciones rechazadas no cuentan', async () => {
    previas(madrid(11, 30, '10:00'), madrid(11, 28, '18:00'));
    const pid = await desbloquear();
    ahora = hoy('09:45');
    await esperarRechazo(pid, 'Z-02', 'ZONA_PROHIBIDA', 422);
    ahora = hoy('09:50');
    await esperarLibre(pid);
  });
});
