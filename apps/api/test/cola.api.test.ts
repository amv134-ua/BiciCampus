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

const SEMILLA = 'INC-0001'; // B-060, FRENOS, GRAVE, ABIERTA
const cola = (usuario: string | undefined, query = '') => {
  const r = request(app).get(`/api/incidencias${query}`);
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const patch = (id: string, cuerpo: unknown, usuario: string | null = 'u4') => {
  const r = request(app).patch(`/api/incidencias/${id}`);
  return (usuario ? r.set('X-Usuario-Id', usuario) : r).send(cuerpo as object);
};
const reportar = (vehiculo: string, tipo: string, usuario = 'u1') =>
  request(app)
    .post(`/api/vehiculos/${vehiculo}/incidencias`)
    .set('X-Usuario-Id', usuario)
    .send({ tipo, descripcion: 'Descripción de la avería' });
const insertar = (id: string, vehiculo: string, tipo: string, gravedad: string, estado: string, creadaEn: string) =>
  db
    .prepare(
      `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, estado, descripcion, creada_en, resuelta_en)
       VALUES (?, ?, 'u1', ?, ?, ?, 'Descripción preparada', ?, NULL)`,
    )
    .run(id, vehiculo, tipo, gravedad, estado, creadaEn);
const estadoInc = (id: string) =>
  db.prepare('SELECT estado, resuelta_en AS resueltaEn FROM incidencia WHERE id = ?').get(id) as {
    estado: string;
    resueltaEn: string | null;
  };
const veh = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId, zona_id AS zonaId, bateria FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacionId: string | null;
    zonaId: string | null;
    bateria: number | null;
  };
const ids = (body: { vehiculoId: string }[]) => body.map((i) => i.vehiculoId);

