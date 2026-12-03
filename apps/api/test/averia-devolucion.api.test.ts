import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const hora = (hhmmMadrid: string) => {
  const [h, m] = hhmmMadrid.split(':').map(Number);
  return new Date(Date.UTC(2026, 11, 1, h! - 1, m!, 0, 0));
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = hora('09:10');
  app = createApp(db, { ahora: () => ahora });
});

const desbloquear = async (vehiculo = 'B-006', usuario = 'u1') =>
  (await request(app).post(`/api/vehiculos/${vehiculo}/desbloquear`).set('X-Usuario-Id', usuario)).body.id as string;
const reportar = (vehiculo: string, tipo: string, usuario = 'u1') =>
  request(app)
    .post(`/api/vehiculos/${vehiculo}/incidencias`)
    .set('X-Usuario-Id', usuario)
    .send({ tipo, descripcion: 'Descripción de la avería' });
const devolver = (pid: string, estacionId = 'ST-05', usuario = 'u1') =>
  request(app).post(`/api/prestamos/${pid}/devolver`).set('X-Usuario-Id', usuario).send({ estacionId });
const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacionId: string | null;
  };

describe('devolución con avería grave', () => {
  it('[US-43] CA1 en marcha: viaje sin cobro y vehículo averiado en ST-05', async () => {
    const pid = await desbloquear();
    ahora = hora('09:15');
    expect((await reportar('B-006', 'FRENOS')).status).toBe(201);
    ahora = hora('09:22');
    const res = await devolver(pid);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ minutos: 12, importeCent: 0, recargoCent: 0, totalCent: 0 });
    expect(vehiculo('B-006')).toEqual({ estado: 'AVERIADO', estacionId: 'ST-05' });
  });

  it('[US-43] CA2 un viaje que costaría dinero sale gratis', async () => {
    const pid = await desbloquear();
    ahora = hora('09:20');
    await reportar('B-006', 'FRENOS');
    ahora = hora('09:56');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ minutos: 46, importeCent: 0, recargoCent: 0, totalCent: 0 });
  });

  it('[US-43] CA3 un viaje excedido sin cobro conserva la marca de exceso', async () => {
    const pid = await desbloquear();
    ahora = hora('11:00');
    await reportar('B-006', 'PINCHAZO');
    ahora = hora('13:30');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ minutos: 260, importeCent: 0, recargoCent: 0, totalCent: 0, excedido: true });
  });

  it('[US-43] CA4 una avería leve no exime del cobro ni averia el vehículo', async () => {
    const pid = await desbloquear();
    ahora = hora('09:20');
    await reportar('B-006', 'LUCES');
    ahora = hora('09:56');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ minutos: 46, importeCent: 100 });
    expect(vehiculo('B-006')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
  });

  it('[US-43] CA5 una avería grave de otro usuario averia el vehículo pero no exime del cobro', async () => {
    const pid = await desbloquear();
    ahora = hora('09:20');
    await reportar('B-006', 'FRENOS', 'u2');
    ahora = hora('09:56');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ minutos: 46, importeCent: 100 });
    expect(vehiculo('B-006')).toEqual({ estado: 'AVERIADO', estacionId: 'ST-05' });
  });

  it('[US-43] CA6 una avería reportada tras devolver no cambia el viaje', async () => {
    const pid = await desbloquear();
    ahora = hora('09:56');
    await devolver(pid);
    expect(vehiculo('B-006').estado).toBe('DISPONIBLE');
    expect((await reportar('B-006', 'FRENOS')).status).toBe(201);
    expect(db.prepare('SELECT estado, importe_cent AS importeCent FROM prestamo WHERE id = ?').get(pid)).toEqual({
      estado: 'FINALIZADO',
      importeCent: 100,
    });
    expect(vehiculo('B-006').estado).toBe('AVERIADO');
  });

  it('[US-43] CA7 el vehículo averiado devuelto no se puede reservar ni desbloquear', async () => {
    const pid = await desbloquear();
    ahora = hora('09:15');
    await reportar('B-006', 'FRENOS');
    ahora = hora('09:22');
    await devolver(pid);
    const r = await request(app).post('/api/vehiculos/B-006/reservar').set('X-Usuario-Id', 'u2');
    expect(r.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    const d = await request(app).post('/api/vehiculos/B-006/desbloquear').set('X-Usuario-Id', 'u2');
    expect(d.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-43] CA8 una avería grave sobre otro vehículo no cambia el vehículo devuelto ni el cobro', async () => {
    const pid = await desbloquear();
    ahora = hora('09:20');
    await reportar('B-007', 'FRENOS');
    ahora = hora('09:56');
    const res = await devolver(pid);
    expect(res.body).toMatchObject({ minutos: 46, importeCent: 100 });
    expect(vehiculo('B-006')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
  });

  it('[US-43] CA9 resolver la última avería grave con el vehículo en uso lo deja disponible', async () => {
    const pid = await desbloquear();
    ahora = hora('09:20');
    await reportar('B-006', 'FRENOS');
    db.prepare("UPDATE incidencia SET estado = 'RESUELTA' WHERE vehiculo_id = 'B-006'").run();
    expect(vehiculo('B-006').estado).toBe('EN_USO');
    ahora = hora('09:56');
    await devolver(pid);
    expect(vehiculo('B-006')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
  });

  it('[US-43] un rechazo de la devolución no cambia el vehículo ni crea cobro', async () => {
    const pid = await desbloquear();
    ahora = hora('09:15');
    await reportar('B-006', 'FRENOS');
    ahora = hora('09:22');
    const res = await devolver(pid, 'ST-09');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    expect(vehiculo('B-006')).toEqual({ estado: 'EN_USO', estacionId: null });
    expect(db.prepare('SELECT estado, importe_cent AS importeCent FROM prestamo WHERE id = ?').get(pid)).toEqual({
      estado: 'EN_CURSO',
      importeCent: null,
    });
  });
});
