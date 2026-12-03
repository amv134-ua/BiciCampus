import express from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { calcularDisponibilidad, fichaEstacion, representarVehiculo, type EstadoVehiculo } from './domain/estaciones.js';
import { buscarVehiculos, type Filtros } from './domain/vehiculos.js';
import { puedeCrearZona } from './domain/usuarios.js';
import { representarZona, validarAltaZona } from './domain/zonas.js';
import { nuevaReserva, validarReserva } from './domain/reservas.js';
import { ESTADOS_TAREA } from './domain/rebalanceo.js';
import { usuarioBloqueado } from './domain/bloqueo.js';
import { esFechaReal, normalizarTipo } from './domain/bonos.js';
import {
  caducarReservas,
  ejecutarRebalanceo,
  listarColaTareas,
  tomarTarea,
  completarTarea,
  cambiarEstadoIncidencia,
  colaDeIncidencias,
  incidenciaPorId,
  contratarBono,
  cuentaDelUsuario,
  desbloquearVehiculo,
  devolverPrestamo,
  prestamoPorId,
  recogerVehiculo,
  reportarIncidencia,
  prestamoEnCursoDelUsuario,
  crearReserva,
  crearZona,
  datosDelPanel,
  instantesDeExceso,
  marcarExcedidos,
  usuarioTieneReservaOPrestamo,
  vehiculoPorId,
  todasLasZonas,
  usuarioPorId,
  estacionActivaPorId,
  estacionesActivas,
  todosLosVehiculos,
  vehiculosConEstacion,
  vehiculosDeEstacion,
} from './repositorio.js';

const ESTADOS: readonly EstadoVehiculo[] = ['DISPONIBLE', 'RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION'];

// Esquema de la query de GET /api/vehiculos.
const queryVehiculos = z.object({
  tipo: z.enum(['BICI', 'PATINETE']).optional(),
  estado: z.enum(ESTADOS as [EstadoVehiculo, ...EstadoVehiculo[]]).optional(),
  bateriaMin: z
    .string()
    .trim()
    .min(1)
    .transform(Number)
    .pipe(z.number().finite().min(0).max(100))
    .optional(),
});

// Formato del :id de vehículo (B-001, P-018…); un id mal formado se trata como inexistente.
const idVehiculo = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

export interface OpcionesApp {
  /** Reloj inyectable; por defecto la hora real. */
  ahora?: () => Date;
}