describe('cola del operario: consulta', () => {
  it('[US-46] CA1 un USUARIO no ve la cola', async () => {
    const res = await cola('u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(Array.isArray(res.body)).toBe(false);
  });

  it('[US-46] CA2 el GESTOR tampoco', async () => {
    const res = await cola('u5');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-46] CA10 sin cabecera (o usuario desconocido) ROL_NO_AUTORIZADO con 422', async () => {
    const res = await cola(undefined);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect((await cola('u99')).body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-46] CA3 cola de la semilla', async () => {
    const res = await cola('u4', '?estado=ABIERTA');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        id: SEMILLA,
        vehiculoId: 'B-060',
        usuarioId: 'u2',
        tipo: 'FRENOS',
        gravedad: 'GRAVE',
        descripcion: 'Freno trasero sin respuesta',
        estado: 'ABIERTA',
        creadaEn: '2026-11-29T09:00:00.000Z',
        resueltaEn: null,
      },
    ]);
  });

  it('[US-46] CA4 la gravedad va antes que la antigüedad', async () => {
    insertar('INC-0002', 'B-004', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-28T09:00:00.000Z');
    expect(ids((await cola('u4', '?estado=ABIERTA')).body)).toEqual(['B-060', 'B-004']);
  });

  it('[US-46] CA5 con la misma gravedad, por antigüedad', async () => {
    insertar('INC-0002', 'B-005', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-30T09:00:00.000Z');
    insertar('INC-0003', 'B-004', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-28T09:00:00.000Z');
    expect(ids((await cola('u4', '?estado=ABIERTA')).body)).toEqual(['B-060', 'B-004', 'B-005']);
  });

  it('[US-46] CA11 misma gravedad y fecha: la de id menor primero', async () => {
    insertar('INC-0009', 'B-005', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-28T09:00:00.000Z');
    insertar('INC-0002', 'B-004', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-28T09:00:00.000Z');
    expect(ids((await cola('u4', '?estado=ABIERTA')).body)).toEqual(['B-060', 'B-004', 'B-005']);
  });

  it('[US-46] CA6 filtro por estado', async () => {
    db.prepare("UPDATE incidencia SET estado = 'EN_REPARACION' WHERE id = ?").run(SEMILLA);
    insertar('INC-0002', 'B-004', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-28T09:00:00.000Z');
    expect(ids((await cola('u4', '?estado=EN_REPARACION')).body)).toEqual(['B-060']);
  });

  it('[US-46] CA7 estado de filtro inválido', async () => {
    for (const q of ['?estado=PENDIENTE', '?estado=']) {
      const res = await cola('u4', q);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('FILTRO_INVALIDO');
    }
    // El rol va antes que el filtro.
    expect((await cola('u1', '?estado=PENDIENTE')).body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-46] CA9 sin filtro se devuelven todas, también las resueltas', async () => {
    db.prepare("UPDATE incidencia SET estado = 'EN_REPARACION' WHERE id = ?").run(SEMILLA);
    insertar('INC-0002', 'B-004', 'LUCES', 'LEVE', 'ABIERTA', '2026-11-28T09:00:00.000Z');
    insertar('INC-0003', 'B-005', 'LUCES', 'LEVE', 'RESUELTA', '2026-11-27T09:00:00.000Z');
    expect(ids((await cola('u4')).body)).toEqual(['B-060', 'B-005', 'B-004']);
  });
});

describe('cola del operario: cambio de estado', () => {
  it('[US-47] CA1 saltar de ABIERTA a RESUELTA es TRANSICION_INVALIDA y no cambia nada', async () => {
    const res = await patch(SEMILLA, { estado: 'RESUELTA' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
    expect(estadoInc(SEMILLA)).toEqual({ estado: 'ABIERTA', resueltaEn: null });
    expect(veh('B-060').estado).toBe('AVERIADO');
  });

  it('[US-47] CA2 tomar la incidencia', async () => {
    const res = await patch(SEMILLA, { estado: 'EN_REPARACION' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: SEMILLA, estado: 'EN_REPARACION', resueltaEn: null });
    expect(estadoInc(SEMILLA).estado).toBe('EN_REPARACION');
    expect(veh('B-060').estado).toBe('AVERIADO');
  });

  it('[US-47] CA3 volver atrás es TRANSICION_INVALIDA', async () => {
    db.prepare("UPDATE incidencia SET estado = 'EN_REPARACION' WHERE id = ?").run(SEMILLA);
    const res = await patch(SEMILLA, { estado: 'ABIERTA' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
    expect(estadoInc(SEMILLA).estado).toBe('EN_REPARACION');
  });

  it('[US-47] CA4 una resuelta no se reabre', async () => {
    db.prepare("UPDATE incidencia SET estado = 'RESUELTA' WHERE id = ?").run(SEMILLA);
    const res = await patch(SEMILLA, { estado: 'EN_REPARACION' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
    expect(estadoInc(SEMILLA).estado).toBe('RESUELTA');
  });

  it('[US-47] CA5 mismo estado es TRANSICION_INVALIDA', async () => {
    const res = await patch(SEMILLA, { estado: 'ABIERTA' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
  });

  it('[US-47] CA6 solo el operario cambia el estado', async () => {
    for (const u of ['u1', 'u5', null]) {
      const res = await patch(SEMILLA, { estado: 'EN_REPARACION' }, u);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    }
    expect(estadoInc(SEMILLA).estado).toBe('ABIERTA');
  });

  it('[US-47] CA7 incidencia inexistente (o id mal formado)', async () => {
    for (const id of ['INC-9999', 'a%20b', 'x'.repeat(40)]) {
      const res = await patch(id, { estado: 'EN_REPARACION' });
      expect(res.status).toBe(404);
      expect(res.body.code).toBe('INCIDENCIA_NO_ENCONTRADA');
    }
  });

  it('[US-47] CA9 estado inválido o ausente es PETICION_INVALIDA', async () => {
    for (const cuerpo of [{ estado: 'CERRADA' }, {}]) {
      const res = await patch(SEMILLA, cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    const mal = await request(app)
      .patch(`/api/incidencias/${SEMILLA}`)
      .set('X-Usuario-Id', 'u4')
      .set('Content-Type', 'application/json')
      .send('{ no es json');
    expect(mal.status).toBe(422);
    expect(mal.body.code).toBe('PETICION_INVALIDA');
    expect(estadoInc(SEMILLA).estado).toBe('ABIERTA');
  });
});

describe('cola del operario: efectos de resolver', () => {
  const resolver = async (id: string) => {
    expect((await patch(id, { estado: 'EN_REPARACION' })).status).toBe(200);
    return patch(id, { estado: 'RESUELTA' });
  };
  const ficha = async (est: string) =>
    (await request(app).get(`/api/estaciones/${est}`)).body.vehiculos as {
      id: string;
      estado: string;
      reservable: boolean;
      marca: string | null;
    }[];

  it('[US-48] CA1 resolver B-060 lo devuelve a DISPONIBLE en ST-08', async () => {
    const res = await resolver(SEMILLA);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'RESUELTA', resueltaEn: ahora.toISOString() });
    expect(veh('B-060')).toMatchObject({ estado: 'DISPONIBLE', estacionId: 'ST-08' });
    expect(estadoInc(SEMILLA).resueltaEn).toBe('2026-12-01T08:10:00.000Z');
  });

  it('[US-48] CA2 si quedan graves sin resolver sigue averiado', async () => {
    const r = await reportar('B-060', 'PINCHAZO');
    expect(r.status).toBe(201);
    await resolver(SEMILLA);
    expect(veh('B-060').estado).toBe('AVERIADO');
    await resolver(r.body.id);
    expect(veh('B-060')).toMatchObject({ estado: 'DISPONIBLE', estacionId: 'ST-08' });
  });

  it('[US-48] CA3 resolver una leve no libera el vehículo averiado', async () => {
    const r = await reportar('B-060', 'LUCES');
    expect(r.status).toBe(201);
    await resolver(r.body.id);
    expect(veh('B-060').estado).toBe('AVERIADO');
    expect(estadoInc(SEMILLA).estado).toBe('ABIERTA');
  });

  it('[US-48] CA4 resolver una leve en un vehículo disponible no lo cambia', async () => {
    const r = await reportar('B-004', 'LUCES');
    await resolver(r.body.id);
    expect(veh('B-004')).toMatchObject({ estado: 'DISPONIBLE', estacionId: 'ST-01' });
  });

  it('[US-48] CA5 resolver la batería deja el patinete al 100 %', async () => {
    const r = await reportar('P-018', 'BATERIA');
    expect(r.status).toBe(201);
    expect(veh('P-018').bateria).toBe(19);
    await resolver(r.body.id);
    expect(veh('P-018')).toMatchObject({ estado: 'DISPONIBLE', bateria: 100 });
    const p = (await ficha('ST-07')).find((v) => v.id === 'P-018')!;
    expect(p.reservable).toBe(true);
    expect(p.marca).toBeNull();
  });

  it('[US-48] CA6 la batería se recarga aunque siga averiado', async () => {
    const f = await reportar('P-002', 'FRENOS');
    const b = await reportar('P-002', 'BATERIA');
    expect(f.status).toBe(201);
    expect(b.status).toBe(201);
    expect(veh('P-002')).toMatchObject({ estado: 'AVERIADO', bateria: 96 });
    await resolver(b.body.id);
    expect(veh('P-002')).toMatchObject({ estado: 'AVERIADO', bateria: 100 });
  });

  it('[US-48] CA7 la ficha muestra el vehículo disponible tras resolver', async () => {
    expect((await ficha('ST-08')).find((v) => v.id === 'B-060')!.estado).toBe('AVERIADO');
    await resolver(SEMILLA);
    expect((await ficha('ST-08')).find((v) => v.id === 'B-060')!.estado).toBe('DISPONIBLE');
  });

  it('[US-48] CA8 última grave con el vehículo fuera de estación: vuelve a FUERA_DE_ESTACION en su zona', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'AVERIADO', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'B-012'").run();
    insertar('INC-0002', 'B-012', 'FRENOS', 'GRAVE', 'EN_REPARACION', '2026-11-30T09:00:00.000Z');
    expect((await patch('INC-0002', { estado: 'RESUELTA' })).status).toBe(200);
    expect(veh('B-012')).toMatchObject({ estado: 'FUERA_DE_ESTACION', estacionId: null, zonaId: 'Z-01' });
  });

  it('[US-48] CA9 última grave con el vehículo en uso: sigue EN_USO y al devolver queda DISPONIBLE', async () => {
    const d = await request(app).post('/api/vehiculos/B-006/desbloquear').set('X-Usuario-Id', 'u1');
    expect(d.status).toBe(201);
    insertar('INC-0002', 'B-006', 'FRENOS', 'GRAVE', 'EN_REPARACION', '2026-11-30T09:00:00.000Z');
    expect((await patch('INC-0002', { estado: 'RESUELTA' })).status).toBe(200);
    expect(veh('B-006').estado).toBe('EN_USO');
    expect(db.prepare('SELECT estado FROM prestamo WHERE id = ?').get(d.body.id)).toEqual({ estado: 'EN_CURSO' });
    ahora = hora('09:30');
    const dev = await request(app)
      .post(`/api/prestamos/${d.body.id}/devolver`)
      .set('X-Usuario-Id', 'u1')
      .send({ estacionId: 'ST-05' });
    expect(dev.status).toBe(200);
    expect(veh('B-006')).toMatchObject({ estado: 'DISPONIBLE', estacionId: 'ST-05' });
  });

  it('[US-48] un rechazo no cambia la incidencia ni el vehículo', async () => {
    const antes = veh('B-060');
    await patch(SEMILLA, { estado: 'RESUELTA' });
    expect(veh('B-060')).toEqual(antes);
    expect(estadoInc(SEMILLA)).toEqual({ estado: 'ABIERTA', resueltaEn: null });
  });
});
