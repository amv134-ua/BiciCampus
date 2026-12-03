import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Martes 1-dic-2026 (CET, UTC+1): 09:10 Madrid = 08:10Z.
const madrid = (hhmm: string, dia = '2026-12-01') => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(`${dia}T00:00:00.000Z`);
  d.setUTCHours(h - 1, m);
  return d;
};

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  ahora = madrid('09:10');
  app = createApp(db, { ahora: () => ahora });
});

const panel = (usuario: string | null = 'u5') => {
  const r = request(app).get('/api/panel');
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};

/** Viaje real: desbloquea en `desde` y, si se indica, devuelve en `hasta`. */
const viaje = async (usuario: string, vehiculo: string, desde: Date, devolver?: { estacion: string; en: Date }) => {
  ahora = desde;
  const u = await request(app).post(`/api/vehiculos/${vehiculo}/desbloquear`).set('X-Usuario-Id', usuario);
  expect(u.status).toBe(201);
  if (devolver) {
    ahora = devolver.en;
    const d = await request(app)
      .post(`/api/prestamos/${u.body.id}/devolver`)
      .set('X-Usuario-Id', usuario)
      .send({ estacionId: devolver.estacion });
    expect(d.status).toBe(200);
  }
};

let contador = 0;
/** Salida preparada en el «Dado» con SQL directo. */
const sembrarSalidas = (estacion: string, n: number, inicio: string) => {
  for (let i = 0; i < n; i++) {
    contador++;
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, zona_destino_id,
                             inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
       VALUES (?, ?, 'B-020', 'u1', ?, ?, NULL, ?, ?, 10, 'FINALIZADO', 0, 0, 0, NULL)`,
    ).run(`PR-T${contador}`, `BC-T${String(contador).padStart(3, '0')}`, estacion, estacion, inicio, inicio);
  }
};
const averiar = (where = '1 = 1') => db.prepare(`UPDATE vehiculo SET estado = 'AVERIADO' WHERE ${where}`).run();
const estadoIncidencia = (estado: string) => db.prepare("UPDATE incidencia SET estado = ? WHERE id = 'INC-0001'").run(estado);

const CAMPOS = [
  'disponibilidadPct',
  'incidenciasAbiertas',
  'ingresosHoyCent',
  'tareasAbiertas',
  'tiempoMedioResolucionMin',
  'topEstaciones',
  'vehiculosDisponibles',
  'vehiculosOperativos',
  'viajesHoy',
];

describe('GET /api/panel · acceso y forma', () => {
  it('[US-49] CA1 panel semilla', async () => {
    const res = await panel();
    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(CAMPOS);
    expect(res.body).toEqual({
      disponibilidadPct: 100,
      vehiculosDisponibles: 79,
      vehiculosOperativos: 79,
      viajesHoy: 0,
      ingresosHoyCent: 0,
      incidenciasAbiertas: { total: 1, graves: 1, leves: 0 },
      topEstaciones: [],
      tareasAbiertas: 0,
      tiempoMedioResolucionMin: 0,
    });
  });

  it('[US-49] CA3 un usuario no gestor no ve el panel', async () => {
    const res = await panel('u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(res.body.disponibilidadPct).toBeUndefined();
  });

  it('[US-49] CA4 el operario tampoco', async () => {
    const res = await panel('u4');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-49] CA9 sin usuario identificado', async () => {
    const res = await panel(null);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });
});

describe('GET /api/panel · disponibilidad', () => {
  it('[US-49] CA2 panel con viaje', async () => {
    await viaje('u1', 'B-001', ahora);
    const res = await panel();
    expect(res.body).toMatchObject({ disponibilidadPct: 98.7, vehiculosDisponibles: 78, vehiculosOperativos: 79, viajesHoy: 1 });
  });

  it('[US-49] CA5 los vehículos averiados no cuentan en el denominador', async () => {
    const r = await request(app)
      .post('/api/vehiculos/B-003/incidencias')
      .set('X-Usuario-Id', 'u1')
      .send({ tipo: 'PINCHAZO', descripcion: 'Rueda pinchada' });
    expect(r.status).toBe(201);
    const res = await panel();
    expect(res.body).toMatchObject({ disponibilidadPct: 100, vehiculosDisponibles: 78, vehiculosOperativos: 78 });
  });

  it('[US-49] CA6 un vehículo reservado no cuenta como disponible', async () => {
    const r = await request(app).post('/api/vehiculos/P-002/reservar').set('X-Usuario-Id', 'u1');
    expect(r.status).toBe(201);
    const res = await panel();
    expect(res.body).toMatchObject({ disponibilidadPct: 98.7, vehiculosDisponibles: 78, vehiculosOperativos: 79 });
  });

  it('[US-49] CA8 flota sin vehículos no averiados', async () => {
    averiar();
    const res = await panel();
    expect(res.body).toMatchObject({ disponibilidadPct: 0, vehiculosOperativos: 0, vehiculosDisponibles: 0 });
  });
});

describe('GET /api/panel · viajes e ingresos', () => {
  it('[US-50] CA1 un viaje gratis no ingresa nada', async () => {
    await viaje('u1', 'B-001', madrid('09:10'), { estacion: 'ST-01', en: madrid('09:40') });
    ahora = madrid('09:45');
    const res = await panel();
    expect(res.body).toMatchObject({ viajesHoy: 1, ingresosHoyCent: 0 });
  });

  it('[US-50] CA2 ingresos de un viaje con importe', async () => {
    await viaje('u1', 'B-001', madrid('09:10'), { estacion: 'ST-01', en: madrid('09:56') });
    ahora = madrid('10:00');
    const res = await panel();
    expect(res.body).toMatchObject({ viajesHoy: 1, ingresosHoyCent: 100 });
  });

  it('[US-50] CA3 los ingresos suman el recargo', async () => {
    await viaje('u1', 'B-001', madrid('09:10'), { estacion: 'ST-05', en: madrid('13:30') });
    ahora = madrid('13:35');
    const res = await panel();
    expect(res.body).toMatchObject({ viajesHoy: 1, ingresosHoyCent: 1100 });
  });

  it('[US-50] CA4 un viaje en curso cuenta como viaje', async () => {
    await viaje('u1', 'B-001', madrid('09:10'));
    const res = await panel();
    expect(res.body.viajesHoy).toBe(1);
  });

  it('[US-50] CA4b un viaje en curso no es un ingreso', async () => {
    await viaje('u1', 'B-001', madrid('09:10'));
    const res = await panel();
    expect(res.body.ingresosHoyCent).toBe(0);
  });

  it('[US-50] CA5 un viaje iniciado ayer no cuenta como viaje de hoy', async () => {
    await viaje('u1', 'B-001', madrid('21:55', '2026-11-30'), { estacion: 'ST-01', en: madrid('00:05') });
    ahora = madrid('09:10');
    const res = await panel();
    expect(res.body.viajesHoy).toBe(0);
  });

  it('[US-50] CA5b un viaje que termina hoy ingresa hoy', async () => {
    await viaje('u1', 'B-001', madrid('21:55', '2026-11-30'), { estacion: 'ST-01', en: madrid('00:05') });
    ahora = madrid('09:10');
    const res = await panel();
    expect(res.body.ingresosHoyCent).toBe(350);
  });

  it('[US-50] CA6 un viaje de ayer no suma nada hoy', async () => {
    await viaje('u1', 'B-001', madrid('10:00', '2026-11-30'), { estacion: 'ST-01', en: madrid('10:46', '2026-11-30') });
    ahora = madrid('09:10');
    const res = await panel();
    expect(res.body).toMatchObject({ viajesHoy: 0, ingresosHoyCent: 0 });
  });

  it('[US-50] CA7 varios viajes de usuarios distintos', async () => {
    await viaje('u1', 'B-001', madrid('09:10'), { estacion: 'ST-01', en: madrid('09:56') });
    await viaje('u2', 'B-002', madrid('09:10'), { estacion: 'ST-01', en: madrid('10:40') });
    ahora = madrid('10:45');
    const res = await panel();
    expect(res.body).toMatchObject({ viajesHoy: 2, ingresosHoyCent: 200 });
  });
});

describe('GET /api/panel · incidencias', () => {
  const reportar = (vehiculo: string, tipo: string) =>
    request(app).post(`/api/vehiculos/${vehiculo}/incidencias`).set('X-Usuario-Id', 'u1').send({ tipo, descripcion: 'Descripción válida' });

  it('[US-51] CA1 semilla', async () => {
    expect((await panel()).body.incidenciasAbiertas).toEqual({ total: 1, graves: 1, leves: 0 });
  });
  it('[US-51] CA2 una leve se suma al desglose', async () => {
    expect((await reportar('B-004', 'LUCES')).status).toBe(201);
    expect((await panel()).body.incidenciasAbiertas).toEqual({ total: 2, graves: 1, leves: 1 });
  });
  it('[US-51] CA3 una grave se suma al desglose', async () => {
    expect((await reportar('B-003', 'PINCHAZO')).status).toBe(201);
    expect((await panel()).body.incidenciasAbiertas).toEqual({ total: 2, graves: 2, leves: 0 });
  });
  it('[US-51] CA4 en reparación sigue abierta', async () => {
    estadoIncidencia('EN_REPARACION');
    expect((await panel()).body.incidenciasAbiertas).toEqual({ total: 1, graves: 1, leves: 0 });
  });
  it('[US-51] CA5 una resuelta no cuenta', async () => {
    estadoIncidencia('RESUELTA');
    expect((await panel()).body.incidenciasAbiertas).toEqual({ total: 0, graves: 0, leves: 0 });
  });
});

describe('GET /api/panel · top de estaciones', () => {
  const dias = (n: number) => new Date(ahora.getTime() - n * 24 * 3600 * 1000).toISOString();

  it('[US-52] CA1 orden y límite de 3', async () => {
    sembrarSalidas('ST-01', 4, dias(1));
    sembrarSalidas('ST-06', 3, dias(2));
    sembrarSalidas('ST-03', 2, dias(3));
    sembrarSalidas('ST-02', 1, dias(4));
    expect((await panel()).body.topEstaciones).toEqual([
      { estacionId: 'ST-01', nombre: 'Ágora', salidas: 4 },
      { estacionId: 'ST-06', nombre: 'Área Deportiva', salidas: 3 },
      { estacionId: 'ST-03', nombre: 'ETSINF', salidas: 2 },
    ]);
  });
  it('[US-52] CA2 las salidas antiguas no cuentan', async () => {
    sembrarSalidas('ST-04', 5, '2026-11-20T10:00:00.000Z');
    sembrarSalidas('ST-01', 1, '2026-11-30T10:00:00.000Z');
    expect((await panel()).body.topEstaciones).toEqual([{ estacionId: 'ST-01', nombre: 'Ágora', salidas: 1 }]);
  });
  it('[US-52] CA3 menos de 3 estaciones', async () => {
    sembrarSalidas('ST-01', 2, dias(1));
    sembrarSalidas('ST-06', 1, dias(1));
    expect((await panel()).body.topEstaciones.map((e: { estacionId: string }) => e.estacionId)).toEqual(['ST-01', 'ST-06']);
  });
  it('[US-52] CA4 cuenta la estación de origen', async () => {
    await viaje('u1', 'B-001', new Date(ahora.getTime() - 2 * 24 * 3600 * 1000), {
      estacion: 'ST-05',
      en: new Date(ahora.getTime() - 2 * 24 * 3600 * 1000 + 10 * 60 * 1000),
    });
    ahora = madrid('09:10');
    expect((await panel()).body.topEstaciones).toEqual([{ estacionId: 'ST-01', nombre: 'Ágora', salidas: 1 }]);
  });
  it('[US-52] CA5 un préstamo en curso cuenta como salida', async () => {
    await viaje('u1', 'B-001', madrid('09:10'));
    expect((await panel()).body.topEstaciones).toEqual([{ estacionId: 'ST-01', nombre: 'Ágora', salidas: 1 }]);
  });
  it('[US-52] CA6 empate en el tercer puesto', async () => {
    sembrarSalidas('ST-01', 4, dias(1));
    sembrarSalidas('ST-06', 3, dias(1));
    sembrarSalidas('ST-03', 2, dias(1));
    sembrarSalidas('ST-02', 2, dias(1));
    expect((await panel()).body.topEstaciones.map((e: { estacionId: string }) => e.estacionId)).toEqual(['ST-01', 'ST-06', 'ST-02']);
  });
  it('[US-52] CA8 una salida justo a 7 días no cuenta', async () => {
    sembrarSalidas('ST-04', 1, madrid('09:10', '2026-11-24').toISOString());
    sembrarSalidas('ST-01', 1, madrid('09:11', '2026-11-24').toISOString());
    expect((await panel()).body.topEstaciones).toEqual([{ estacionId: 'ST-01', nombre: 'Ágora', salidas: 1 }]);
  });
});
