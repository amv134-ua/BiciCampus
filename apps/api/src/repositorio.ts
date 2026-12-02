import { randomInt } from 'node:crypto';
import type Database from 'better-sqlite3';
import { nuevoPrestamo, siguienteIdPrestamo, type Prestamo } from './domain/prestamos.js';
import type { Estacion, VehiculoConBateria, VehiculoEnEstacion } from './domain/estaciones.js';
import { ordenarZonas, siguienteIdZona, type AltaZona, type Zona } from './domain/zonas.js';
import type { Usuario } from './domain/usuarios.js';
import { HORAS_EXCESO_EN_CURSO, usuarioBloqueado } from './domain/bloqueo.js';
import { reservaVigente, siguienteIdReserva, validarDesbloqueo, type Reserva } from './domain/reservas.js';

export function todasLasZonas(db: Database.Database): Zona[] {
  const filas = db.prepare('SELECT id, nombre, tipo FROM zona').all() as Zona[];
  return ordenarZonas(filas);
}

export function crearZona(db: Database.Database, alta: AltaZona): Zona {
  const tx = db.transaction((a: AltaZona): Zona => {
    const ids = (db.prepare('SELECT id FROM zona').all() as { id: string }[]).map((f) => f.id);
    const zona: Zona = { id: siguienteIdZona(ids), nombre: a.nombre.trim(), tipo: a.tipo };
    db.prepare('INSERT INTO zona (id, nombre, tipo) VALUES (?, ?, ?)').run(zona.id, zona.nombre, zona.tipo);
    return zona;
  });
  return tx(alta);
}

export function usuarioPorId(db: Database.Database, id: string): Usuario | undefined {
  return db.prepare('SELECT id, nombre, rol FROM usuario WHERE id = ?').get(id) as Usuario | undefined;
}

export function estacionesActivas(db: Database.Database): Estacion[] {
  const filas = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE activa = 1').all() as {
    id: string;
    nombre: string;
    capacidad: number;
    activa: number;
  }[];
  return filas.map((f) => ({ ...f, activa: f.activa === 1 }));
}

export function vehiculosConEstacion(db: Database.Database): VehiculoEnEstacion[] {
  return db
    .prepare('SELECT id, tipo, estacion_id AS estacionId, estado FROM vehiculo WHERE estacion_id IS NOT NULL')
    .all() as VehiculoEnEstacion[];
}

export function estacionActivaPorId(db: Database.Database, id: string): Estacion | undefined {
  const f = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE id = ? AND activa = 1').get(id) as
    | { id: string; nombre: string; capacidad: number; activa: number }
    | undefined;
  return f ? { ...f, activa: true } : undefined;
}

export function todosLosVehiculos(db: Database.Database): VehiculoConBateria[] {
  return db
    .prepare(
      `SELECT v.id, v.tipo, v.estacion_id AS estacionId, v.estado, v.bateria,
              v.zona_id AS zonaId, z.nombre AS zonaNombre
       FROM vehiculo v LEFT JOIN estacion e ON e.id = v.estacion_id
       LEFT JOIN zona z ON z.id = v.zona_id
       WHERE v.estacion_id IS NULL OR e.activa = 1`,
    )
    .all() as VehiculoConBateria[];
}

export function vehiculosDeEstacion(db: Database.Database, estacionId: string): VehiculoConBateria[] {
  return db
    .prepare('SELECT id, tipo, estacion_id AS estacionId, estado, bateria FROM vehiculo WHERE estacion_id = ?')
    .all(estacionId) as VehiculoConBateria[];
}

export function vehiculoPorId(db: Database.Database, id: string): VehiculoConBateria | undefined {
  return db
    .prepare('SELECT id, tipo, estacion_id AS estacionId, estado, bateria FROM vehiculo WHERE id = ?')
    .get(id) as VehiculoConBateria | undefined;
}

/** R4: reserva ACTIVA vigente (ahora < expira_en) o préstamo EN_CURSO del usuario. */
export function usuarioTieneReservaOPrestamo(db: Database.Database, usuarioId: string, ahora: Date): boolean {
  const reservas = db
    .prepare("SELECT estado, expira_en AS expiraEn FROM reserva WHERE usuario_id = ? AND estado = 'ACTIVA'")
    .all(usuarioId) as { estado: string; expiraEn: string }[];
  if (reservas.some((r) => reservaVigente(r, ahora))) return true;
  return db.prepare("SELECT 1 FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO' LIMIT 1").get(usuarioId) !== undefined;
}

/**
 * Instantes de exceso de los préstamos `excedido` del usuario: su `fin` o, si sigue en curso,
 * `inicio` + 4 h.
 */
