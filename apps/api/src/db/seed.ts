import type Database from 'better-sqlite3';
import { crearEsquema } from './schema.js';

// id, nombre, capacidad, nº bicis, nº patinetes, primera bici, primer patinete
const ESTACIONES: [string, string, number, number, number, number, number][] = [
  ['ST-01', 'Ágora', 16, 10, 4, 1, 1],
  ['ST-02', 'Biblioteca General', 14, 8, 3, 11, 5],
  ['ST-03', 'ETSINF', 14, 9, 3, 19, 8],
  ['ST-04', 'ETSID', 12, 7, 2, 28, 11],
  ['ST-05', 'ETSA', 12, 6, 2, 35, 13],
  ['ST-06', 'Área Deportiva', 16, 10, 3, 41, 15],
  ['ST-07', 'CPI', 12, 5, 1, 51, 18],
  ['ST-08', 'Acceso Camino de Vera', 16, 5, 2, 56, 19],
];

const pad = (n: number) => String(n).padStart(3, '0');

function bateriaPatinete(n: number): number {
  if (n <= 16) return 100 - 4 * (n - 1);
  const especiales: Record<number, number> = { 17: 20, 18: 19, 19: 10, 20: 5 };
  return especiales[n]!;
}

/** Borra y recrea los datos: repetible (idempotente). */
export function sembrar(db: Database.Database): void {
  crearEsquema(db);
  const tx = db.transaction(() => {
    db.exec('DELETE FROM tarea; DELETE FROM bono; DELETE FROM incidencia; DELETE FROM prestamo; DELETE FROM reserva; DELETE FROM vehiculo; DELETE FROM zona; DELETE FROM estacion; DELETE FROM usuario;');
    const insU = db.prepare('INSERT INTO usuario (id, nombre, rol) VALUES (?, ?, ?)');
    insU.run('u1', 'Laia Ferrer', 'USUARIO');
    insU.run('u2', 'Marc Soler', 'USUARIO');
    insU.run('u3', 'Nerea Climent', 'USUARIO');
    insU.run('u4', 'Pau Gisbert', 'OPERARIO');
    insU.run('u5', 'Joan Martí', 'GESTOR');
    const insB = db.prepare('INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES (?, ?, ?, ?, ?)');
    insB.run('BN-001', 'u2', 'PLUS', '2026-11-15', '2026-12-14');
    insB.run('BN-002', 'u3', 'BASICO', '2026-11-01', '2026-11-30');
    const insE = db.prepare('INSERT INTO estacion (id, nombre, capacidad, activa) VALUES (?, ?, ?, ?)');
    const insV = db.prepare(
      'INSERT INTO vehiculo (id, tipo, estacion_id, estado, bateria, zona_id) VALUES (?, ?, ?, ?, ?, NULL)',
    );
    for (const [id, nombre, cap, nb, np, b0, p0] of ESTACIONES) {
      insE.run(id, nombre, cap, 1);
      for (let n = b0; n < b0 + nb; n++) {
        insV.run(`B-${pad(n)}`, 'BICI', id, n === 60 ? 'AVERIADO' : 'DISPONIBLE', null);
      }
      for (let n = p0; n < p0 + np; n++) {
        insV.run(`P-${pad(n)}`, 'PATINETE', id, 'DISPONIBLE', bateriaPatinete(n));
      }
    }
    // Los dos excesos de u3 (E0): fin a las 10:00 de Madrid (UTC+1) el 2-nov y el 20-nov; inicio
    // 780 min antes (21:00 de la noche anterior) para respetar el horario 07:00-22:00.
    const insP = db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, zona_destino_id,
                             inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
       VALUES (?, ?, 'B-010', 'u3', 'ST-01', 'ST-01', NULL, ?, ?, 780, 'FINALIZADO', 1, 600, 500, 'BASICO')`,
    );
    insP.run('PR-S001', 'BC-SE01', '2026-11-01T20:00:00.000Z', '2026-11-02T09:00:00.000Z');
    insP.run('PR-S002', 'BC-SE02', '2026-11-19T20:00:00.000Z', '2026-11-20T09:00:00.000Z');
    db.prepare(
      `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, estado, descripcion, creada_en, resuelta_en)
       VALUES ('INC-0001', 'B-060', 'u2', 'FRENOS', 'GRAVE', 'ABIERTA', 'Freno trasero sin respuesta', '2026-11-29T09:00:00.000Z', NULL)`,
    ).run();
    insE.run('ST-09', 'Cubos (en obras)', 8, 0);
    const insZ = db.prepare('INSERT INTO zona (id, nombre, tipo) VALUES (?, ?, ?)');
    insZ.run('Z-01', 'Explanada del Ágora', 'LIBRE');
    insZ.run('Z-02', 'Paseo peatonal del Rectorado', 'PROHIBIDA');
    insZ.run('Z-03', 'Aparcamiento ETSID', 'LIBRE');
  });
  tx();
}

/**
 * Arranque: crea el esquema y aplica la semilla solo si la base no tiene estaciones.
 * Si ya hay datos no los toca. Devuelve true si ha sembrado.
 */
export function sembrarSiVacia(db: Database.Database): boolean {
  crearEsquema(db);
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM estacion').get() as { n: number };
  if (n > 0) return false;
  sembrar(db);
  return true;
}
