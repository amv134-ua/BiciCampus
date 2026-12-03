import { randomInt } from 'node:crypto';
import type Database from 'better-sqlite3';
import { z } from 'zod';
import { finalizarPrestamo, finalizarPrestamoEnZona, nuevoPrestamo, siguienteIdPrestamo, type Prestamo } from './domain/prestamos.js';
import { vehiculosPresentes, type Estacion, type VehiculoConBateria, type VehiculoEnEstacion } from './domain/estaciones.js';
import { bateriaTrasViaje, cuentaEnVentanaDevolucionesLibres, validarDevolucion, type CodigoRechazoDevolucion } from './domain/devoluciones.js';
import { ordenarZonas, siguienteIdZona, type AltaZona, type Zona } from './domain/zonas.js';
import type { Rol, Usuario } from './domain/usuarios.js';
import { validarRecogida, type CodigoRechazoRecogida } from './domain/recogida.js';
import { HORAS_EXCESO_EN_CURSO, contarExcesos30Dias, finBloqueo, usuarioBloqueado } from './domain/bloqueo.js';
import { hastaDeBono, validarContratacion, type RechazoContratacion } from './domain/bonos.js';
import {
  evaluarReposicion,
  evaluarRetirada,
  hayTareaAbierta,
  patinetesARecargar,
  reservablesDe,
  siguienteIdTarea,
  ordenarTareas,
  validarToma,
  validarCompletarTarea,
  validarMovimiento,
  validarRecarga,
  tareaVigente,
  type EstadoTarea,
  vehiculosARecoger,
} from './domain/rebalanceo.js';
import { dentroDeHorario } from './domain/horario.js';
import { prestamosAExceder, reservasACaducar } from './domain/mantenimiento.js';
import { calcularTarifa, diaMadrid, bonoVigente, type Bono, type TipoBono } from './domain/tarifas.js';
import {
  efectoDeResolver,
  estadoAlDevolver,
  esTipoIncidencia,
  ordenarCola,
  transicionValida,
  siguienteIdIncidencia,
  sinCobroPorAveria,
  validarReporte,
  type CodigoRechazoReporte,
  type EntradaEfectoResolver,
  type EstadoIncidencia,
  type Incidencia,
} from './domain/incidencias.js';
import {
  calcularDisponibilidad as calcularDisponibilidadFlota,
  contarTareasAbiertas,
  contarViajesHoy,
  desgloseIncidencias,
  ingresosHoyCent,
  tiempoMedioResolucionMin,
  topSalidas,
  type IncidenciaPanel,
  type PrestamoPanel,
  type TareaPanel,
  type VehiculoPanel,
} from './domain/panel.js';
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
export function usuarioTieneReservaOPrestamo(
  db: Database.Database,
  usuarioId: string,
  ahora: Date,
  excluirReservaId?: string,
): boolean {
  const reservas = db
    .prepare("SELECT id, estado, expira_en AS expiraEn FROM reserva WHERE usuario_id = ? AND estado = 'ACTIVA'")
    .all(usuarioId) as { id: string; estado: string; expiraEn: string }[];
  if (reservas.some((r) => r.id !== excluirReservaId && reservaVigente(r, ahora))) return true;
  return db.prepare("SELECT 1 FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO' LIMIT 1").get(usuarioId) !== undefined;
}

export interface ReservaPropia {
  id: string;
  estado: Reserva['estado'];
  creadaEn: string;
  expiraEn: string;
  prestamoPosterior: boolean;
}

/** Última reserva del usuario sobre el vehículo y si el vehículo tuvo un préstamo posterior a ella. */
export function ultimaReservaDelUsuario(
  db: Database.Database,
  usuarioId: string,
  vehiculoId: string,
): ReservaPropia | undefined {
  const r = db
    .prepare(
      `SELECT id, estado, creada_en AS creadaEn, expira_en AS expiraEn FROM reserva
       WHERE usuario_id = ? AND vehiculo_id = ? ORDER BY creada_en DESC, id DESC LIMIT 1`,
    )
    .get(usuarioId, vehiculoId) as Omit<ReservaPropia, 'prestamoPosterior'> | undefined;
  if (!r) return undefined;
  const p = db.prepare('SELECT 1 FROM prestamo WHERE vehiculo_id = ? AND inicio >= ? LIMIT 1').get(vehiculoId, r.creadaEn);
  return { ...r, prestamoPosterior: p !== undefined };
}

/** Mantenimiento: caduca las reservas vencidas y libera su vehículo si sigue RESERVADO. Devuelve cuántas. */
export function caducarReservas(db: Database.Database, ahora: Date): number {
  const tx = db.transaction((): number => {
    const activas = db
      .prepare("SELECT id, vehiculo_id AS vehiculoId, estado, expira_en AS expiraEn FROM reserva WHERE estado = 'ACTIVA'")
      .all() as { id: string; vehiculoId: string; estado: string; expiraEn: string }[];
    const vencidas = reservasACaducar(activas, ahora);
    for (const r of vencidas) {
      db.prepare("UPDATE reserva SET estado = 'CADUCADA' WHERE id = ?").run(r.id);
      db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE' WHERE id = ? AND estado = 'RESERVADO'").run(r.vehiculoId);
    }
    return vencidas.length;
  });
  return tx();
}

