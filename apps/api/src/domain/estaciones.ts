export type EstadoVehiculo = 'DISPONIBLE' | 'RESERVADO' | 'EN_USO' | 'AVERIADO' | 'FUERA_DE_ESTACION';
export type TipoVehiculo = 'BICI' | 'PATINETE';
export type Semaforo = 'LLENA' | 'VACIA' | 'NORMAL';

export interface Estacion {
  id: string;
  nombre: string;
  capacidad: number;
  activa: boolean;
}

export interface VehiculoEnEstacion {
  id: string;
  tipo: TipoVehiculo;
  estacionId: string | null;
  estado: EstadoVehiculo;
}

export interface DisponibilidadEstacion {
  id: string;
  nombre: string;
  capacidad: number;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: Semaforo;
}

const OCUPAN_DOCK: ReadonlySet<EstadoVehiculo> = new Set<EstadoVehiculo>(['DISPONIBLE', 'RESERVADO', 'AVERIADO']);

/** Vehículos presentes (ocupan dock): DISPONIBLE, RESERVADO y AVERIADO de la estación. */
export function vehiculosPresentes<T extends VehiculoEnEstacion>(estacionId: string, vehiculos: T[]): T[] {
  return vehiculos.filter((v) => v.estacionId === estacionId && OCUPAN_DOCK.has(v.estado));
}

export function docksLibres(capacidad: number, presentes: number): number {
  return capacidad - presentes;
}

export function semaforo(disponibles: number, docksLibresN: number): Semaforo {
  if (docksLibresN === 0) return 'LLENA';
  if (disponibles === 0) return 'VACIA';
  return 'NORMAL';
}

export function calcularDisponibilidad(estacion: Estacion, vehiculos: VehiculoEnEstacion[]): DisponibilidadEstacion {
  const presentes = vehiculosPresentes(estacion.id, vehiculos);
  const disp = presentes.filter((v) => v.estado === 'DISPONIBLE');
  const libres = docksLibres(estacion.capacidad, presentes.length);
  return {
    id: estacion.id,
    nombre: estacion.nombre,
    capacidad: estacion.capacidad,
    bicisDisponibles: disp.filter((v) => v.tipo === 'BICI').length,
    patinetesDisponibles: disp.filter((v) => v.tipo === 'PATINETE').length,
    docksLibres: libres,
    semaforo: semaforo(disp.length, libres),
  };
}

export interface VehiculoConBateria extends VehiculoEnEstacion {
  bateria: number | null;
  zonaId?: string | null;
  zonaNombre?: string | null;
}

export interface VehiculoRepresentado {
  id: string;
  tipo: TipoVehiculo;
  estado: EstadoVehiculo;
  bateria: number | null;
  reservable: boolean;
  marca: string | null;
}

export function representarVehiculo(v: VehiculoConBateria): VehiculoRepresentado {
  const bateria = v.tipo === 'PATINETE' ? v.bateria : null;
  const bateriaBaja = v.tipo === 'PATINETE' && bateria !== null && bateria < 20;
  return {
    id: v.id,
    tipo: v.tipo,
    estado: v.estado,
    bateria,
    reservable: v.estado === 'DISPONIBLE' && !bateriaBaja,
    marca: bateriaBaja ? 'batería baja' : null,
  };
}

export interface FichaEstacion extends DisponibilidadEstacion {
  vehiculos: VehiculoRepresentado[];
}

export function fichaEstacion(estacion: Estacion, vehiculos: VehiculoConBateria[]): FichaEstacion {
  const presentes = vehiculosPresentes(estacion.id, vehiculos)
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return {
    ...calcularDisponibilidad(estacion, vehiculos),
    vehiculos: presentes.map(representarVehiculo),
  };
}
