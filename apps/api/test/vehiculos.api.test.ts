import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';
import { todosLosVehiculos } from '../src/repositorio.js';

let db: Database.Database;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
});

async function buscar(query: string): Promise<{ id: string; estacionId: string | null }[]> {
  const res = await request(createApp(db)).get(`/api/vehiculos${query}`);
  expect(res.status).toBe(200);
  return res.body;
}
const ids = (r: { id: string }[]) => r.map((v) => v.id);
const rango = (n: number) => Array.from({ length: n }, (_, i) => `P-${String(i + 1).padStart(3, '0')}`);

describe('GET /api/vehiculos', () => {
  it('repositorio devuelve los 80 vehículos de la semilla', async () => {
    expect(todosLosVehiculos(db)).toHaveLength(80);
    expect(await buscar('')).toHaveLength(80);
  });

  it('[US-3] CA1 patinetes con batería mínima 20: P-001 a P-017', async () => {
    const r = ids(await buscar('?tipo=PATINETE&bateriaMin=20'));
    expect(r).toEqual(rango(17));
    for (const id of ['P-018', 'P-019', 'P-020']) expect(r).not.toContain(id);
  });

  it('[US-3] CA2 bicis con filtro de batería: lista vacía', async () => {
    expect(await buscar('?tipo=BICI&bateriaMin=50')).toEqual([]);
  });

  it('[US-3] CA3 solo disponibles: 79 vehículos y sin B-060', async () => {
    const r = ids(await buscar('?soloDisponibles=true'));
    expect(r).toHaveLength(79);
    expect(r).not.toContain('B-060');
  });

  it('[US-3] CA4 estación y solo disponibles combinados con Y', async () => {
    expect(ids(await buscar('?estacionId=ST-08&soloDisponibles=true'))).toEqual([
      'B-056', 'B-057', 'B-058', 'B-059', 'P-019', 'P-020',
    ]);
  });

  it('[US-3] CA5 batería mínima sin tipo solo devuelve patinetes P-001 a P-013', async () => {
    expect(ids(await buscar('?bateriaMin=50'))).toEqual(rango(13));
  });

  it('[US-3] CA6 vehículos ordenados por id en ST-07', async () => {
    const r = await buscar('?estacionId=ST-07');
    expect(ids(r)).toEqual(['B-051', 'B-052', 'B-053', 'B-054', 'B-055', 'P-018']);
    expect(r.every((v) => v.estacionId === 'ST-07')).toBe(true);
  });

  function dejarP017Fuera() {
    db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-017'").run();
  }

  it('[US-3] CA7 filtrar por estado FUERA_DE_ESTACION devuelve solo P-017 con su zona', async () => {
    dejarP017Fuera();
    const r = await buscar('?estado=FUERA_DE_ESTACION');
    expect(ids(r)).toEqual(['P-017']);
    expect(r[0]).toMatchObject({
      estado: 'FUERA_DE_ESTACION',
      zonaId: 'Z-01',
      estacionId: null,
      zonaNombre: 'Explanada del Ágora',
    });
  });

  it('[US-3] CA8 solo disponibles excluye al vehículo fuera de estación', async () => {
    dejarP017Fuera();
    const r = ids(await buscar('?soloDisponibles=true'));
    expect(r).toHaveLength(78);
    expect(r).not.toContain('B-060');
    expect(r).not.toContain('P-017');
  });

  it('[US-3] CA9 filtrar por otro estado: AVERIADO devuelve solo B-060', async () => {
    expect(ids(await buscar('?estado=AVERIADO'))).toEqual(['B-060']);
  });

  it('[US-3] CA10 un vehículo en estación no tiene zona', async () => {
    const r = await buscar('?tipo=BICI&estacionId=ST-01');
    const b001 = r.find((v) => v.id === 'B-001');
    expect(b001).toMatchObject({ zonaId: null, zonaNombre: null });
  });

  async function patinete(estacionId: string, id: string) {
    const r = (await buscar(`?tipo=PATINETE&estacionId=${estacionId}`)) as unknown as {
      id: string;
      reservable: boolean;
      marca: string | null;
    }[];
    const v = r.find((x) => x.id === id);
    expect(v).toBeDefined();
    return v!;
  }

  it('[US-4] CA1 patinete con 19 % (P-018 en ST-07) no reservable y con marca batería baja', async () => {
    const v = await patinete('ST-07', 'P-018');
    expect(v.reservable).toBe(false);
    expect(v.marca).toBe('batería baja');
  });

  it('[US-4] CA2 patinete con 20 % (P-017 en ST-06) reservable y sin marca', async () => {
    const v = await patinete('ST-06', 'P-017');
    expect(v.reservable).toBe(true);
    expect(v.marca).toBeNull();
  });

  it('[US-4] CA3 patinete con batería suficiente (P-001 en ST-01) reservable y sin marca', async () => {
    const v = await patinete('ST-01', 'P-001');
    expect(v.reservable).toBe(true);
    expect(v.marca).toBeNull();
  });

  async function rechazada(query: string) {
    const res = await request(createApp(db)).get(`/api/vehiculos${query}`);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
    expect(typeof res.body.message).toBe('string');
    return res;
  }

  function dejarP001EnUso() {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'P-001'").run();
  }

  it('[US-5] CA1 estación inactiva ST-09: 200 y lista vacía', async () => {
    expect(await buscar('?estacionId=ST-09')).toEqual([]);
  });

  it('[US-5] CA2 vehículo en uso no aparece al filtrar por estación', async () => {
    dejarP001EnUso();
    expect(ids(await buscar('?estacionId=ST-01'))).not.toContain('P-001');
  });

  it('[US-5] CA3 vehículo en uso aparece en la lista general con estacionId null', async () => {
    dejarP001EnUso();
    const p = (await buscar('')).find((v) => v.id === 'P-001');
    expect(p).toBeDefined();
    expect(p!.estacionId).toBeNull();
  });

  it('[US-5] CA4 batería mínima por encima de 100: 422 FILTRO_INVALIDO', async () => {
    await rechazada('?bateriaMin=101');
  });

  it('[US-5] CA5 batería mínima no numérica: 422 FILTRO_INVALIDO', async () => {
    await rechazada('?bateriaMin=abc');
  });

  it('[US-5] CA6 tipo inválido: 422 FILTRO_INVALIDO sin eco del valor', async () => {
    const res = await rechazada('?tipo=MOTO');
    expect(JSON.stringify(res.body)).not.toContain('MOTO');
  });

  it('[US-5] CA4 batería negativa o vacía también es inválida', async () => {
    await rechazada('?bateriaMin=-1');
    await rechazada('?bateriaMin=');
  });
});

describe('GET /api/vehiculos · estado (CR1)', () => {
  const peticion = (q: string) => request(createApp(db)).get(`/api/vehiculos${q}`);

  it('[US-5] CA7 estado inválido: 422 FILTRO_INVALIDO sin eco del valor', async () => {
    const res = await peticion('?estado=ROTO');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
    expect(JSON.stringify(res.body)).not.toContain('ROTO');
  });

  it('[US-5] CA7 estado vacío también es inválido', async () => {
    const res = await peticion('?estado=');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
  });

  it('[US-5] CA7 los cinco estados válidos responden 200', async () => {
    for (const e of ['DISPONIBLE', 'RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION']) {
      expect((await peticion(`?estado=${e}`)).status).toBe(200);
    }
  });
});
