import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const hora = (t: string, dia = '2026-12-01') => new Date(`${dia}T${t}Z`);

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = hora('08:10:00.000');
  app = createApp(db, { ahora: () => ahora });
});

const reportar = (vehiculo: string, cuerpo: unknown, usuario: string | null = 'u1') => {
  const r = request(app).post(`/api/vehiculos/${vehiculo}/incidencias`);
  if (usuario) r.set('X-Usuario-Id', usuario);
  return r.send(cuerpo as object);
};
const nuevo = (tipo: string, descripcion: string) => ({ tipo, descripcion });
const estadoVehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacionId, zona_id AS zonaId FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacionId: string | null;
    zonaId: string | null;
  };
const incidenciasDe = (id: string) => db.prepare('SELECT id FROM incidencia WHERE vehiculo_id = ?').all(id);
const total = () => (db.prepare('SELECT COUNT(*) n FROM incidencia').get() as { n: number }).n;

/** Prepara una incidencia previa en el «Dado». */
let contador = 100;
const sembrarIncidencia = (
  usuario: string,
  vehiculo: string,
  tipo: string,
  estado = 'ABIERTA',
  creadaEn = '2026-12-01T07:00:00.000Z',
) => {
  const gravedad = tipo === 'FRENOS' || tipo === 'PINCHAZO' ? 'GRAVE' : 'LEVE';
  db.prepare(
    `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, estado, descripcion, creada_en, resuelta_en)
     VALUES (?, ?, ?, ?, ?, ?, 'Descripción previa', ?, NULL)`,
  ).run(`INC-${++contador}`, vehiculo, usuario, tipo, gravedad, estado, creadaEn);
};

