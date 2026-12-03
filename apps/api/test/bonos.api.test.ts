import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

// Martes 1-dic-2026, 09:10 Europe/Madrid (CET, UTC+1).
const AHORA = new Date('2026-12-01T08:10:00.000Z');

let db: Database.Database;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db, { ahora: () => AHORA });
});

const contratar = (ruta: string, usuario: string | undefined, cuerpo: unknown) => {
  const r = request(app).post(`/api/usuarios/${ruta}/bonos`);
  return (usuario ? r.set('X-Usuario-Id', usuario) : r).send(cuerpo as object);
};
const bonosDe = (u: string) => db.prepare('SELECT id, tipo, desde, hasta FROM bono WHERE usuario_id = ? ORDER BY id').all(u);
const totalBonos = () => (db.prepare('SELECT COUNT(*) AS n FROM bono').get() as { n: number }).n;

describe('POST /api/usuarios/:id/bonos', () => {
  it('[US-37] CA1 un bono solapado con el PLUS de u2 es BONO_YA_ACTIVO (409)', async () => {
    const antes = totalBonos();
    const res = await contratar('u2', 'u2', { tipo: 'BONO_BASICO', desde: '2026-12-10' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BONO_YA_ACTIVO');
    expect(typeof res.body.message).toBe('string');
    expect(totalBonos()).toBe(antes);
  });

  it('[US-37] CA2 un bono desde el 30-nov es FECHA_NO_PERMITIDA (422) y u1 sigue sin bono', async () => {
    const res = await contratar('u1', 'u1', { tipo: 'BONO_PLUS', desde: '2026-11-30' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FECHA_NO_PERMITIDA');
    expect(bonosDe('u1')).toEqual([]);
  });

  it('[US-37] CA3 contratar un BONO_PLUS desde hoy responde 201 con hasta a 29 días', async () => {
    const res = await contratar('u1', 'u1', { tipo: 'BONO_PLUS', desde: '2026-12-01' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 'BN-003', usuarioId: 'u1', tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' });
    expect(bonosDe('u1')).toEqual([{ id: 'BN-003', tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' }]);
  });

  it('[US-37] CA4 un bono ya vigente hoy es BONO_YA_ACTIVO (409)', async () => {
    const res = await contratar('u2', 'u2', { tipo: 'BONO_PLUS', desde: '2026-12-01' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BONO_YA_ACTIVO');
  });

  it('[US-37] CA5 empezar cuando acaba el vigente sigue siendo BONO_YA_ACTIVO (409)', async () => {
    const antes = totalBonos();
    const res = await contratar('u2', 'u2', { tipo: 'BONO_PLUS', desde: '2026-12-15' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BONO_YA_ACTIVO');
    expect(totalBonos()).toBe(antes);
  });

  it('[US-37] CA6 contratar el bono de otro usuario es NO_ES_TITULAR (422) y no guarda nada', async () => {
    const antes = totalBonos();
    const res = await contratar('u2', 'u1', { tipo: 'BONO_PLUS', desde: '2026-12-01' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(totalBonos()).toBe(antes);
    expect(bonosDe('u2')).toHaveLength(1);
  });

  it('[US-37] CA6 sin cabecera o con un usuario desconocido es ROL_NO_AUTORIZADO (422)', async () => {
    const sin = await contratar('u1', undefined, { tipo: 'BONO_PLUS', desde: '2026-12-01' });
    expect(sin.status).toBe(422);
    expect(sin.body.code).toBe('ROL_NO_AUTORIZADO');
    const desconocido = await contratar('u1', 'u9', { tipo: 'BONO_PLUS', desde: '2026-12-01' });
    expect(desconocido.status).toBe(422);
    expect(desconocido.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(bonosDe('u1')).toEqual([]);
  });

  it('[US-37] CA7 con el BASICO caducado, u3 contrata un BONO_BASICO desde el 1-dic', async () => {
    const res = await contratar('u3', 'u3', { tipo: 'BONO_BASICO', desde: '2026-12-01' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ usuarioId: 'u3', tipo: 'BASICO', desde: '2026-12-01', hasta: '2026-12-30' });
  });

  it('[US-37] CA8 el tipo también se acepta como PLUS', async () => {
    const res = await contratar('u1', 'u1', { tipo: 'PLUS', desde: '2026-12-01' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' });
  });

  it('[US-37] CA9 un tipo inválido es PETICION_INVALIDA (422) y no guarda nada', async () => {
    const res = await contratar('u1', 'u1', { tipo: 'TRIMESTRAL', desde: '2026-12-01' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(bonosDe('u1')).toEqual([]);
  });

  it('[US-37] CA10 una fecha ausente, con otro formato o inexistente es PETICION_INVALIDA (422)', async () => {
    for (const cuerpo of [
      { tipo: 'BONO_PLUS' },
      { tipo: 'BONO_PLUS', desde: '01/12/2026' },
      { tipo: 'BONO_PLUS', desde: '2026-02-30' },
      { tipo: 'BONO_PLUS', desde: 20261201 },
      {},
    ]) {
      const res = await contratar('u1', 'u1', cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    expect(bonosDe('u1')).toEqual([]);
  });

  it('[US-37] CA10 un cuerpo que no es JSON es PETICION_INVALIDA (422)', async () => {
    const res = await request(app)
      .post('/api/usuarios/u1/bonos')
      .set('X-Usuario-Id', 'u1')
      .set('Content-Type', 'application/json')
      .send('{no es json');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
  });

  it('[US-37] CA11 el titular se comprueba antes que la fecha', async () => {
    const res = await contratar('u2', 'u1', { tipo: 'BONO_PLUS', desde: '2026-11-30' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
  });

  it('[US-37] CA11 el titular se comprueba antes que el cuerpo', async () => {
    const res = await contratar('u2', 'u1', { tipo: 'TRIMESTRAL' });
    expect(res.body.code).toBe('NO_ES_TITULAR');
  });

  it('[US-37] el cuerpo se valida antes que la fecha y la fecha antes que el bono activo', async () => {
    expect((await contratar('u2', 'u2', { tipo: 'TRIMESTRAL', desde: '2026-11-30' })).body.code).toBe('PETICION_INVALIDA');
    expect((await contratar('u2', 'u2', { tipo: 'BONO_PLUS', desde: '2026-11-30' })).body.code).toBe('FECHA_NO_PERMITIDA');
  });

  it('[US-37] dos contrataciones seguidas: la segunda se rechaza por solapada y no se guarda', async () => {
    const a = await contratar('u1', 'u1', { tipo: 'BONO_BASICO', desde: '2026-12-01' });
    expect(a.body.id).toBe('BN-003');
    const b = await contratar('u1', 'u1', { tipo: 'BONO_PLUS', desde: '2026-12-20' });
    expect(b.status).toBe(409);
    expect(bonosDe('u1')).toHaveLength(1);
  });
});
