import Database from 'better-sqlite3';
import { beforeEach, describe, expect, it } from 'vitest';
import { sembrar } from '../src/db/seed.js';
import { instantesDeExceso } from '../src/repositorio.js';

let db: Database.Database;

beforeEach(() => {
  db = new Database(':memory:');
  sembrar(db);
  // Dado: u3 sin los excesos sembrados (US-36), para comprobar cada caso por separado.
  db.exec("DELETE FROM prestamo WHERE id LIKE 'PR-S%'");
});

const insertar = (id: string, inicio: string, fin: string | null, excedido: number) =>
  db
    .prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                             inicio, fin, minutos, estado, excedido)
       VALUES (?, ?, 'B-001', 'u3', 'ST-01', NULL, ?, ?, NULL, ?, ?)`,
    )
    .run(id, `BC-${id.slice(-4)}`, inicio, fin, fin ? 'FINALIZADO' : 'EN_CURSO', excedido);

describe('instantesDeExceso', () => {
  it('[US-24] usa el fin de un préstamo finalizado excedido', () => {
    insertar('PR-9001', '2026-11-02T08:00:00.000Z', '2026-11-02T13:00:00.000Z', 1);
    expect(instantesDeExceso(db, 'u3').map((d) => d.toISOString())).toEqual(['2026-11-02T13:00:00.000Z']);
  });

  it('[US-24] usa inicio + 4 h de un préstamo excedido en curso', () => {
    insertar('PR-9002', '2026-11-20T08:00:00.000Z', null, 1);
    expect(instantesDeExceso(db, 'u3').map((d) => d.toISOString())).toEqual(['2026-11-20T12:00:00.000Z']);
  });

  it('[US-24] un préstamo no excedido no cuenta', () => {
    insertar('PR-9003', '2026-11-02T08:00:00.000Z', '2026-11-02T09:00:00.000Z', 0);
    expect(instantesDeExceso(db, 'u3')).toEqual([]);
  });

  it('[US-24] solo cuenta los préstamos del usuario indicado', () => {
    insertar('PR-9004', '2026-11-02T08:00:00.000Z', '2026-11-02T13:00:00.000Z', 1);
    expect(instantesDeExceso(db, 'u1')).toEqual([]);
  });
});