describe('POST /api/vehiculos/:id/incidencias', () => {
  it('[US-40] CA1 BATERIA en bici: TIPO_NO_APLICABLE y sin incidencia', async () => {
    const res = await reportar('B-005', nuevo('BATERIA', 'Indicador sin carga'));
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('TIPO_NO_APLICABLE');
    expect(incidenciasDe('B-005')).toEqual([]);
  });

  it('[US-40] CA2 BATERIA en patinete: 201 LEVE ABIERTA', async () => {
    const res = await reportar('P-002', nuevo('BATERIA', 'La batería se agota rápido'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tipo: 'BATERIA', gravedad: 'LEVE', estado: 'ABIERTA' });
  });

  it.each([
    ['FRENOS', 'B-007', 'GRAVE'],
    ['PINCHAZO', 'B-008', 'GRAVE'],
    ['LUCES', 'B-009', 'LEVE'],
    ['CADENA', 'B-010', 'LEVE'],
    ['OTRO', 'B-011', 'LEVE'],
  ])('[US-40] CA3 la gravedad de %s en %s es %s', async (tipo, vehiculo, gravedad) => {
    const res = await reportar(vehiculo, nuevo(tipo, 'Descripción válida'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tipo, gravedad });
  });

  it('[US-40] CA4 la incidencia queda registrada', async () => {
    const res = await reportar('B-004', nuevo('LUCES', ' Luz trasera no enciende '));
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: 'INC-0002',
      vehiculoId: 'B-004',
      usuarioId: 'u1',
      tipo: 'LUCES',
      gravedad: 'LEVE',
      descripcion: 'Luz trasera no enciende',
      estado: 'ABIERTA',
      creadaEn: '2026-12-01T08:10:00.000Z',
      resueltaEn: null,
    });
    expect(db.prepare("SELECT estado, creada_en FROM incidencia WHERE id = 'INC-0002'").get()).toEqual({
      estado: 'ABIERTA',
      creada_en: '2026-12-01T08:10:00.000Z',
    });
  });

  it('[US-40] CA5 vehículo inexistente: 404', async () => {
    const res = await reportar('B-999', nuevo('LUCES', 'Luz trasera no enciende'));
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VEHICULO_NO_ENCONTRADO');
    expect(total()).toBe(1);
  });

  it('[US-40] CA6 sin usuario identificado: ROL_NO_AUTORIZADO 422', async () => {
    const res = await reportar('B-004', nuevo('LUCES', 'Luz trasera no enciende'), null);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(incidenciasDe('B-004')).toEqual([]);
  });

  it('[US-40] CA6 un usuario desconocido tampoco puede reportar', async () => {
    const res = await reportar('B-004', nuevo('LUCES', 'Luz trasera no enciende'), 'u99');
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-40] CA7 un :id mal formado es VEHICULO_NO_ENCONTRADO', async () => {
    const res = await reportar('B 1%20x', nuevo('LUCES', 'Luz trasera no enciende'));
    expect(res.status).toBe(404);
  });

  it('[US-40] CA8 tipo inválido, ausente o cuerpo mal formado: PETICION_INVALIDA', async () => {
    const roto = await reportar('B-004', nuevo('ROTO', 'Luz trasera no enciende'));
    expect(roto.status).toBe(422);
    expect(roto.body.code).toBe('PETICION_INVALIDA');
    const sinTipo = await reportar('B-004', { descripcion: 'Luz trasera no enciende' });
    expect(sinTipo.body.code).toBe('PETICION_INVALIDA');
    const malFormado = await request(app)
      .post('/api/vehiculos/B-004/incidencias')
      .set('X-Usuario-Id', 'u1')
      .set('Content-Type', 'application/json')
      .send('{"tipo":');
    expect(malFormado.status).toBe(422);
    expect(malFormado.body.code).toBe('PETICION_INVALIDA');
    const sinCuerpo = await request(app).post('/api/vehiculos/B-004/incidencias').set('X-Usuario-Id', 'u1');
    expect(sinCuerpo.body.code).toBe('PETICION_INVALIDA');
    expect(incidenciasDe('B-004')).toEqual([]);
  });

  it('[US-40] CA8 usuario y vehículo se comprueban antes que el cuerpo', async () => {
    const r1 = await request(app)
      .post('/api/vehiculos/B-004/incidencias')
      .set('Content-Type', 'application/json')
      .send('{"tipo":');
    expect(r1.body.code).toBe('ROL_NO_AUTORIZADO');
    const r2 = await request(app)
      .post('/api/vehiculos/B-999/incidencias')
      .set('X-Usuario-Id', 'u1')
      .set('Content-Type', 'application/json')
      .send('{"tipo":');
    expect(r2.body.code).toBe('VEHICULO_NO_ENCONTRADO');
  });

  it('[US-40] CA9 OPERARIO y GESTOR también pueden reportar', async () => {
    expect((await reportar('B-004', nuevo('LUCES', 'Luz trasera no enciende'), 'u4')).status).toBe(201);
    const res = await reportar('B-004', nuevo('LUCES', 'Luz trasera no enciende'), 'u5');
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('ABIERTA');
  });

  it('[US-40] CA10 descripción inválida antes que tipo no aplicable', async () => {
    const res = await reportar('B-005', nuevo('BATERIA', 'mal'));
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-40] CA11 la semilla incluye INC-0001 sobre B-060', () => {
    expect(db.prepare("SELECT vehiculo_id, tipo, estado FROM incidencia WHERE id = 'INC-0001'").get()).toEqual({
      vehiculo_id: 'B-060',
      tipo: 'FRENOS',
      estado: 'ABIERTA',
    });
  });

  it('[US-41] CA1 descripción corta', async () => {
    const res = await reportar('B-005', nuevo('OTRO', 'mal'));
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DESCRIPCION_INVALIDA');
    expect(incidenciasDe('B-005')).toEqual([]);
  });

  it('[US-41] CA2 cuatro caracteres no bastan', async () => {
    expect((await reportar('B-005', nuevo('OTRO', 'Rota'))).body.code).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-41] CA3 cinco caracteres es el mínimo', async () => {
    const res = await reportar('B-005', nuevo('OTRO', 'Ruido'));
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('ABIERTA');
  });

  it('[US-41] CA4 doscientos caracteres es el máximo', async () => {
    expect((await reportar('B-005', nuevo('OTRO', 'a'.repeat(200)))).status).toBe(201);
  });

  it('[US-41] CA5 doscientos un caracteres no se admite', async () => {
    expect((await reportar('B-005', nuevo('OTRO', 'a'.repeat(201)))).body.code).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-41] CA6 sin descripción', async () => {
    expect((await reportar('B-005', { tipo: 'OTRO' })).body.code).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-41] CA7 descripción de solo espacios', async () => {
    expect((await reportar('B-005', nuevo('OTRO', '     '))).body.code).toBe('DESCRIPCION_INVALIDA');
    expect(incidenciasDe('B-005')).toEqual([]);
  });

  it('[US-44] CA1 duplicada: INCIDENCIA_DUPLICADA 409 y no crea nada', async () => {
    sembrarIncidencia('u1', 'B-004', 'LUCES');
    const res = await reportar('B-004', nuevo('LUCES', 'Sigue sin encender'));
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INCIDENCIA_DUPLICADA');
    expect(incidenciasDe('B-004')).toHaveLength(1);
  });

  it('[US-44] CA2 el mismo tipo en otro vehículo se admite', async () => {
    sembrarIncidencia('u1', 'B-004', 'LUCES');
    expect((await reportar('B-005', nuevo('LUCES', 'Luz trasera no enciende'))).status).toBe(201);
  });

  it('[US-44] CA3 otro tipo en el mismo vehículo se admite', async () => {
    sembrarIncidencia('u1', 'B-004', 'LUCES');
    expect((await reportar('B-004', nuevo('CADENA', 'Cadena suelta al pedalear'))).status).toBe(201);
  });

  it('[US-44] CA4 otro usuario puede reportar lo mismo', async () => {
    sembrarIncidencia('u1', 'B-004', 'LUCES');
    expect((await reportar('B-004', nuevo('LUCES', 'Luz trasera no enciende'), 'u2')).status).toBe(201);
  });

  it('[US-44] CA5 una incidencia en reparación sigue siendo duplicada', async () => {
    sembrarIncidencia('u1', 'B-004', 'LUCES', 'EN_REPARACION');
    expect((await reportar('B-004', nuevo('LUCES', 'Sigue sin encender'))).body.code).toBe('INCIDENCIA_DUPLICADA');
  });

  it('[US-44] CA6 una incidencia resuelta permite reportar de nuevo', async () => {
    sembrarIncidencia('u1', 'B-004', 'LUCES', 'RESUELTA');
    const res = await reportar('B-004', nuevo('LUCES', 'Vuelve a fallar la luz'));
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('ABIERTA');
  });

  const cuatro = () => {
    for (const v of ['B-004', 'B-005', 'B-007', 'B-008']) sembrarIncidencia('u1', v, 'LUCES');
  };
  const cinco = (estado = 'ABIERTA', creadaEn?: string) => {
    for (const v of ['B-004', 'B-005', 'B-007', 'B-008', 'B-009']) sembrarIncidencia('u1', v, 'LUCES', estado, creadaEn);
  };

  it('[US-45] CA1 la quinta incidencia del día se admite', async () => {
    cuatro();
    expect((await reportar('B-009', nuevo('LUCES', 'Luz trasera no enciende'))).status).toBe(201);
  });

  it('[US-45] CA2 la sexta incidencia del día se rechaza', async () => {
    cinco();
    const res = await reportar('B-010', nuevo('LUCES', 'Luz trasera no enciende'));
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('LIMITE_INCIDENCIAS');
    expect(incidenciasDe('B-010')).toEqual([]);
  });

  it('[US-45] CA3 al día siguiente se puede volver a reportar', async () => {
    cinco();
    ahora = hora('08:10:00.000', '2026-12-02');
    expect((await reportar('B-010', nuevo('LUCES', 'Luz trasera no enciende'))).status).toBe(201);
  });

  it('[US-45] CA3 el día se cuenta en Europe/Madrid (23:30Z del 1-dic ya es el 2-dic en Madrid)', async () => {
    cinco('ABIERTA', '2026-12-01T22:30:00.000Z');
    ahora = hora('22:45:00.000');
    expect((await reportar('B-010', nuevo('LUCES', 'Luz trasera no enciende'))).body.code).toBe('LIMITE_INCIDENCIAS');
    ahora = hora('23:10:00.000');
    expect((await reportar('B-010', nuevo('LUCES', 'Luz trasera no enciende'))).status).toBe(201);
  });

  it('[US-45] CA4 el límite es por usuario', async () => {
    cinco();
    expect((await reportar('B-010', nuevo('LUCES', 'Luz trasera no enciende'), 'u2')).status).toBe(201);
  });

  it('[US-45] CA5 las incidencias resueltas también cuentan', async () => {
    cinco('RESUELTA');
    expect((await reportar('B-010', nuevo('LUCES', 'Luz trasera no enciende'))).body.code).toBe('LIMITE_INCIDENCIAS');
  });

  it('[US-45] CA6 una incidencia rechazada no cuenta', async () => {
    cuatro();
    expect((await reportar('B-009', nuevo('LUCES', 'mal'))).body.code).toBe('DESCRIPCION_INVALIDA');
    expect((await reportar('B-009', nuevo('LUCES', 'Luz trasera no enciende'))).status).toBe(201);
  });

  it('[US-45] CA7 duplicada y límite a la vez: primero la duplicada', async () => {
    cinco();
    const res = await reportar('B-004', nuevo('LUCES', 'Sigue sin encender'));
    expect(res.body.code).toBe('INCIDENCIA_DUPLICADA');
  });
});

