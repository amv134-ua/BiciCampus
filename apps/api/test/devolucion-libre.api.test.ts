import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const hora = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, 11, 1, h - 1, m));
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = hora('09:40');
  app = createApp(db, { ahora: () => ahora });
});

const desbloquear = async (veh: string, usuario = 'u1') =>
  (await request(app).post(`/api/vehiculos/${veh}/desbloquear`).set('X-Usuario-Id', usuario)).body.id as string;
const devolver = (pid: string, cuerpo: object, usuario = 'u1') =>
  request(app).post(`/api/prestamos/${pid}/devolver`).set('X-Usuario-Id', usuario).send(cuerpo);
const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId, zona_id AS zonaId, bateria FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacionId: string | null;
    zonaId: string | null;
    bateria: number | null;
  };

describe('Devolución libre', () => {
  it('[US-7] CA1 devuelve P-017 en Z-01', async () => {
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-01' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      estado: 'FINALIZADO',
      importeCent: 200,
      recargoCent: 100,
      totalCent: 300,
      estacionDestinoId: null,
      zonaDestinoId: 'Z-01',
    });
    expect(vehiculo('P-017')).toEqual({ estado: 'FUERA_DE_ESTACION', estacionId: null, zonaId: 'Z-01', bateria: 17 });
  });

  it('[US-7] CA2 una bici en zona libre se rechaza sin cambios', async () => {
    const pid = await desbloquear('B-001');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-01' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DEVOLUCION_LIBRE_NO_PERMITIDA');
    expect(vehiculo('B-001').estado).toBe('EN_USO');
    expect(db.prepare('SELECT estado FROM prestamo WHERE id = ?').get(pid)).toEqual({ estado: 'EN_CURSO' });
  });

  it('[US-7] CA3 con BONO_PLUS el recargo no se descuenta', async () => {
    const pid = await desbloquear('P-017', 'u2');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-03' }, 'u2');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ importeCent: 100, recargoCent: 100, totalCent: 200 });
  });

  it('[US-7] CA4 el recargo no cuenta para el tope diario', async () => {
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, zona_destino_id,
                             inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
       VALUES ('PR-T001', 'BC-T001', 'B-010', 'u1', 'ST-01', 'ST-01', NULL, '2026-12-01T07:00:00.000Z', '2026-12-01T08:00:00.000Z',
               60, 'FINALIZADO', 0, 600, 0, NULL)`,
    ).run();
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-01' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ importeCent: 0, recargoCent: 100, totalCent: 100 });
  });

  it('[US-7] CA5 un préstamo excedido suma ambos recargos', async () => {
    ahora = hora('09:10');
    const pid = await desbloquear('P-017');
    ahora = hora('13:30');
    const res = await devolver(pid, { zonaId: 'Z-01' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ minutos: 260, importeCent: 600, recargoCent: 600, totalCent: 1200 });
  });

  it('[US-7] un cuerpo con estación y zona a la vez es PETICION_INVALIDA', async () => {
    const pid = await desbloquear('B-001');
    const res = await devolver(pid, { estacionId: 'ST-02', zonaId: 'Z-01' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(vehiculo('B-001').estado).toBe('EN_USO');
  });
});