export function createApp(db: Database.Database, opciones: OpcionesApp = {}) {
  const ahora = opciones.ahora ?? (() => new Date());
  const app = express();

  /** Usuario demo indicado en la cabecera X-Usuario-Id (undefined si falta o es desconocido). */
  const usuarioActual = (req: express.Request) => {
    const cabecera = req.header('X-Usuario-Id');
    return cabecera ? usuarioPorId(db, cabecera) : undefined;
  };
  app.get('/api/estaciones', (_req, res) => {
    const colacion = new Intl.Collator('es');
    const vehiculos = vehiculosConEstacion(db);
    const lista = estacionesActivas(db)
      .sort((a, b) => colacion.compare(a.nombre, b.nombre))
      .map((e) => calcularDisponibilidad(e, vehiculos));
    res.status(200).json(lista);
  });

  app.get('/api/estaciones/:id', (req, res) => {
    const estacion = estacionActivaPorId(db, req.params.id);
    if (!estacion) {
      res.status(404).json({ code: 'ESTACION_NO_ENCONTRADA', message: 'La estación no existe o no está activa.' });
      return;
    }
    res.status(200).json(fichaEstacion(estacion, vehiculosDeEstacion(db, estacion.id)));
  });

  app.get('/api/vehiculos', (req, res) => {
    const parsed = queryVehiculos.safeParse(req.query);
    if (!parsed.success) {
      res.status(422).json({ code: 'FILTRO_INVALIDO', message: 'Algún filtro de búsqueda no es válido.' });
      return;
    }
    const q = req.query;
    const filtros: Filtros = {};
    if (parsed.data.tipo) filtros.tipo = parsed.data.tipo;
    if (typeof q.estacionId === 'string' && q.estacionId !== '') filtros.estacionId = q.estacionId;
    if (q.soloDisponibles === 'true') filtros.soloDisponibles = true;
    if (parsed.data.bateriaMin !== undefined) filtros.bateriaMin = parsed.data.bateriaMin;
    if (parsed.data.estado) filtros.estado = parsed.data.estado;
    res.status(200).json(buscarVehiculos(todosLosVehiculos(db), filtros));
  });

  app.get('/api/zonas', (_req, res) => {
    res.status(200).json(todasLasZonas(db).map(representarZona));
  });

  // El rol se comprueba antes de leer y validar el cuerpo (D4).
  const exigirGestor: express.RequestHandler = (req, res, next) => {
    const usuario = usuarioActual(req);
    if (!puedeCrearZona(usuario?.rol)) {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Solo el GESTOR puede crear zonas.' });
      return;
    }
    next();
  };

  app.post('/api/zonas', exigirGestor, express.json(), (req, res) => {
    const v = validarAltaZona(req.body);
    if (!v.ok) {
      res.status(422).json({ code: 'PETICION_INVALIDA', message: v.message });
      return;
    }
    res.status(201).json(representarZona(crearZona(db, v.alta)));
  });

  const mensajesRechazo = {
    FUERA_DE_SERVICIO: 'El servicio funciona de 07:00 a 22:00.',
    VEHICULO_NO_DISPONIBLE: 'El vehículo no está disponible.',
    USUARIO_BLOQUEADO: 'Tu cuenta está bloqueada temporalmente por exceder el tiempo de uso.',
    PRESTAMO_ACTIVO: 'Ya tienes una reserva o un préstamo en curso.',
    BATERIA_INSUFICIENTE: 'El patinete tiene menos del 20 % de batería.',
    RESERVA_CADUCADA: 'Tu reserva ha caducado.',
  } as const;

  app.post('/api/mantenimiento/ejecutar', (req, res) => {
    if (usuarioActual(req)?.rol !== 'GESTOR') {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Solo el GESTOR puede ejecutar el mantenimiento.' });
      return;
    }
    const t = ahora();
    res.status(200).json({ reservasCaducadas: caducarReservas(db, t), prestamosExcedidos: marcarExcedidos(db, t) });
  });

  app.post('/api/rebalanceo/ejecutar', (req, res) => {
    const rol = usuarioActual(req)?.rol;
    if (rol !== 'OPERARIO' && rol !== 'GESTOR') {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Solo el OPERARIO o el GESTOR pueden ejecutar el rebalanceo.' });
      return;
    }
    res.status(200).json(ejecutarRebalanceo(db, ahora()));
  });

  // El rol se comprueba antes de calcular nada: sin usuario o con otro rol no se devuelve ningún dato.
  app.get('/api/panel', (req, res) => {
    if (usuarioActual(req)?.rol !== 'GESTOR') {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Solo el GESTOR puede ver el panel de flota.' });
      return;
    }
    res.status(200).json(datosDelPanel(db, ahora()));
  });

  /**
   * Comprobaciones comunes de reservar y desbloquear: usuario identificado, id con formato
   * válido y vehículo existente. Responde el error y devuelve undefined si alguna falla.
   */
  const usuarioYVehiculo = (req: express.Request, res: express.Response) => {
    const usuario = usuarioActual(req);
    if (!usuario) {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Indica un usuario válido en la cabecera X-Usuario-Id.' });
      return undefined;
    }
    const id = idVehiculo.safeParse(req.params.id);
    const vehiculo = id.success ? vehiculoPorId(db, id.data) : undefined;
    if (!vehiculo) {
      res.status(404).json({ code: 'VEHICULO_NO_ENCONTRADO', message: 'El vehículo no existe.' });
      return undefined;
    }
    return { usuario, vehiculo };
  };

  app.post('/api/vehiculos/:id/reservar', (req, res) => {
    const previo = usuarioYVehiculo(req, res);
    if (!previo) return;
    const { usuario, vehiculo } = previo;
    const ahoraMs = ahora();
    const v = validarReserva(
      {
        vehiculo,
        usuarioOcupado: usuarioTieneReservaOPrestamo(db, usuario.id, ahoraMs),
        usuarioBloqueado: usuarioBloqueado(instantesDeExceso(db, usuario.id), ahoraMs),
      },
      ahoraMs,
    );
    if (!v.ok) {
      res.status(409).json({ code: v.code, message: mensajesRechazo[v.code] });
      return;
    }
    res.status(201).json(crearReserva(db, nuevaReserva(vehiculo.id, usuario.id, ahoraMs)));
  });

  app.post('/api/vehiculos/:id/desbloquear', (req, res) => {
    const previo = usuarioYVehiculo(req, res);
    if (!previo) return;
    const { usuario, vehiculo } = previo;
    // La validación y el alta ocurren en la misma transacción (design: «Atomicidad»).
    const r = desbloquearVehiculo(db, vehiculo.id, usuario.id, ahora());
    if (!r) {
      res.status(404).json({ code: 'VEHICULO_NO_ENCONTRADO', message: 'El vehículo no existe.' });
      return;
    }
    if (!r.ok) {
      res.status(409).json({ code: r.code, message: mensajesRechazo[r.code] });
      return;
    }
    res.status(201).json(r.prestamo);
  });

  const mensajesRecogida = {
    ROL_NO_AUTORIZADO: 'Solo el OPERARIO puede recoger vehículos.',
    VEHICULO_NO_DISPONIBLE: 'El vehículo no está fuera de estación.',
    ESTACION_NO_OPERATIVA: 'La estación no existe o no está operativa.',
    ESTACION_LLENA: 'La estación no tiene docks libres.',
  } as const;
  const cuerpoRecogida = z.object({ estacionId: z.string() }).strict();

  // Orden: rol, cuerpo, vehículo y reglas.
  app.post(
    '/api/vehiculos/:id/recoger',
    (req, res, next) => {
      if (usuarioActual(req)?.rol !== 'OPERARIO') {
        res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: mensajesRecogida.ROL_NO_AUTORIZADO });
        return;
      }
      next();
    },
    express.json(),
    (req, res) => {
      const cuerpo = cuerpoRecogida.safeParse(req.body);
      if (!cuerpo.success) {
        res.status(422).json({ code: 'PETICION_INVALIDA', message: 'Indica estacionId (texto).' });
        return;
      }
      const id = idVehiculo.safeParse(req.params.id);
      const r = id.success ? recogerVehiculo(db, id.data, cuerpo.data.estacionId, usuarioActual(req)?.rol) : undefined;
      if (!r) {
        res.status(404).json({ code: 'VEHICULO_NO_ENCONTRADO', message: 'El vehículo no existe.' });
        return;
      }
      if (!r.ok) {
        res.status(r.code === 'ROL_NO_AUTORIZADO' ? 422 : 409).json({ code: r.code, message: mensajesRecogida[r.code] });
        return;
      }
      res.status(200).json(representarVehiculo(r.vehiculo));
    },
  );

  const mensajesIncidencia = {
    PETICION_INVALIDA: 'Indica un tipo de incidencia válido (FRENOS, PINCHAZO, BATERIA, LUCES, CADENA u OTRO).',
    DESCRIPCION_INVALIDA: 'La descripción debe tener entre 5 y 200 caracteres.',
    TIPO_NO_APLICABLE: 'La incidencia de batería solo se puede reportar en un patinete.',
    INCIDENCIA_DUPLICADA: 'Ya tienes una incidencia sin resolver de este tipo sobre este vehículo.',
    LIMITE_INCIDENCIAS: 'Has alcanzado el máximo de 5 incidencias por día.',
  } as const;

  // Usuario y vehículo se comprueban antes de leer el cuerpo: un JSON mal formado no los enmascara.
  const previoIncidencia: express.RequestHandler = (req, res, next) => {
    const previo = usuarioYVehiculo(req, res);
    if (!previo) return;
    res.locals.previo = previo;
    next();
  };

  app.post('/api/vehiculos/:id/incidencias', previoIncidencia, express.json(), (req, res) => {
    const previo = res.locals.previo as NonNullable<ReturnType<typeof usuarioYVehiculo>>;
    const r = reportarIncidencia(db, previo.vehiculo.id, previo.usuario.id, req.body, ahora());
    if (!r) {
      res.status(404).json({ code: 'VEHICULO_NO_ENCONTRADO', message: 'El vehículo no existe.' });
      return;
    }
    if (!r.ok) {
      res
        .status(r.code === 'INCIDENCIA_DUPLICADA' || r.code === 'LIMITE_INCIDENCIAS' ? 409 : 422)
        .json({ code: r.code, message: mensajesIncidencia[r.code] });
      return;
    }
    res.status(201).json(r.incidencia);
  });

  // Cola del operario (R8-R11). El rol se comprueba antes que el filtro, el id y el cuerpo.
  const ESTADOS_INCIDENCIA = ['ABIERTA', 'EN_REPARACION', 'RESUELTA'] as const;
  const exigirOperario: express.RequestHandler = (req, res, next) => {
    if (usuarioActual(req)?.rol !== 'OPERARIO') {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Solo el OPERARIO puede atender la cola de incidencias.' });
      return;
    }
    next();
  };
  const idIncidencia = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
  const cuerpoIncidencia = z.object({ estado: z.enum(ESTADOS_INCIDENCIA) });

  app.get('/api/incidencias', exigirOperario, (req, res) => {
    const q = req.query.estado;
    let estado: (typeof ESTADOS_INCIDENCIA)[number] | undefined;
    if (q !== undefined) {
      const p = z.enum(ESTADOS_INCIDENCIA).safeParse(q);
      if (!p.success) {
        res.status(422).json({ code: 'FILTRO_INVALIDO', message: 'El estado debe ser ABIERTA, EN_REPARACION o RESUELTA.' });
        return;
      }
      estado = p.data;
    }
    res.status(200).json(colaDeIncidencias(db, estado));
  });

  const existeIncidencia: express.RequestHandler = (req, res, next) => {
    const id = idIncidencia.safeParse(req.params.id);
    if (!id.success || !incidenciaPorId(db, id.data)) {
      res.status(404).json({ code: 'INCIDENCIA_NO_ENCONTRADA', message: 'La incidencia no existe.' });
      return;
    }
    next();
  };

  app.patch('/api/incidencias/:id', exigirOperario, existeIncidencia, express.json(), (req, res) => {
    const cuerpo = cuerpoIncidencia.safeParse(req.body);
    if (!cuerpo.success) {
      res.status(422).json({ code: 'PETICION_INVALIDA', message: 'Indica el nuevo estado (ABIERTA, EN_REPARACION o RESUELTA).' });
      return;
    }
    const r = cambiarEstadoIncidencia(db, req.params.id as string, cuerpo.data.estado, ahora());
    if (!r) {
      res.status(404).json({ code: 'INCIDENCIA_NO_ENCONTRADA', message: 'La incidencia no existe.' });
      return;
    }
    if (!r.ok) {
      res.status(409).json({ code: r.code, message: 'Ese cambio de estado no está permitido: el ciclo es ABIERTA, EN_REPARACION y RESUELTA.' });
      return;
    }
    res.status(200).json(r.incidencia);
  });

  // Cola de tareas (US-16, US-17). Rol → filtro/id → existencia → estado → cupo.
  const exigirOperarioTareas: express.RequestHandler = (req, res, next) => {
    if (usuarioActual(req)?.rol !== 'OPERARIO') {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Solo el OPERARIO puede atender la cola de tareas.' });
      return;
    }
    next();
  };
  const idTarea = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

  app.get('/api/tareas', exigirOperarioTareas, (req, res) => {
    const q = req.query.estado;
    let estado: (typeof ESTADOS_TAREA)[number] | undefined;
    if (q !== undefined) {
      const p = z.enum(ESTADOS_TAREA).safeParse(q);
      if (!p.success) {
        res.status(422).json({ code: 'FILTRO_INVALIDO', message: 'El estado debe ser PENDIENTE, ASIGNADA, HECHA o CANCELADA.' });
        return;
      }
      estado = p.data;
    }
    res.status(200).json(listarColaTareas(db, estado));
  });

  app.post('/api/tareas/:id/tomar', exigirOperarioTareas, (req, res) => {
    const id = idTarea.safeParse(req.params.id);
    if (!id.success) {
      res.status(404).json({ code: 'TAREA_NO_ENCONTRADA', message: 'La tarea no existe.' });
      return;
    }
    const r = tomarTarea(db, id.data, usuarioActual(req)!.id);
    if (!r.ok) {
      const mensajes = {
        TAREA_NO_ENCONTRADA: 'La tarea no existe.',
        TAREA_NO_PENDIENTE: 'La tarea ya no está pendiente.',
        CUPO_OPERARIO: 'Ya tienes 3 tareas asignadas: es el máximo.',
      } as const;
      res.status(r.code === 'TAREA_NO_ENCONTRADA' ? 404 : 409).json({ code: r.code, message: mensajes[r.code] });
      return;
    }
    res.status(200).json(r.tarea);
  });

  // Completar (US-18, US-19, US-20): rol → id → tarea → ASIGNADA → titular → cuerpo → vehículos → docks.
  const mensajesCompletar = {
    TAREA_NO_ENCONTRADA: 'La tarea no existe.',
    TAREA_NO_ASIGNADA: 'La tarea no está asignada: tómala antes de completarla.',
    NO_ES_TITULAR: 'Solo el operario al que está asignada la tarea puede completarla.',
    PETICION_INVALIDA: 'Los datos para completar la tarea no son válidos.',
    VEHICULOS_INSUFICIENTES: 'Indica al menos un vehículo.',
    VEHICULO_NO_DISPONIBLE: 'Algún vehículo no está disponible donde corresponde.',
    ESTACION_NO_OPERATIVA: 'La estación no existe o no está operativa.',
    ESTACION_LLENA: 'La estación no tiene docks libres para todos los vehículos.',
  } as const;
  const estadoCompletar = {
    TAREA_NO_ENCONTRADA: 404,
    TAREA_NO_ASIGNADA: 409,
    NO_ES_TITULAR: 422,
    PETICION_INVALIDA: 422,
    VEHICULOS_INSUFICIENTES: 422,
    VEHICULO_NO_DISPONIBLE: 409,
    ESTACION_NO_OPERATIVA: 409,
    ESTACION_LLENA: 409,
  } as const;
  app.post('/api/tareas/:id/completar', exigirOperarioTareas, express.json(), (req, res) => {
    const id = idTarea.safeParse(req.params.id);
    const r = id.success
      ? completarTarea(db, id.data, usuarioActual(req)!.id, req.body, ahora())
      : ({ ok: false, code: 'TAREA_NO_ENCONTRADA' } as const);
    if (!r.ok) {
      res.status(estadoCompletar[r.code]).json({ code: r.code, message: mensajesCompletar[r.code] });
      return;
    }
    res.status(200).json(r.tarea);
  });

  const mensajesDevolucion = {
    NO_ES_TITULAR: 'Solo el titular del préstamo puede devolver el vehículo.',
    PRESTAMO_NO_EN_CURSO: 'El préstamo no está en curso.',
    DEVOLUCION_LIBRE_NO_PERMITIDA: 'Solo los patinetes pueden devolverse en una zona libre.',
    ESTACION_NO_OPERATIVA: 'La estación no existe o no está operativa.',
    ESTACION_LLENA: 'La estación no tiene docks libres.',
    ZONA_NO_ENCONTRADA: 'La zona indicada no existe.',
    ZONA_PROHIBIDA: 'No se puede devolver el vehículo en una zona prohibida.',
    DEVOLUCION_LIBRE_BLOQUEADA: 'Has alcanzado el máximo de 3 devoluciones libres en las últimas 168 horas.',
  } as const;
  const estadoDevolucion = {
    NO_ES_TITULAR: 422,
    PRESTAMO_NO_EN_CURSO: 409,
    DEVOLUCION_LIBRE_NO_PERMITIDA: 422,
    ESTACION_NO_OPERATIVA: 409,
    ESTACION_LLENA: 409,
    ZONA_NO_ENCONTRADA: 404,
    ZONA_PROHIBIDA: 422,
    DEVOLUCION_LIBRE_BLOQUEADA: 409,
  } as const;
  const cuerpoDevolucion = z.union([
    z.object({ estacionId: z.string() }).strict(),
    z.object({ zonaId: z.string() }).strict(),
  ]);
  const idPrestamo = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

  app.get('/api/prestamos/en-curso', (req, res) => {
    const usuario = usuarioActual(req);
    if (!usuario) {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Indica un usuario válido en la cabecera X-Usuario-Id.' });
      return;
    }
    res.status(200).json({ prestamo: prestamoEnCursoDelUsuario(db, usuario.id) ?? null });
  });

  app.post('/api/prestamos/:id/devolver', express.json(), (req, res) => {
    if (!usuarioActual(req)) {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Indica un usuario válido en la cabecera X-Usuario-Id.' });
      return;
    }
    const id = idPrestamo.safeParse(req.params.id);
    if (!id.success || !prestamoPorId(db, id.data)) {
      res.status(404).json({ code: 'PRESTAMO_NO_ENCONTRADO', message: 'El préstamo no existe.' });
      return;
    }
    const cuerpo = cuerpoDevolucion.safeParse(req.body);
    if (!cuerpo.success) {
      res.status(422).json({ code: 'PETICION_INVALIDA', message: 'Indica exactamente uno de estacionId o zonaId (texto).' });
      return;
    }
    const usuario = usuarioActual(req)!;
    const r = devolverPrestamo(
      db,
      id.data,
      usuario.id,
      'zonaId' in cuerpo.data ? { tipo: 'ZONA', id: cuerpo.data.zonaId } : { tipo: 'ESTACION', id: cuerpo.data.estacionId },
      ahora(),
    );
    if (!r) {
      res.status(404).json({ code: 'PRESTAMO_NO_ENCONTRADO', message: 'El préstamo no existe.' });
      return;
    }
    if (!r.ok) {
      res.status(estadoDevolucion[r.code]).json({ code: r.code, message: mensajesDevolucion[r.code] });
      return;
    }
    res.status(200).json(r.prestamo);
  });

  // «Mi cuenta» y bonos: solo el titular (R8). Sin usuario identificado, ROL_NO_AUTORIZADO.
  const exigirTitular: express.RequestHandler = (req, res, next) => {
    const usuario = usuarioActual(req);
    if (!usuario) {
      res.status(422).json({ code: 'ROL_NO_AUTORIZADO', message: 'Indica un usuario válido en la cabecera X-Usuario-Id.' });
      return;
    }
    if (usuario.id !== req.params.id) {
      res.status(422).json({ code: 'NO_ES_TITULAR', message: 'Solo el titular puede acceder a su cuenta y sus bonos.' });
      return;
    }
    next();
  };

  const cuerpoBono = z.object({
    tipo: z.string().refine((t) => normalizarTipo(t) !== null),
    desde: z.string().refine(esFechaReal),
  });
  const mensajesBono = {
    FECHA_NO_PERMITIDA: 'El bono no puede empezar en una fecha anterior a hoy.',
    BONO_YA_ACTIVO: 'Ya tienes un bono vigente o que se solapa con el nuevo.',
  } as const;

  app.post('/api/usuarios/:id/bonos', exigirTitular, express.json(), (req, res) => {
    const cuerpo = cuerpoBono.safeParse(req.body);
    if (!cuerpo.success) {
      res.status(422).json({ code: 'PETICION_INVALIDA', message: 'Indica tipo (BONO_BASICO o BONO_PLUS) y desde (YYYY-MM-DD).' });
      return;
    }
    const r = contratarBono(db, usuarioActual(req)!.id, normalizarTipo(cuerpo.data.tipo)!, cuerpo.data.desde, ahora());
    if (!r.ok) {
      res.status(r.code === 'FECHA_NO_PERMITIDA' ? 422 : 409).json({ code: r.code, message: mensajesBono[r.code] });
      return;
    }
    res.status(201).json(r.bono);
  });

  app.get('/api/usuarios/:id/cuenta', exigirTitular, (req, res) => {
    res.status(200).json(cuentaDelUsuario(db, usuarioActual(req)!.id, ahora()));
  });

  const manejadorErrores: express.ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err?.type === 'entity.parse.failed') {
      res.status(422).json({ code: 'PETICION_INVALIDA', message: 'El cuerpo no es un JSON válido.' });
      return;
    }
    next(err);
  };
  app.use(manejadorErrores);

  return app;
}
