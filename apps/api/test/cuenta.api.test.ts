import Database from 'better-sqlite3';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { sembrar } from '../src/db/seed.js';

let db: Database.Database;
let ahora: Date;
let app: ReturnType<typeof createApp>;

// Madrid es CET (UTC+1) desde el 25-oct-2026.
const madrid = (mes: number, dia: number, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(2026, mes - 1, dia, h - 1, m));
};

let n = 0;
beforeEach(() => {
  n = 0;
  db = new Database(':memory:');
  sembrar(db);
  ahora = madrid(12, 1, '09:10');
  app = createApp(db, { ahora: () => ahora });
});

interface Datos {
  usuario?: string;
  vehiculo: string;
  fin: Date;
  minutos: number;
  importe: number;
  recargo?: number;
  excedido?: boolean;
}
/** Dado: un préstamo FINALIZADO del usuario (por defecto u1). */
const finalizado = (d: Datos) => {
  n++;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, inicio, fin, minutos,
                           estado, excedido, importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, ?, ?, 'ST-01', 'ST-02', ?, ?, ?, 'FINALIZADO', ?, ?, ?, NULL)`,
  ).run(
    `PR-T${String(n).padStart(3, '0')}`,
    `BC-T${String(n).padStart(3, '0')}`,
    d.vehiculo,
    d.usuario ?? 'u1',
    new Date(d.fin.getTime() - d.minutos * 60_000).toISOString(),
    d.fin.toISOString(),
    d.minutos,
    d.excedido ? 1 : 0,
    d.importe,
    d.recargo ?? 0,
  );
};
const cuenta = (ruta: string, usuario?: string) => {
  const r = request(app).get(`/api/usuarios/${ruta}/cuenta`);
  return usuario ? r.set('X-Usuario-Id', usuario) : r;
};
const desbloquear = (vehiculo: string, usuario: string) =>
  request(app).post(`/api/vehiculos/${vehiculo}/desbloquear`).set('X-Usuario-Id', usuario);

describe('GET /api/usuarios/:id/cuenta · cargos y bloqueo (US-38)', () => {
  it('[US-38] CA1 u1 pagó 500 céntimos hoy: pagadoHoyCent 500, tope 600, sin recargos ni bloqueo', async () => {
    finalizado({ vehiculo: 'B-014', fin: madrid(12, 1, '08:30'), minutos: 80, importe: 500 });
    const res = await cuenta('u1', 'u1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ pagadoHoyCent: 500, topeDiarioCent: 600, recargosHoyCent: 0, bloqueadoHasta: null });
  });

  it('[US-38] CA2 u3 el 25-nov: bloqueadoHasta el 27-nov a las 10:00 de Madrid y 2 excesos', async () => {
    ahora = madrid(11, 25, '09:10');
    const res = await cuenta('u3', 'u3');
    expect(res.status).toBe(200);
    expect(res.body.bloqueadoHasta).toBe(madrid(11, 27, '10:00').toISOString());
    expect(res.body.excesos30Dias).toBe(2);
  });

  it('[US-38] CA3 sin cargos hoy: todo a cero y sin bloqueo', async () => {
    const res = await cuenta('u1', 'u1');
    expect(res.body).toMatchObject({ pagadoHoyCent: 0, recargosHoyCent: 0, bloqueadoHasta: null, excesos30Dias: 0 });
  });

  it('[US-38] CA4 un exceso en los últimos 30 días: excesos30Dias 1 y sin bloqueo', async () => {
    ahora = madrid(11, 25, '09:10');
    finalizado({ vehiculo: 'B-010', fin: madrid(11, 20, '10:00'), minutos: 300, importe: 600, recargo: 500, excedido: true });
    const res = await cuenta('u1', 'u1');
    expect(res.body).toMatchObject({ excesos30Dias: 1, bloqueadoHasta: null });
  });

  it('[US-38] CA5 consultar la cuenta de otro usuario es NO_ES_TITULAR (422) y no filtra datos', async () => {
    const res = await cuenta('u2', 'u1');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(Object.keys(res.body).sort()).toEqual(['code', 'message']);
  });

  it('[US-38] CA5 sin cabecera o con un usuario desconocido es ROL_NO_AUTORIZADO (422)', async () => {
    for (const usuario of [undefined, 'u9']) {
      const res = await cuenta('u1', usuario);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
      expect(Object.keys(res.body).sort()).toEqual(['code', 'message']);
    }
  });

  it('[US-38] CA6 los recargos van aparte: pagadoHoyCent 600 y recargosHoyCent 500', async () => {
    finalizado({ vehiculo: 'B-010', fin: madrid(12, 1, '08:50'), minutos: 300, importe: 600, recargo: 500, excedido: true });
    const res = await cuenta('u1', 'u1');
    expect(res.body).toMatchObject({ pagadoHoyCent: 600, recargosHoyCent: 500 });
  });

  it('[US-38] CA7 el precio del bono no cuenta: u2 sin viajes hoy tiene pagadoHoyCent 0', async () => {
    const res = await cuenta('u2', 'u2');
    expect(res.body.pagadoHoyCent).toBe(0);
  });

  it('[US-38] los cargos de otro día o de otro usuario no cuentan para hoy', async () => {
    finalizado({ vehiculo: 'B-014', fin: madrid(11, 30, '23:30'), minutos: 80, importe: 300 });
    finalizado({ usuario: 'u2', vehiculo: 'B-015', fin: madrid(12, 1, '08:30'), minutos: 80, importe: 300 });
    const res = await cuenta('u1', 'u1');
    expect(res.body).toMatchObject({ pagadoHoyCent: 0, recargosHoyCent: 0 });
  });
});

describe('GET /api/usuarios/:id/cuenta · bono, viaje en curso e historial (US-39)', () => {
  it('[US-39] CA1 u2 tiene el PLUS del 15-nov al 14-dic', async () => {
    const res = await cuenta('u2', 'u2');
    expect(res.body.bono).toEqual({ id: 'BN-001', tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' });
  });

  it('[US-39] CA2 u1 no tiene bono', async () => {
    expect((await cuenta('u1', 'u1')).body.bono).toBeNull();
  });

  it('[US-39] CA3 el BASICO caducado de u3 no cuenta', async () => {
    expect((await cuenta('u3', 'u3')).body.bono).toBeNull();
  });

  it('[US-39] CA4 el viaje en curso de u1 aparece con su código', async () => {
    const d = await desbloquear('B-001', 'u1');
    const res = await cuenta('u1', 'u1');
    expect(res.body.prestamoEnCurso).toMatchObject({ id: d.body.id, vehiculoId: 'B-001', estado: 'EN_CURSO' });
    expect(res.body.prestamoEnCurso.codigo).toMatch(/^BC-[A-Z0-9]{4}$/);
  });

  it('[US-39] CA5 sin viaje en curso, prestamoEnCurso es nulo', async () => {
    expect((await cuenta('u1', 'u1')).body.prestamoEnCurso).toBeNull();
  });

  it('[US-39] CA6 el historial lista primero B-014 (23-nov) y después P-003 (20-nov) con su total', async () => {
    finalizado({ vehiculo: 'P-003', fin: madrid(11, 20, '10:00'), minutos: 10, importe: 200 });
    finalizado({ vehiculo: 'B-014', fin: madrid(11, 23, '10:00'), minutos: 46, importe: 100 });
    const res = await cuenta('u1', 'u1');
    expect(res.body.historial).toHaveLength(2);
    expect(res.body.historial[0]).toMatchObject({ vehiculoId: 'B-014', minutos: 46, importeCent: 100, recargoCent: 0, totalCent: 100 });
    expect(res.body.historial[1]).toMatchObject({ vehiculoId: 'P-003', minutos: 10, totalCent: 200 });
    expect(res.body.historial[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        codigo: expect.any(String),
        estacionOrigenId: 'ST-01',
        estacionDestinoId: 'ST-02',
        fin: madrid(11, 23, '10:00').toISOString(),
      }),
    );
  });

  it('[US-39] CA7 con 21 préstamos finalizados el historial tiene 20 y no incluye el más antiguo', async () => {
    for (let i = 0; i < 21; i++) {
      finalizado({ vehiculo: 'B-014', fin: new Date(madrid(11, 1, '10:00').getTime() + i * 3_600_000), minutos: 10, importe: 0 });
    }
    const res = await cuenta('u1', 'u1');
    expect(res.body.historial).toHaveLength(20);
    const fines = (res.body.historial as { fin: string }[]).map((p) => p.fin);
    expect(fines).not.toContain(madrid(11, 1, '10:00').toISOString());
    expect(fines[0]).toBe(new Date(madrid(11, 1, '10:00').getTime() + 20 * 3_600_000).toISOString());
  });

  it('[US-39] CA8 el préstamo en curso no está en el historial', async () => {
    finalizado({ vehiculo: 'P-003', fin: madrid(11, 20, '10:00'), minutos: 10, importe: 200 });
    const d = await desbloquear('B-001', 'u1');
    const res = await cuenta('u1', 'u1');
    expect(res.body.prestamoEnCurso.id).toBe(d.body.id);
    expect(res.body.historial.map((p: { vehiculoId: string }) => p.vehiculoId)).toEqual(['P-003']);
  });

  it('[US-39] el historial de u3 incluye sus dos excesos sembrados, el más reciente primero', async () => {
    const res = await cuenta('u3', 'u3');
    expect(res.body.historial.map((p: { id: string }) => p.id)).toEqual(['PR-S002', 'PR-S001']);
    expect(res.body.historial[0]).toMatchObject({ minutos: 780, importeCent: 600, recargoCent: 500, totalCent: 1100 });
  });
});
