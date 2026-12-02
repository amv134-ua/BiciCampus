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
export function vehiculosPresentes(estacionId: string, vehiculos: VehiculoEnEstacion[]): VehiculoEnEstacion[] {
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