describe('estado del vehículo y de la reserva', () => {
  const reservarB020 = async () => {
    const r = await request(app).post('/api/vehiculos/B-020/reservar').set('X-Usuario-Id', 'u2');
    expect(r.status).toBe(201);
  };

  it('[US-42] CA1 una avería grave pasa el vehículo a AVERIADO y lo mantiene en su estación', async () => {
    const res = await reportar('B-003', nuevo('PINCHAZO', 'Rueda delantera pinchada'));
    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-003')).toMatchObject({ estado: 'AVERIADO', estacionId: 'ST-01' });
  });

  it('[US-42] CA2 una avería leve no cambia el vehículo', async () => {
    await reportar('B-004', nuevo('LUCES', 'Luz trasera no enciende'));
    expect(estadoVehiculo('B-004').estado).toBe('DISPONIBLE');
  });

  it('[US-42] CA3 una avería grave anula la reserva y libera al usuario', async () => {
    await reservarB020();
    const res = await reportar('B-020', nuevo('FRENOS', 'Freno suelto sin fuerza'));
    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-020').estado).toBe('AVERIADO');
    expect(db.prepare("SELECT estado FROM reserva WHERE vehiculo_id = 'B-020'").get()).toEqual({ estado: 'CANCELADA' });
    const des = await request(app).post('/api/vehiculos/B-020/desbloquear').set('X-Usuario-Id', 'u2');
    expect(des.status).toBe(409);
    expect(des.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    // La reserva cancelada no cuenta para PRESTAMO_ACTIVO.
    const otra = await request(app).post('/api/vehiculos/B-021/reservar').set('X-Usuario-Id', 'u2');
    expect(otra.status).toBe(201);
    // El mantenimiento no cambia una reserva cancelada.
    const mant = await request(app).post('/api/mantenimiento/ejecutar').set('X-Usuario-Id', 'u5');
    expect(mant.status).toBe(200);
    ahora = hora('09:10:00.000');
    await request(app).post('/api/mantenimiento/ejecutar').set('X-Usuario-Id', 'u5');
    expect(db.prepare("SELECT estado FROM reserva WHERE vehiculo_id = 'B-020'").get()).toEqual({ estado: 'CANCELADA' });
    expect(estadoVehiculo('B-020').estado).toBe('AVERIADO');
  });

  it('[US-42] CA4 una avería grave en un vehículo en uso no corta el viaje', async () => {
    const d = await request(app).post('/api/vehiculos/B-006/desbloquear').set('X-Usuario-Id', 'u1');
    expect(d.status).toBe(201);
    const res = await reportar('B-006', nuevo('FRENOS', 'Freno trasero sin respuesta'), 'u2');
    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-006').estado).toBe('EN_USO');
    expect(db.prepare('SELECT estado FROM prestamo WHERE id = ?').get(d.body.id)).toEqual({ estado: 'EN_CURSO' });
  });

  it('[US-42] CA5 una avería leve no anula la reserva', async () => {
    await reservarB020();
    await reportar('B-020', nuevo('LUCES', 'Luz delantera floja'));
    expect(estadoVehiculo('B-020').estado).toBe('RESERVADO');
    expect(db.prepare("SELECT estado FROM reserva WHERE vehiculo_id = 'B-020'").get()).toEqual({ estado: 'ACTIVA' });
  });

  it('[US-42] CA6 una avería leve no cambia un vehículo en uso', async () => {
    await request(app).post('/api/vehiculos/B-006/desbloquear').set('X-Usuario-Id', 'u1');
    await reportar('B-006', nuevo('LUCES', 'Luz delantera floja'), 'u2');
    expect(estadoVehiculo('B-006').estado).toBe('EN_USO');
  });

  it('[US-42] CA7 una avería grave sobre un vehículo ya averiado lo deja averiado', async () => {
    const res = await reportar('B-060', nuevo('PINCHAZO', 'Rueda trasera pinchada'));
    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-060').estado).toBe('AVERIADO');
  });

  it('[US-42] CA8 la ficha muestra el vehículo averiado y no reservable', async () => {
    await reportar('B-003', nuevo('PINCHAZO', 'Rueda delantera pinchada'));
    const ficha = await request(app).get('/api/estaciones/ST-01').set('X-Usuario-Id', 'u2');
    const v = (ficha.body.vehiculos as { id: string; estado: string; reservable: boolean }[]).find((x) => x.id === 'B-003');
    expect(v).toMatchObject({ estado: 'AVERIADO', reservable: false });
  });

  it('[US-42] CA9 una avería grave sobre un vehículo fuera de estación conserva la zona', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'B-012'").run();
    const res = await reportar('B-012', nuevo('PINCHAZO', 'Rueda trasera pinchada'));
    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-012')).toEqual({ estado: 'AVERIADO', estacionId: null, zonaId: 'Z-01' });
  });
});
