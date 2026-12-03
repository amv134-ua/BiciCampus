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
const estadoVehiculo = (id: string) => (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;
const prestamo = (id: string) =>
  db.prepare('SELECT estado, estacion_destino_id AS e, zona_destino_id AS z FROM prestamo WHERE id = ?').get(id) as {
    estado: string;
    e: string | null;
    z: string | null;
  };

describe('Rechazos de la devolución libre', () => {
  it('[US-8] CA1 una zona prohibida se rechaza sin cambios', async () => {
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-02' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ZONA_PROHIBIDA');
    expect(estadoVehiculo('P-017')).toBe('EN_USO');
    expect(prestamo(pid)).toEqual({ estado: 'EN_CURSO', e: null, z: null });
  });

  it('[US-8] CA4 una bici en zona prohibida: manda la restricción de tipo', async () => {
    const pid = await desbloquear('B-001');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-02' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DEVOLUCION_LIBRE_NO_PERMITIDA');
    expect(estadoVehiculo('B-001')).toBe('EN_USO');
    expect(prestamo(pid).estado).toBe('EN_CURSO');
  });

  it('[US-8] CA6 otro titular en una devolución libre', async () => {
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-02' }, 'u2');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(estadoVehiculo('P-017')).toBe('EN_USO');
    expect(prestamo(pid)).toEqual({ estado: 'EN_CURSO', e: null, z: null });
  });

  it('[US-8] CA7 una zona inexistente se rechaza con 404 sin cambios', async () => {
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, { zonaId: 'Z-99' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ZONA_NO_ENCONTRADA');
    expect(estadoVehiculo('P-017')).toBe('EN_USO');
    expect(prestamo(pid)).toEqual({ estado: 'EN_CURSO', e: null, z: null });
  });

  it('[US-8] CA8 estación y zona a la vez es PETICION_INVALIDA sin cambios', async () => {
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, { estacionId: 'ST-05', zonaId: 'Z-01' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(estadoVehiculo('P-017')).toBe('EN_USO');
    expect(prestamo(pid).estado).toBe('EN_CURSO');
  });

  it('[US-8] CA9 ni estación ni zona es PETICION_INVALIDA sin cambios', async () => {
    const pid = await desbloquear('P-017');
    ahora = hora('09:50');
    const res = await devolver(pid, {});
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(estadoVehiculo('P-017')).toBe('EN_USO');
    expect(prestamo(pid).estado).toBe('EN_CURSO');
  });
});