export function instantesDeExceso(db: Database.Database, usuarioId: string): Date[] {
  const filas = db
    .prepare('SELECT inicio, fin FROM prestamo WHERE usuario_id = ? AND excedido = 1')
    .all(usuarioId) as { inicio: string; fin: string | null }[];
  return filas.map((f) =>
    f.fin ? new Date(f.fin) : new Date(new Date(f.inicio).getTime() + HORAS_EXCESO_EN_CURSO * 3_600_000),
  );
}

const ALFABETO_CODIGO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** Código legible `BC-XXXX` con aleatoriedad criptográfica. */
export function generarCodigoPrestamo(): string {
  let sufijo = '';
  for (let i = 0; i < 4; i++) sufijo += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  return `BC-${sufijo}`;
}

const INTENTOS_CODIGO = 20;

/**
 * Crea el préstamo y pasa el vehículo a EN_USO sin estación, en una transacción.
 * Reintenta con otro código si choca con la restricción UNIQUE.
 */
export function crearPrestamo(
  db: Database.Database,
  datos: Omit<Prestamo, 'id' | 'codigo'>,
  generarCodigo: () => string = generarCodigoPrestamo,
): Prestamo {
  const tx = db.transaction((d: Omit<Prestamo, 'id' | 'codigo'>): Prestamo => {
    const ids = (db.prepare('SELECT id FROM prestamo').all() as { id: string }[]).map((f) => f.id);
    const id = siguienteIdPrestamo(ids);
    const insertar = db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                             inicio, fin, minutos, estado, excedido)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const existe = db.prepare('SELECT 1 FROM prestamo WHERE codigo = ?');
    let codigo = '';
    for (let i = 0; i < INTENTOS_CODIGO; i++) {
      const candidato = generarCodigo();
      if (!existe.get(candidato)) {
        codigo = candidato;
        break;
      }
    }
    if (!codigo) throw new Error('No se pudo generar un código de préstamo único.');
    insertar.run(
      id,
      codigo,
      d.vehiculoId,
      d.usuarioId,
      d.estacionOrigenId,
      d.estacionDestinoId,
      d.inicio,
      d.fin,
      d.minutos,
      d.estado,
      d.excedido ? 1 : 0,
    );
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(d.vehiculoId);
    return { id, codigo, ...d };
  });
  return tx(datos);
}

export type ResultadoDesbloqueo =
  | { ok: true; prestamo: Prestamo }
  | { ok: false; code: Extract<ReturnType<typeof validarDesbloqueo>, { ok: false }>['code'] };

/**
 * Desbloqueo atómico: relee el vehículo, comprueba R4 y las reglas R2→R4→R5 y crea el
 * préstamo dentro de la misma transacción. Si se rechaza, no se escribe nada.
 */
export function desbloquearVehiculo(
  db: Database.Database,
  vehiculoId: string,
  usuarioId: string,
  ahora: Date,
  generarCodigo: () => string = generarCodigoPrestamo,
): ResultadoDesbloqueo | undefined {
  const tx = db.transaction((): ResultadoDesbloqueo | undefined => {
    const vehiculo = vehiculoPorId(db, vehiculoId);
    if (!vehiculo) return undefined;
    const v = validarDesbloqueo(
      {
        vehiculo,
        usuarioOcupado: usuarioTieneReservaOPrestamo(db, usuarioId, ahora),
        usuarioBloqueado: usuarioBloqueado(instantesDeExceso(db, usuarioId), ahora),
      },
      ahora,
    );
    if (!v.ok) return { ok: false, code: v.code };
    // Un vehículo DISPONIBLE (R2) siempre está en una estación.
    const { codigo: _codigo, ...datos } = nuevoPrestamo(
      { id: vehiculo.id, estacionId: vehiculo.estacionId as string },
      usuarioId,
      ahora,
      '',
    );
    return { ok: true, prestamo: crearPrestamo(db, datos, generarCodigo) };
  });
  return tx();
}

export function crearReserva(db: Database.Database, datos: Omit<Reserva, 'id'>): Reserva {
  const tx = db.transaction((d: Omit<Reserva, 'id'>): Reserva => {
    const ids = (db.prepare('SELECT id FROM reserva').all() as { id: string }[]).map((f) => f.id);
    const reserva: Reserva = { id: siguienteIdReserva(ids), ...d };
    db.prepare(
      'INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(reserva.id, reserva.vehiculoId, reserva.usuarioId, reserva.creadaEn, reserva.expiraEn, reserva.estado);
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = ?").run(reserva.vehiculoId);
    return reserva;
  });
  return tx(datos);
}