/** Mantenimiento: marca `excedido` los préstamos EN_CURSO de más de 240 minutos. Devuelve cuántos marca. */
export function marcarExcedidos(db: Database.Database, ahora: Date): number {
  const tx = db.transaction((): number => {
    const enCurso = db
      .prepare("SELECT id, estado, inicio, excedido FROM prestamo WHERE estado = 'EN_CURSO' AND excedido = 0")
      .all() as { id: string; estado: string; inicio: string; excedido: number }[];
    const marcar = prestamosAExceder(
      enCurso.map((p) => ({ ...p, excedido: p.excedido === 1 })),
      ahora,
    );
    for (const p of marcar) db.prepare('UPDATE prestamo SET excedido = 1 WHERE id = ?').run(p.id);
    return marcar.length;
  });
  return tx();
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
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, zona_destino_id,
                             inicio, fin, minutos, estado, excedido)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      d.zonaDestinoId,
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
    const propia = ultimaReservaDelUsuario(db, usuarioId, vehiculoId);
    const v = validarDesbloqueo(
      {
        vehiculo,
        // La reserva vigente propia sobre este vehículo no cuenta como ocupación (R4).
        usuarioOcupado: usuarioTieneReservaOPrestamo(db, usuarioId, ahora, propia?.id),
        usuarioBloqueado: usuarioBloqueado(instantesDeExceso(db, usuarioId), ahora),
        reservaPropia: propia ?? null,
        prestamoPosterior: propia?.prestamoPosterior ?? false,
      },
      ahora,
    );
    if (!v.ok) return { ok: false, code: v.code };
    if (propia && reservaVigente(propia, ahora)) {
      db.prepare("UPDATE reserva SET estado = 'CONSUMIDA' WHERE id = ?").run(propia.id);
    }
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

type FilaPrestamo = Omit<Prestamo, 'excedido' | 'totalCent'> & { excedido: number };

/** Fila de BD a `Prestamo`: `excedido` booleano y `totalCent` calculado (nulo si no hay importes). */
function aPrestamo(f: FilaPrestamo): Prestamo {
  const total = f.importeCent === null || f.recargoCent === null ? null : f.importeCent + f.recargoCent;
  return { ...f, excedido: f.excedido === 1, totalCent: total };
}

/** Bonos del usuario (todas sus vigencias). */
export function bonosDelUsuario(db: Database.Database, usuarioId: string): Bono[] {
  return db.prepare('SELECT tipo, desde, hasta FROM bono WHERE usuario_id = ?').all(usuarioId) as Bono[];
}

/** Suma de `importe_cent` de los préstamos FINALIZADOS del usuario cuyo `fin` cae en el día `dia` (Europe/Madrid). */
export function importePagadoEnElDia(db: Database.Database, usuarioId: string, dia: string): number {
  const filas = db
    .prepare("SELECT fin, importe_cent AS importeCent FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND fin IS NOT NULL")
    .all(usuarioId) as { fin: string; importeCent: number | null }[];
  return filas.filter((f) => diaMadrid(new Date(f.fin)) === dia).reduce((t, f) => t + (f.importeCent ?? 0), 0);
}

export function prestamoPorId(db: Database.Database, id: string): Prestamo | undefined {
  const f = db
    .prepare(
      `SELECT id, codigo, vehiculo_id AS vehiculoId, usuario_id AS usuarioId, estacion_origen_id AS estacionOrigenId,
              estacion_destino_id AS estacionDestinoId, zona_destino_id AS zonaDestinoId, inicio, fin, minutos, estado, excedido,
              importe_cent AS importeCent, recargo_cent AS recargoCent, bono_aplicado AS bonoAplicado
       FROM prestamo WHERE id = ?`,
    )
    .get(id) as FilaPrestamo | undefined;
  return f ? aPrestamo(f) : undefined;
}

export function prestamoEnCursoDelUsuario(db: Database.Database, usuarioId: string): Prestamo | undefined {
  const f = db
    .prepare(
      `SELECT id, codigo, vehiculo_id AS vehiculoId, usuario_id AS usuarioId, estacion_origen_id AS estacionOrigenId,
              estacion_destino_id AS estacionDestinoId, zona_destino_id AS zonaDestinoId, inicio, fin, minutos, estado, excedido,
              importe_cent AS importeCent, recargo_cent AS recargoCent, bono_aplicado AS bonoAplicado
       FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO' ORDER BY inicio DESC LIMIT 1`,
    )
    .get(usuarioId) as FilaPrestamo | undefined;
  return f ? aPrestamo(f) : undefined;
}

export type DestinoDevolucion = { tipo: 'ESTACION'; id: string } | { tipo: 'ZONA'; id: string };

/** Todas las incidencias de un vehículo (de cualquier usuario y estado). */
export function incidenciasDelVehiculo(db: Database.Database, vehiculoId: string): Incidencia[] {
  return db
    .prepare(
      `SELECT id, vehiculo_id AS vehiculoId, usuario_id AS usuarioId, tipo, gravedad, descripcion, estado,
              creada_en AS creadaEn, resuelta_en AS resueltaEn
       FROM incidencia WHERE vehiculo_id = ?`,
    )
    .all(vehiculoId) as Incidencia[];
}

