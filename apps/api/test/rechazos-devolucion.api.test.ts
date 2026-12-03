import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const hora = (t: string) => new Date(`2026-12-01T${t}Z`);

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = hora('08:10:00.000');
  app = createApp(db, { ahora: () => ahora });
});

const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacionId: string | null;
  };
const prestamo = (id: string) => db.prepare('SELECT * FROM prestamo WHERE id = ?').get(id);
const desbloquear = async () =>
  (await request(app).post('/api/vehiculos/B-001/desbloquear').set('X-Usuario-Id', 'u1')).body.id as string;
const devolver = (pid: string, estacionId: string, usuario: string) =>
  request(app).post(`/api/prestamos/${pid}/devolver`).set('X-Usuario-Id', usuario).send({ estacionId });

async function enCurso() {
  const pid = await desbloquear();
  ahora = hora('08:50:00.000');
  return { pid, antes: prestamo(pid), vehAntes: vehiculo('B-001') };
}

describe('Rechazos al devolver', () => {
  it('[US-28] CA1 otro usuario no puede devolver (NO_ES_TITULAR)', async () => {
    const { pid, antes, vehAntes } = await enCurso();
    const res = await devolver(pid, 'ST-05', 'u2');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(prestamo(pid)).toEqual(antes);
    expect(vehiculo('B-001')).toEqual(vehAntes);
    expect(vehiculo('B-001').estado).toBe('EN_USO');
  });

  it('[US-28] CA2 estación llena (ESTACION_LLENA)', async () => {
    const { pid, antes, vehAntes } = await enCurso();
    const otros = db
      .prepare("SELECT id FROM vehiculo WHERE estado = 'DISPONIBLE' AND estacion_id != 'ST-07' LIMIT 6")
      .all() as { id: string }[];
    for (const o of otros) db.prepare("UPDATE vehiculo SET estacion_id = 'ST-07' WHERE id = ?").run(o.id);
    const presentes = (
      db
        .prepare(
          "SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = 'ST-07' AND estado IN ('DISPONIBLE','RESERVADO','AVERIADO')",
        )
        .get() as { n: number }
    ).n;
    expect(presentes).toBe(12);
    const res = await devolver(pid, 'ST-07', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(prestamo(pid)).toEqual(antes);
    expect(vehiculo('B-001')).toEqual(vehAntes);
  });

  it('[US-28] CA3 estación en obras (ESTACION_NO_OPERATIVA)', async () => {
    const { pid, antes, vehAntes } = await enCurso();
    const res = await devolver(pid, 'ST-09', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    expect(prestamo(pid)).toEqual(antes);
    expect(vehiculo('B-001')).toEqual(vehAntes);
  });

  it('[US-28] CA4 estación inexistente (ESTACION_NO_OPERATIVA)', async () => {
    const { pid, antes, vehAntes } = await enCurso();
    const res = await devolver(pid, 'ST-99', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    expect(prestamo(pid)).toEqual(antes);
    expect(vehiculo('B-001')).toEqual(vehAntes);
  });

  it('[US-28] CA5 el titular se valida antes que la estación', async () => {
    const { pid, antes, vehAntes } = await enCurso();
    const res = await devolver(pid, 'ST-09', 'u2');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(prestamo(pid)).toEqual(antes);
    expect(vehiculo('B-001')).toEqual(vehAntes);
  });

  it('[US-28] CA6 devolver un préstamo finalizado (PRESTAMO_NO_EN_CURSO)', async () => {
    const pid = await desbloquear();
    ahora = hora('08:30:00.000');
    expect((await devolver(pid, 'ST-05', 'u1')).status).toBe(200);
    ahora = hora('08:50:00.000');
    const antes = prestamo(pid);
    const res = await devolver(pid, 'ST-05', 'u1');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_NO_EN_CURSO');
    expect(prestamo(pid)).toEqual(antes);
    expect((antes as { minutos: number }).minutos).toBe(20);
    expect(vehiculo('B-001')).toEqual({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
  });
});
