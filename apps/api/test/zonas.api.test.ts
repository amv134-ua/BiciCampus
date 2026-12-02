import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  app = createApp(db);
});

const listar = async () => (await request(app).get('/api/zonas')).body as { id: string; nombre: string; tipo: string }[];

describe('GET /api/zonas', () => {
  it('[US-6] CA1 devuelve las zonas semilla con nombre y tipo', async () => {
    const res = await request(app).get('/api/zonas');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { id: 'Z-01', nombre: 'Explanada del Ágora', tipo: 'LIBRE' },
      { id: 'Z-02', nombre: 'Paseo peatonal del Rectorado', tipo: 'PROHIBIDA' },
      { id: 'Z-03', nombre: 'Aparcamiento ETSID', tipo: 'LIBRE' },
    ]);
  });
});

describe('POST /api/zonas', () => {
  it('[US-6] CA2 el GESTOR crea una zona', async () => {
    const res = await request(app)
      .post('/api/zonas')
      .set('X-Usuario-Id', 'u5')
      .send({ nombre: 'Zona de prueba', tipo: 'LIBRE' });
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^Z-\d{2,}$/);
    expect(res.body.nombre).toBe('Zona de prueba');
    expect(res.body.tipo).toBe('LIBRE');
  });

  it('[US-6] CA3 otro rol no puede crear zonas', async () => {
    for (const u of ['u1', 'u4']) {
      const res = await request(app)
        .post('/api/zonas')
        .set('X-Usuario-Id', u)
        .send({ nombre: 'Zona de prueba', tipo: 'LIBRE' });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    }
    expect(await listar()).toHaveLength(3);
  });

  it('[US-6] CA4 la zona creada aparece al consultar las zonas', async () => {
    await request(app).post('/api/zonas').set('X-Usuario-Id', 'u5').send({ nombre: 'Zona de prueba', tipo: 'LIBRE' });
    const zonas = await listar();
    expect(zonas).toHaveLength(4);
    expect(zonas.slice(0, 3).map((z) => z.id)).toEqual(['Z-01', 'Z-02', 'Z-03']);
    expect(zonas[3]).toMatchObject({ nombre: 'Zona de prueba', tipo: 'LIBRE' });
  });

  it('recorta el nombre y permite nombres repetidos con ids distintos', async () => {
    const a = await request(app).post('/api/zonas').set('X-Usuario-Id', 'u5').send({ nombre: '  Zona de prueba  ', tipo: 'LIBRE' });
    const b = await request(app).post('/api/zonas').set('X-Usuario-Id', 'u5').send({ nombre: '  Zona de prueba  ', tipo: 'LIBRE' });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(a.body.nombre).toBe('Zona de prueba');
    expect(b.body.nombre).toBe('Zona de prueba');
    expect(a.body.id).not.toBe(b.body.id);
  });

  it('tras Z-99 el siguiente id es Z-100 y se lista después', async () => {
    db.prepare('INSERT INTO zona (id, nombre, tipo) VALUES (?, ?, ?)').run('Z-99', 'Última', 'LIBRE');
    const res = await request(app).post('/api/zonas').set('X-Usuario-Id', 'u5').send({ nombre: 'N', tipo: 'LIBRE' });
    expect(res.body.id).toBe('Z-100');
    const ids = (await listar()).map((z) => z.id);
    expect(ids.indexOf('Z-100')).toBeGreaterThan(ids.indexOf('Z-99'));
  });

  describe('cuerpo inválido', () => {
    const casos: [string, unknown][] = [
      ['nombre vacío', { nombre: '', tipo: 'LIBRE' }],
      ['nombre solo de espacios', { nombre: '   ', tipo: 'LIBRE' }],
      ['tipo OTRA', { nombre: 'X', tipo: 'OTRA' }],
      ['sin tipo', { nombre: 'X' }],
    ];
    for (const [nombre, cuerpo] of casos) {
      it(`${nombre}: 422 PETICION_INVALIDA y no crea zona`, async () => {
        const res = await request(app).post('/api/zonas').set('X-Usuario-Id', 'u5').send(cuerpo as object);
        expect(res.status).toBe(422);
        expect(res.body.code).toBe('PETICION_INVALIDA');
        expect(typeof res.body.message).toBe('string');
        expect(await listar()).toHaveLength(3);
      });
    }

    it('JSON mal formado: 422 PETICION_INVALIDA y no crea zona', async () => {
      const res = await request(app)
        .post('/api/zonas')
        .set('X-Usuario-Id', 'u5')
        .set('Content-Type', 'application/json')
        .send('{"nombre": ');
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
      expect(typeof res.body.message).toBe('string');
      expect(await listar()).toHaveLength(3);
    });

    it('sin cuerpo: 422 PETICION_INVALIDA y no crea zona', async () => {
      const res = await request(app).post('/api/zonas').set('X-Usuario-Id', 'u5');
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
      expect(typeof res.body.message).toBe('string');
      expect(await listar()).toHaveLength(3);
    });
  });

  describe('usuario no identificado', () => {
    it('sin cabecera X-Usuario-Id: 422 ROL_NO_AUTORIZADO y no crea zona', async () => {
      const res = await request(app).post('/api/zonas').send({ nombre: 'X', tipo: 'LIBRE' });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
      expect(await listar()).toHaveLength(3);
    });

    it('X-Usuario-Id u9: 422 ROL_NO_AUTORIZADO y no crea zona', async () => {
      const res = await request(app).post('/api/zonas').set('X-Usuario-Id', 'u9').send({ nombre: 'X', tipo: 'LIBRE' });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
      expect(await listar()).toHaveLength(3);
    });

    it('el rol se comprueba antes que el cuerpo (JSON roto con u1)', async () => {
      const res = await request(app)
        .post('/api/zonas')
        .set('X-Usuario-Id', 'u1')
        .set('Content-Type', 'application/json')
        .send('{roto');
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    });
  });
});