export type ResultadoReporte = { ok: true; incidencia: Incidencia } | { ok: false; code: CodigoRechazoReporte };

/**
 * Alta atómica de una incidencia: relee el vehículo, valida (petición, descripción, tipo, duplicada,
 * límite diario en Europe/Madrid), inserta y aplica R5/R6 en una transacción. Un rechazo no escribe nada.
 * Devuelve undefined si el vehículo no existe.
 */
export function reportarIncidencia(
  db: Database.Database,
  vehiculoId: string,
  usuarioId: string,
  cuerpo: unknown,
  ahora: Date,
): ResultadoReporte | undefined {
  const tx = db.transaction((): ResultadoReporte | undefined => {
    const vehiculo = vehiculoPorId(db, vehiculoId);
    if (!vehiculo) return undefined;
    const tipo = typeof cuerpo === 'object' && cuerpo !== null ? (cuerpo as { tipo?: unknown }).tipo : undefined;
    const duplicada =
      esTipoIncidencia(tipo) &&
      db
        .prepare(
          "SELECT 1 FROM incidencia WHERE usuario_id = ? AND vehiculo_id = ? AND tipo = ? AND estado IN ('ABIERTA','EN_REPARACION') LIMIT 1",
        )
        .get(usuarioId, vehiculoId, tipo) !== undefined;
    const hoy = diaMadrid(ahora);
    const reportadasHoy = (
      db.prepare('SELECT creada_en AS creadaEn FROM incidencia WHERE usuario_id = ?').all(usuarioId) as { creadaEn: string }[]
    ).filter((f) => diaMadrid(new Date(f.creadaEn)) === hoy).length;
    const v = validarReporte({ cuerpo, vehiculoTipo: vehiculo.tipo, duplicada, reportadasHoy });
    if (!v.ok) return { ok: false, code: v.code };
    const ids = (db.prepare('SELECT id FROM incidencia').all() as { id: string }[]).map((f) => f.id);
    const incidencia: Incidencia = {
      id: siguienteIdIncidencia(ids),
      vehiculoId,
      usuarioId,
      tipo: v.tipo,
      gravedad: v.gravedad,
      descripcion: v.descripcion,
      estado: 'ABIERTA',
      creadaEn: ahora.toISOString(),
      resueltaEn: null,
    };
    db.prepare(
      `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, estado, descripcion, creada_en, resuelta_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    ).run(
      incidencia.id,
      vehiculoId,
      usuarioId,
      incidencia.tipo,
      incidencia.gravedad,
      incidencia.estado,
      incidencia.descripcion,
      incidencia.creadaEn,
    );
    if (v.gravedad === 'GRAVE' && vehiculo.estado !== 'EN_USO' && vehiculo.estado !== 'AVERIADO') {
      if (vehiculo.estado === 'RESERVADO') {
        db.prepare("UPDATE reserva SET estado = 'CANCELADA' WHERE vehiculo_id = ? AND estado = 'ACTIVA'").run(vehiculoId);
      }
      db.prepare("UPDATE vehiculo SET estado = 'AVERIADO' WHERE id = ?").run(vehiculoId);
    }
    return { ok: true, incidencia };
  });
  return tx();
}

export type ResultadoRecogida =
  | { ok: true; vehiculo: VehiculoConBateria }
  | { ok: false; code: CodigoRechazoRecogida };

/**
 * Recoge un vehículo FUERA_DE_ESTACION y lo deja DISPONIBLE en la estación, sin zona y sin tocar
 * la batería (US-9). Valida y escribe en una transacción; si se rechaza, no escribe nada.
 * Devuelve undefined si el vehículo no existe.
 */
export function recogerVehiculo(
  db: Database.Database,
  vehiculoId: string,
  estacionId: string,
  rol: Rol | undefined,
): ResultadoRecogida | undefined {
  const tx = db.transaction((): ResultadoRecogida | undefined => {
    const vehiculo = vehiculoPorId(db, vehiculoId);
    if (!vehiculo) return undefined;
    const fila = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE id = ?').get(estacionId) as
      | { id: string; nombre: string; capacidad: number; activa: number }
      | undefined;
    const estacion: Estacion | undefined = fila ? { ...fila, activa: fila.activa === 1 } : undefined;
    const presentes = estacion ? vehiculosPresentes(estacion.id, vehiculosDeEstacion(db, estacion.id)).length : 0;
    const v = validarRecogida({ rol, vehiculo, estacion, presentes });
    if (!v.ok) return { ok: false, code: v.code };
    db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = ?, zona_id = NULL WHERE id = ?").run(
      estacionId,
      vehiculoId,
    );
    return { ok: true, vehiculo: vehiculoPorId(db, vehiculoId)! };
  });
  return tx();
}

const COLUMNAS_INCIDENCIA = `id, vehiculo_id AS vehiculoId, usuario_id AS usuarioId, tipo, gravedad, descripcion, estado,
              creada_en AS creadaEn, resuelta_en AS resueltaEn`;

/** Cola de incidencias ordenada (gravedad, antigüedad, id), con filtro opcional por estado. */
export function colaDeIncidencias(db: Database.Database, estado?: EstadoIncidencia): Incidencia[] {
  const todas = db.prepare(`SELECT ${COLUMNAS_INCIDENCIA} FROM incidencia`).all() as Incidencia[];
  return ordenarCola(estado ? todas.filter((i) => i.estado === estado) : todas);
}

export function incidenciaPorId(db: Database.Database, id: string): Incidencia | undefined {
  return db.prepare(`SELECT ${COLUMNAS_INCIDENCIA} FROM incidencia WHERE id = ?`).get(id) as Incidencia | undefined;
}

export type ResultadoCambioIncidencia = { ok: true; incidencia: Incidencia } | { ok: false; code: 'TRANSICION_INVALIDA' };

/**
 * Cambio atómico de estado: relee, valida la transición, actualiza (con `resuelta_en` al resolver) y
 * aplica el efecto sobre el vehículo y la batería. Un rechazo no escribe nada.
 * Devuelve undefined si la incidencia no existe.
 */
export function cambiarEstadoIncidencia(
  db: Database.Database,
  id: string,
  nuevo: EstadoIncidencia,
  ahora: Date,
): ResultadoCambioIncidencia | undefined {
  const tx = db.transaction((): ResultadoCambioIncidencia | undefined => {
    const actual = incidenciaPorId(db, id);
    if (!actual) return undefined;
    if (!transicionValida(actual.estado, nuevo)) return { ok: false, code: 'TRANSICION_INVALIDA' };
    const resueltaEn = nuevo === 'RESUELTA' ? ahora.toISOString() : null;
    db.prepare('UPDATE incidencia SET estado = ?, resuelta_en = ? WHERE id = ?').run(nuevo, resueltaEn, id);
    if (nuevo === 'RESUELTA') {
      const veh = db
        .prepare('SELECT tipo, estado, estacion_id AS estacionId, zona_id AS zonaId FROM vehiculo WHERE id = ?')
        .get(actual.vehiculoId) as EntradaEfectoResolver['vehiculo'] | undefined;
      if (veh) {
        const efecto = efectoDeResolver({
          vehiculo: veh,
          incidenciasDelVehiculo: incidenciasDelVehiculo(db, actual.vehiculoId),
          resuelta: actual,
        });
        if (efecto.estadoVehiculo) {
          db.prepare('UPDATE vehiculo SET estado = ? WHERE id = ?').run(efecto.estadoVehiculo, actual.vehiculoId);
        }
        if (efecto.bateria !== undefined) {
          db.prepare('UPDATE vehiculo SET bateria = ? WHERE id = ?').run(efecto.bateria, actual.vehiculoId);
        }
      }
    }
    return { ok: true, incidencia: { ...actual, estado: nuevo, resueltaEn } };
  });
  return tx();
}

export type ResultadoDevolucion =
  | { ok: true; prestamo: Prestamo }
  | { ok: false; code: CodigoRechazoDevolucion };

/**
 * Valida (titular, en curso, estación operativa, dock libre) y finaliza el préstamo dejando el
 * vehículo DISPONIBLE en la estación, todo en una transacción. Si se rechaza, no escribe nada.
 * Devuelve undefined si el préstamo no existe.
 */
export function devolverPrestamo(
  db: Database.Database,
  prestamoId: string,
  usuarioId: string,
  destino: DestinoDevolucion,
  ahora: Date,
): ResultadoDevolucion | undefined {
  const tx = db.transaction((): ResultadoDevolucion | undefined => {
    const actual = prestamoPorId(db, prestamoId);
    if (!actual) return undefined;
    const enZona = destino.tipo === 'ZONA';
    const estacionId = destino.id;
    const vehPrevio = vehiculoPorId(db, actual.vehiculoId);
    let estacion: Estacion | undefined;
    let zona: Zona | undefined;
    if (enZona) {
      zona = db.prepare('SELECT id, nombre, tipo FROM zona WHERE id = ?').get(estacionId) as Zona | undefined;
    } else {
      const fila = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE id = ?').get(estacionId) as
        | { id: string; nombre: string; capacidad: number; activa: number }
        | undefined;
      estacion = fila ? { ...fila, activa: fila.activa === 1 } : undefined;
    }
    const presentes = estacion ? vehiculosPresentes(estacion.id, vehiculosDeEstacion(db, estacion.id)).length : 0;
    let devolucionesLibresRecientes = 0;
    if (enZona) {
      const filas = db
        .prepare(
          "SELECT fin FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND zona_destino_id IS NOT NULL AND fin IS NOT NULL",
        )
        .all(usuarioId) as { fin: string }[];
      devolucionesLibresRecientes = filas.filter((f) => cuentaEnVentanaDevolucionesLibres(new Date(f.fin), ahora)).length;
    }
    const v = validarDevolucion({
      prestamo: actual,
      usuarioId,
      destino: destino.tipo,
      tipoVehiculo: vehPrevio?.tipo ?? 'BICI',
      estacion,
      zona,
      presentes,
      devolucionesLibresRecientes,
    });
    if (!v.ok) return { ok: false, code: v.code };
    const finalizado = enZona ? finalizarPrestamoEnZona(actual, destino.id, ahora) : finalizarPrestamo(actual, estacionId, ahora);
    const veh = vehiculoPorId(db, finalizado.vehiculoId);
    const tarifa = calcularTarifa({
      tipo: veh?.tipo ?? 'BICI',
      minutos: finalizado.minutos ?? 0,
      excedido: finalizado.excedido,
      inicio: new Date(finalizado.inicio),
      bonos: bonosDelUsuario(db, finalizado.usuarioId),
      yaPagadoHoyCent: importePagadoEnElDia(db, finalizado.usuarioId, diaMadrid(ahora)),
      otrosRecargosCent: enZona ? 100 : 0,
      sinCobro: sinCobroPorAveria(finalizado, incidenciasDelVehiculo(db, finalizado.vehiculoId)),
    });
    const p: Prestamo = { ...finalizado, ...tarifa };
    db.prepare(
      `UPDATE prestamo SET estado = ?, fin = ?, minutos = ?, estacion_destino_id = ?, zona_destino_id = ?, excedido = ?,
              importe_cent = ?, recargo_cent = ?, bono_aplicado = ? WHERE id = ?`,
    ).run(
      p.estado,
      p.fin,
      p.minutos,
      p.estacionDestinoId,
      p.zonaDestinoId,
      p.excedido ? 1 : 0,
      p.importeCent,
      p.recargoCent,
      p.bonoAplicado,
      p.id,
    );
    if (enZona) {
      // Devolución libre: el vehículo queda fuera de estación, en la zona (US-7).
      db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = ? WHERE id = ?").run(
        destino.id,
        p.vehiculoId,
      );
    } else {
      db.prepare('UPDATE vehiculo SET estado = ?, estacion_id = ? WHERE id = ?').run(
        estadoAlDevolver(incidenciasDelVehiculo(db, p.vehiculoId)),
        estacionId,
        p.vehiculoId,
      );
    }
    if (veh && veh.tipo === 'PATINETE' && veh.bateria !== null) {
      db.prepare('UPDATE vehiculo SET bateria = ? WHERE id = ?').run(
        bateriaTrasViaje(veh.tipo, veh.bateria, p.minutos ?? 0),
        veh.id,
      );
    }
    return { ok: true, prestamo: p };
  });
  return tx();
}

/** Suma de `recargo_cent` de los préstamos FINALIZADOS del usuario cuyo `fin` cae en el día `dia` (Europe/Madrid). */
export function recargosPagadosEnElDia(db: Database.Database, usuarioId: string, dia: string): number {
  const filas = db
    .prepare("SELECT fin, recargo_cent AS recargoCent FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND fin IS NOT NULL")
    .all(usuarioId) as { fin: string; recargoCent: number | null }[];
  return filas.filter((f) => diaMadrid(new Date(f.fin)) === dia).reduce((t, f) => t + (f.recargoCent ?? 0), 0);
}

export interface BonoContratado {
  id: string;
  usuarioId: string;
  tipo: TipoBono;
  desde: string;
  hasta: string;
}

export type ResultadoContratacion = { ok: true; bono: BonoContratado } | { ok: false; code: RechazoContratacion };

/**
 * Contrata un bono de 30 días: valida (R6, R7) y da de alta en una transacción, con id `BN-NNN`
 * siguiente al máximo. Si se rechaza, no escribe nada.
 */
export function contratarBono(
  db: Database.Database,
  usuarioId: string,
  tipo: TipoBono,
  desde: string,
  ahora: Date,
): ResultadoContratacion {
  const tx = db.transaction((): ResultadoContratacion => {
    const v = validarContratacion({ desde, hoy: diaMadrid(ahora), bonos: bonosDelUsuario(db, usuarioId) });
    if (!v.ok) return { ok: false, code: v.code };
    const ids = (db.prepare('SELECT id FROM bono').all() as { id: string }[]).map((f) => f.id);
    const max = ids.reduce((m, id) => {
      const n = /^BN-(\d+)$/.exec(id);
      return n ? Math.max(m, Number(n[1])) : m;
    }, 0);
    const bono: BonoContratado = { id: `BN-${String(max + 1).padStart(3, '0')}`, usuarioId, tipo, desde, hasta: hastaDeBono(desde) };
    db.prepare('INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES (?, ?, ?, ?, ?)').run(
      bono.id,
      bono.usuarioId,
      bono.tipo,
      bono.desde,
      bono.hasta,
    );
    return { ok: true, bono };
  });
  return tx();
}

export interface Cuenta {
  bono: { id: string; tipo: TipoBono; desde: string; hasta: string } | null;
  prestamoEnCurso: Prestamo | null;
  pagadoHoyCent: number;
  topeDiarioCent: number;
  recargosHoyCent: number;
  bloqueadoHasta: string | null;
  excesos30Dias: number;
  historial: Prestamo[];
}

const TOPE_DIARIO_CENT = 600;
const MAX_HISTORIAL = 20;

/** Compone «Mi cuenta» del usuario en el instante `ahora`. */
export function cuentaDelUsuario(db: Database.Database, usuarioId: string, ahora: Date): Cuenta {
  const hoy = diaMadrid(ahora);
  const bonos = db
    .prepare('SELECT id, tipo, desde, hasta FROM bono WHERE usuario_id = ?')
    .all(usuarioId) as { id: string; tipo: TipoBono; desde: string; hasta: string }[];
  const vigente = bonoVigente(bonos, ahora);
  const bono = vigente ? bonos.find((b) => b.tipo === vigente.tipo && b.desde === vigente.desde && b.hasta === vigente.hasta)! : null;
  const excesos = instantesDeExceso(db, usuarioId);
  const fin = finBloqueo(excesos, ahora);
  const filas = db
    .prepare(
      `SELECT id, codigo, vehiculo_id AS vehiculoId, usuario_id AS usuarioId, estacion_origen_id AS estacionOrigenId,
              estacion_destino_id AS estacionDestinoId, zona_destino_id AS zonaDestinoId, inicio, fin, minutos, estado, excedido,
              importe_cent AS importeCent, recargo_cent AS recargoCent, bono_aplicado AS bonoAplicado
       FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' ORDER BY fin DESC, id DESC LIMIT ?`,
    )
    .all(usuarioId, MAX_HISTORIAL) as FilaPrestamo[];
  return {
    bono,
    prestamoEnCurso: prestamoEnCursoDelUsuario(db, usuarioId) ?? null,
    pagadoHoyCent: importePagadoEnElDia(db, usuarioId, hoy),
    topeDiarioCent: TOPE_DIARIO_CENT,
    recargosHoyCent: recargosPagadosEnElDia(db, usuarioId, hoy),
    bloqueadoHasta: fin ? fin.toISOString() : null,
    excesos30Dias: contarExcesos30Dias(excesos, ahora),
    historial: filas.map(aPrestamo),
  };
}

export interface DatosPanel {
  disponibilidadPct: number;
  vehiculosDisponibles: number;
  vehiculosOperativos: number;
  viajesHoy: number;
  ingresosHoyCent: number;
  incidenciasAbiertas: { total: number; graves: number; leves: number };
  topEstaciones: { estacionId: string; nombre: string; salidas: number }[];
  tareasAbiertas: number;
  tiempoMedioResolucionMin: number;
}

/** Indicadores del panel de flota en el instante `ahora`, leídos en una sola transacción. */
export function datosDelPanel(db: Database.Database, ahora: Date): DatosPanel {
  const tx = db.transaction((): DatosPanel => {
    const vehiculos = db.prepare('SELECT estado FROM vehiculo').all() as VehiculoPanel[];
    const prestamos = db
      .prepare(
        `SELECT estado, inicio, fin, estacion_origen_id AS estacionOrigenId, importe_cent AS importeCent, recargo_cent AS recargoCent
         FROM prestamo`,
      )
      .all() as PrestamoPanel[];
    const incidencias = db.prepare('SELECT estado, gravedad FROM incidencia').all() as IncidenciaPanel[];
    const tareas = db.prepare('SELECT estado, creada_en AS creadaEn, hecha_en AS hechaEn FROM tarea').all() as TareaPanel[];
    const nombres = new Map(
      (db.prepare('SELECT id, nombre FROM estacion').all() as { id: string; nombre: string }[]).map((e) => [e.id, e.nombre]),
    );
    const hoy = diaMadrid(ahora);
    const disp = calcularDisponibilidadFlota(vehiculos);
    return {
      disponibilidadPct: disp.pct,
      vehiculosDisponibles: disp.disponibles,
      vehiculosOperativos: disp.operativos,
      viajesHoy: contarViajesHoy(prestamos, hoy),
      ingresosHoyCent: ingresosHoyCent(prestamos, hoy),
      incidenciasAbiertas: desgloseIncidencias(incidencias),
      topEstaciones: topSalidas(prestamos, ahora).map((s) => ({ ...s, nombre: nombres.get(s.estacionId) ?? s.estacionId })),
      tareasAbiertas: contarTareasAbiertas(tareas),
      tiempoMedioResolucionMin: tiempoMedioResolucionMin(tareas, ahora),
    };
  });
  return tx();
}

export interface TareaGuardada {
  id: string;
  tipo: 'REPONER' | 'RETIRAR' | 'RECOGER' | 'RECARGAR';
  estacionId: string | null;
  vehiculoId: string | null;
  cantidad: number | null;
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  estado: 'PENDIENTE' | 'ASIGNADA' | 'HECHA' | 'CANCELADA';
  asignadaA: string | null;
  creadaEn: string;
  hechaEn: string | null;
}

export function listarTareas(db: Database.Database): TareaGuardada[] {
  return db
    .prepare(
      `SELECT id, tipo, estacion_id AS estacionId, vehiculo_id AS vehiculoId, cantidad, prioridad, estado,
              asignada_a AS asignadaA, creada_en AS creadaEn, hecha_en AS hechaEn
       FROM tarea ORDER BY id`,
    )
    .all() as TareaGuardada[];
}

/** Cola de tareas (US-16): abiertas por defecto, o las del estado pedido, por urgencia. */
export function listarColaTareas(db: Database.Database, estado?: EstadoTarea): TareaGuardada[] {
  const todas = listarTareas(db);
  const filtradas = estado ? todas.filter((t) => t.estado === estado) : todas.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'ASIGNADA');
  return ordenarTareas(filtradas);
}

export type ResultadoTomar =
  | { ok: true; tarea: TareaGuardada }
  | { ok: false; code: 'TAREA_NO_ENCONTRADA' | 'TAREA_NO_PENDIENTE' | 'CUPO_OPERARIO' };

/** Tomar una tarea (US-17): relee, valida y actualiza en una sola transacción. */
export function tomarTarea(db: Database.Database, id: string, usuarioId: string): ResultadoTomar {
  return db.transaction((): ResultadoTomar => {
    const tarea = listarTareas(db).find((t) => t.id === id);
    const asignadas = (
      db.prepare("SELECT COUNT(*) AS n FROM tarea WHERE estado = 'ASIGNADA' AND asignada_a = ?").get(usuarioId) as { n: number }
    ).n;
    const v = validarToma(tarea, asignadas);
    if (!v.ok || !tarea) return v.ok ? { ok: false, code: 'TAREA_NO_ENCONTRADA' } : v;
    db.prepare("UPDATE tarea SET estado = 'ASIGNADA', asignada_a = ? WHERE id = ?").run(usuarioId, id);
    return { ok: true, tarea: { ...tarea, estado: 'ASIGNADA', asignadaA: usuarioId } };
  })();
}

export type CodigoCompletar =
  | 'TAREA_NO_ENCONTRADA'
  | 'TAREA_NO_ASIGNADA'
  | 'NO_ES_TITULAR'
  | 'PETICION_INVALIDA'
  | 'VEHICULOS_INSUFICIENTES'
  | 'VEHICULO_NO_DISPONIBLE'
  | 'ESTACION_NO_OPERATIVA'
  | 'ESTACION_LLENA';

export type ResultadoCompletar = { ok: true; tarea: TareaGuardada } | { ok: false; code: CodigoCompletar };

const cuerpoReponer = z.object({ origenId: z.string(), vehiculoIds: z.array(z.string()) }).strict();
const cuerpoRetirar = z.object({ destinoId: z.string(), vehiculoIds: z.array(z.string()) }).strict();
const cuerpoRecoger = z.object({ estacionId: z.string() }).strict();

/**
 * Completar una tarea (US-18, US-19, US-20): relee, valida, aplica y marca HECHA en una sola transacción.
 * Un rechazo no escribe nada.
 */
export function completarTarea(
  db: Database.Database,
  id: string,
  usuarioId: string,
  cuerpo: unknown,
  ahora: Date,
): ResultadoCompletar {
  return db.transaction((): ResultadoCompletar => {
    const tarea = listarTareas(db).find((t) => t.id === id);
    const vt = validarCompletarTarea(tarea, usuarioId);
    if (!vt.ok || !tarea) return { ok: false, code: vt.ok ? 'TAREA_NO_ENCONTRADA' : vt.code };

    if (tarea.tipo === 'REPONER' || tarea.tipo === 'RETIRAR') {
      const p = (tarea.tipo === 'REPONER' ? cuerpoReponer : cuerpoRetirar).safeParse(cuerpo);
      if (!p.success || !tarea.estacionId) return { ok: false, code: 'PETICION_INVALIDA' };
      const datos = p.data as { origenId?: string; destinoId?: string; vehiculoIds: string[] };
      const otraEstacionId = (tarea.tipo === 'REPONER' ? datos.origenId : datos.destinoId) as string;
      const destinoId = tarea.tipo === 'REPONER' ? tarea.estacionId : otraEstacionId;
      const fila = db.prepare('SELECT capacidad, activa FROM estacion WHERE id = ?').get(destinoId) as
        | { capacidad: number; activa: number }
        | undefined;
      const vehiculos = datos.vehiculoIds.map((v) => vehiculoPorId(db, v)).filter((v): v is VehiculoConBateria => !!v);
      const v = validarMovimiento({
        tipo: tarea.tipo,
        estacionTareaId: tarea.estacionId,
        otraEstacionId,
        vehiculoIds: datos.vehiculoIds,
        vehiculos,
        destino: fila ? { capacidad: fila.capacidad, activa: fila.activa === 1 } : undefined,
        presentesDestino: vehiculosPresentes(destinoId, vehiculosDeEstacion(db, destinoId)).length,
      });
      if (!v.ok) return v;
      const mover = db.prepare('UPDATE vehiculo SET estacion_id = ?, zona_id = NULL WHERE id = ?');
      for (const vid of datos.vehiculoIds) mover.run(destinoId, vid);
    } else if (tarea.tipo === 'RECOGER') {
      const p = cuerpoRecoger.safeParse(cuerpo);
      if (!p.success) return { ok: false, code: 'PETICION_INVALIDA' };
      const r = tarea.vehiculoId ? recogerVehiculo(db, tarea.vehiculoId, p.data.estacionId, 'OPERARIO') : undefined;
      if (!r) return { ok: false, code: 'VEHICULO_NO_DISPONIBLE' };
      if (!r.ok) return { ok: false, code: r.code as CodigoCompletar };
    } else {
      const vehiculo = tarea.vehiculoId ? vehiculoPorId(db, tarea.vehiculoId) : undefined;
      const v = validarRecarga(vehiculo);
      if (!v.ok) return v;
      db.prepare('UPDATE vehiculo SET bateria = 100 WHERE id = ?').run(tarea.vehiculoId);
    }

    const hechaEn = ahora.toISOString();
    db.prepare("UPDATE tarea SET estado = 'HECHA', hecha_en = ? WHERE id = ?").run(hechaEn, id);
    return { ok: true, tarea: { ...tarea, estado: 'HECHA', hechaEn } };
  })();
}

/** Proceso de rebalanceo (US-12, US-13, US-15, US-21): cancela las PENDIENTE obsoletas y crea REPONER, RETIRAR, RECOGER y RECARGAR. */
export function ejecutarRebalanceo(db: Database.Database, ahora: Date): { tareasCreadas: number; tareasCanceladas: number } {
  if (!dentroDeHorario(ahora)) return { tareasCreadas: 0, tareasCanceladas: 0 };
  return db.transaction(() => {
    const estaciones = estacionesActivas(db);
    const idsActivas = new Set(estaciones.map((e) => e.id));
    const todos = db
      .prepare('SELECT id, tipo, estacion_id AS estacionId, estado, bateria FROM vehiculo ORDER BY id')
      .all() as VehiculoConBateria[];
    const vehiculos = todos.filter((v) => v.estacionId !== null);
    // US-21: primero se cancelan las PENDIENTE que ya no hacen falta (misma condición que las crea).
    const porId = new Map(todos.map((v) => [v.id, v]));
    const capacidades = new Map(estaciones.map((e) => [e.id, e.capacidad]));
    const cancelar = db.prepare("UPDATE tarea SET estado = 'CANCELADA' WHERE id = ? AND estado = 'PENDIENTE'");
    let canceladas = 0;
    for (const t of listarTareas(db)) {
      if (t.estado !== 'PENDIENTE') continue;
      if (t.estacionId !== null && !idsActivas.has(t.estacionId)) continue;
      const capacidad = t.estacionId !== null ? capacidades.get(t.estacionId) : undefined;
      const vigente = tareaVigente(t, {
        estacion:
          t.estacionId !== null && capacidad !== undefined
            ? {
                capacidad,
                reservables: reservablesDe(t.estacionId, vehiculos),
                docksLibres: capacidad - vehiculosPresentes(t.estacionId, vehiculos).length,
              }
            : undefined,
        vehiculo: t.vehiculoId !== null ? porId.get(t.vehiculoId) : undefined,
      });
      if (!vigente) {
        cancelar.run(t.id);
        canceladas++;
      }
    }
    const abiertas = listarTareas(db);
    const ids = (db.prepare('SELECT id FROM tarea').all() as { id: string }[]).map((f) => f.id);
    const insertar = db.prepare(
      `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE', NULL, ?, NULL)`,
    );
    let creadas = 0;
    const crear = (
      tipo: TareaGuardada['tipo'],
      estacionId: string | null,
      vehiculoId: string | null,
      cantidad: number | null,
      prioridad: TareaGuardada['prioridad'],
    ) => {
      const id = siguienteIdTarea(ids);
      ids.push(id);
      insertar.run(id, tipo, estacionId, vehiculoId, cantidad, prioridad, ahora.toISOString());
      abiertas.push({
        id,
        tipo,
        estacionId,
        vehiculoId,
        cantidad,
        prioridad,
        estado: 'PENDIENTE',
        asignadaA: null,
        creadaEn: ahora.toISOString(),
        hechaEn: null,
      });
      creadas++;
    };
    for (const e of estaciones) {
      const reposicion = evaluarReposicion({ capacidad: e.capacidad, reservables: reservablesDe(e.id, vehiculos) });
      if (reposicion && !hayTareaAbierta(abiertas, { tipo: 'REPONER', estacionId: e.id })) {
        crear('REPONER', e.id, null, reposicion.cantidad, reposicion.prioridad);
      }
      const retirada = evaluarRetirada({
        capacidad: e.capacidad,
        docksLibres: e.capacidad - vehiculosPresentes(e.id, vehiculos).length,
      });
      if (retirada && !hayTareaAbierta(abiertas, { tipo: 'RETIRAR', estacionId: e.id })) {
        crear('RETIRAR', e.id, null, retirada.cantidad, retirada.prioridad);
      }
    }
    for (const v of vehiculosARecoger(todos)) {
      if (hayTareaAbierta(abiertas, { tipo: 'RECOGER', vehiculoId: v.id })) continue;
      crear('RECOGER', null, v.id, null, 'BAJA');
    }
    for (const v of patinetesARecargar(todos)) {
      if (!v.estacionId || !idsActivas.has(v.estacionId)) continue;
      if (hayTareaAbierta(abiertas, { tipo: 'RECARGAR', vehiculoId: v.id })) continue;
      crear('RECARGAR', v.estacionId, v.id, null, 'BAJA');
    }
    return { tareasCreadas: creadas, tareasCanceladas: canceladas };
  })();
}
