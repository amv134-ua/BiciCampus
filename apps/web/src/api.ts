export type Semaforo = 'NORMAL' | 'VACIA' | 'LLENA';
export type TipoVehiculo = 'BICI' | 'PATINETE';

export interface Estacion {
  id: string;
  nombre: string;
  capacidad: number;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: Semaforo;
}

export interface Vehiculo {
  id: string;
  tipo: TipoVehiculo;
  estado: string;
  bateria: number | null;
  reservable: boolean;
  marca: string | null;
}

export interface FichaEstacion extends Estacion {
  vehiculos: Vehiculo[];
}

export interface VehiculoBuscado extends Vehiculo {
  estacionId: string;
}

export interface Reserva {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  creadaEn: string;
  expiraEn: string;
  estado: string;
}

export interface Prestamo {
  id: string;
  codigo: string;
  vehiculoId: string;
  usuarioId: string;
  estacionOrigenId: string;
  estacionDestinoId?: string | null;
  inicio: string;
  fin: string | null;
  minutos: number | null;
  estado: string;
  importeCent?: number | null;
  recargoCent?: number | null;
  totalCent?: number | null;
  bonoAplicado?: 'BASICO' | 'PLUS' | null;
}

export type TipoBonoContratable = 'BONO_BASICO' | 'BONO_PLUS';

export interface BonoCuenta {
  id: string;
  tipo: 'BASICO' | 'PLUS';
  desde: string;
  hasta: string;
}

export interface Cuenta {
  bono: BonoCuenta | null;
  prestamoEnCurso: Prestamo | null;
  pagadoHoyCent: number;
  topeDiarioCent: number;
  recargosHoyCent: number;
  bloqueadoHasta: string | null;
  excesos30Dias: number;
  historial: Prestamo[];
}

export interface BonoContratado extends BonoCuenta {
  usuarioId: string;
}

export interface Incidencia {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  tipo: string;
  gravedad: string;
  descripcion: string;
  estado: string;
  creadaEn: string;
  resueltaEn: string | null;
}

export interface Tarea {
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

export type CuerpoCompletar =
  | { origenId: string; vehiculoIds: string[] }
  | { destinoId: string; vehiculoIds: string[] }
  | { estacionId: string };

export interface Filtros {
  tipo?: string;
  estacionId?: string;
  bateriaMin?: string;
  soloDisponibles?: boolean;
}

export interface Panel {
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

export class ErrorApi extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ErrorApi';
    this.code = code;
  }
}

export type FetchFn = (entrada: string, init?: RequestInit) => Promise<Response>;

export function crearApi(fetchFn: FetchFn, usuarioId: string) {
  async function pedir<T>(ruta: string, init: RequestInit = {}): Promise<T> {
    const cabeceras: Record<string, string> = { 'X-Usuario-Id': usuarioId };
    if (init.body !== undefined) cabeceras['Content-Type'] = 'application/json';
    let respuesta: Response;
    try {
      respuesta = await fetchFn(ruta, { ...init, headers: cabeceras });
    } catch {
      throw new ErrorApi('SIN_CONEXION', 'No se pudo contactar con el servidor.');
    }
    let cuerpo: unknown = null;
    try {
      cuerpo = await respuesta.json();
    } catch {
      cuerpo = null;
    }
    if (!respuesta.ok) {
      const c = cuerpo as { code?: unknown; message?: unknown } | null;
      if (c && typeof c.code === 'string') {
        throw new ErrorApi(c.code, typeof c.message === 'string' ? c.message : '');
      }
      throw new ErrorApi('SIN_CONEXION', 'No se pudo contactar con el servidor.');
    }
    return cuerpo as T;
  }

  return {
    usuarioId,
    estaciones: () => pedir<Estacion[]>('/api/estaciones'),
    ficha: (id: string) => pedir<FichaEstacion>(`/api/estaciones/${encodeURIComponent(id)}`),
    vehiculos: (filtros: Filtros) => {
      const q = new URLSearchParams();
      if (filtros.tipo) q.set('tipo', filtros.tipo);
      if (filtros.estacionId) q.set('estacionId', filtros.estacionId);
      if (filtros.bateriaMin !== undefined && filtros.bateriaMin !== '') q.set('bateriaMin', filtros.bateriaMin);
      if (filtros.soloDisponibles) q.set('soloDisponibles', 'true');
      const s = q.toString();
      return pedir<VehiculoBuscado[]>(`/api/vehiculos${s ? `?${s}` : ''}`);
    },
    reservar: (id: string) =>
      pedir<Reserva>(`/api/vehiculos/${encodeURIComponent(id)}/reservar`, { method: 'POST' }),
    desbloquear: (id: string) =>
      pedir<Prestamo>(`/api/vehiculos/${encodeURIComponent(id)}/desbloquear`, { method: 'POST' }),
    reportarIncidencia: (id: string, tipo: string, descripcion: string) =>
      pedir<Incidencia>(`/api/vehiculos/${encodeURIComponent(id)}/incidencias`, {
        method: 'POST',
        body: JSON.stringify({ tipo, descripcion }),
      }),
    prestamoEnCurso: async () => (await pedir<{ prestamo: Prestamo | null }>('/api/prestamos/en-curso')).prestamo,
    cuenta: () => pedir<Cuenta>(`/api/usuarios/${encodeURIComponent(usuarioId)}/cuenta`),
    panel: () => pedir<Panel>('/api/panel'),
    incidencias: () => pedir<Incidencia[]>('/api/incidencias'),
    tareas: () => pedir<Tarea[]>('/api/tareas'),
    tomarTarea: (id: string) => pedir<Tarea>(`/api/tareas/${encodeURIComponent(id)}/tomar`, { method: 'POST' }),
    completarTarea: (id: string, cuerpo?: CuerpoCompletar) =>
      pedir<Tarea>(`/api/tareas/${encodeURIComponent(id)}/completar`, {
        method: 'POST',
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      }),
    cambiarEstadoIncidencia: (id: string, estado: 'EN_REPARACION' | 'RESUELTA') =>
      pedir<Incidencia>(`/api/incidencias/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ estado }),
      }),
    contratarBono: (tipo: TipoBonoContratable, desde: string) =>
      pedir<BonoContratado>(`/api/usuarios/${encodeURIComponent(usuarioId)}/bonos`, {
        method: 'POST',
        body: JSON.stringify({ tipo, desde }),
      }),
    devolver: (id: string, estacionId: string) =>
      pedir<Prestamo>(`/api/prestamos/${encodeURIComponent(id)}/devolver`, {
        method: 'POST',
        body: JSON.stringify({ estacionId }),
      }),
  };
}

export type Api = ReturnType<typeof crearApi>;
