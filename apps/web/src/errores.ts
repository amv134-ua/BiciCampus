export const MENSAJES: Record<string, string> = {
  FILTRO_INVALIDO: 'Algún filtro no es válido. Indica una batería entre 0 y 100.',
  ESTACION_NO_ENCONTRADA: 'La estación no existe. Elige otra estación de la lista.',
  ROL_NO_AUTORIZADO: 'Tu usuario no puede realizar esta acción. Elige otro usuario.',
  VEHICULO_NO_ENCONTRADO: 'El vehículo no existe.',
  PRESTAMO_NO_ENCONTRADO: 'El préstamo no existe.',
  PETICION_INVALIDA: 'La petición no es válida. Revisa los datos e inténtalo de nuevo.',
  FUERA_DE_SERVICIO: 'Fuera de horario: el servicio funciona de 07:00 a 22:00.',
  VEHICULO_NO_DISPONIBLE: 'El vehículo no está disponible. Elige otro.',
  USUARIO_BLOQUEADO: 'Tu usuario está bloqueado y no puede reservar ni desbloquear.',
  PRESTAMO_ACTIVO: 'Ya tienes un préstamo en curso. Devuélvelo antes de coger otro vehículo.',
  BATERIA_INSUFICIENTE: 'El patinete tiene menos del 20 % de batería. Elige otro vehículo.',
  RESERVA_CADUCADA: 'Tu reserva ha caducado. Reserva de nuevo el vehículo.',
  NO_ES_TITULAR: 'Solo el titular puede hacerlo: el préstamo o la tarea pertenecen a otra persona.',
  PRESTAMO_NO_EN_CURSO: 'El préstamo ya no está en curso.',
  ESTACION_NO_OPERATIVA: 'La estación no está operativa. Elige otra estación.',
  ESTACION_LLENA: 'La estación no tiene docks libres. Elige otra estación.',
  FECHA_NO_PERMITIDA: 'La fecha de inicio no puede ser anterior a hoy. Elige hoy o una fecha posterior.',
  BONO_YA_ACTIVO: 'Ya tienes un bono vigente o que se solapa con el nuevo. No puedes contratar otro ahora.',
  DESCRIPCION_INVALIDA: 'La descripción debe tener entre 5 y 200 caracteres. Revísala e inténtalo de nuevo.',
  TIPO_NO_APLICABLE: 'Ese tipo de incidencia no aplica a este vehículo: la batería solo se reporta en patinetes.',
  INCIDENCIA_DUPLICADA: 'Ya reportaste una incidencia de este tipo sobre este vehículo y sigue sin resolverse.',
  LIMITE_INCIDENCIAS: 'Has alcanzado el máximo de 5 incidencias por día. Vuelve a intentarlo mañana.',
  TRANSICION_INVALIDA: 'Ese cambio de estado no está permitido: la incidencia debe pasar de ABIERTA a EN_REPARACION y de ahí a RESUELTA. Recarga la cola.',
  INCIDENCIA_NO_ENCONTRADA: 'La incidencia no existe. Recarga la cola.',
  TAREA_NO_PENDIENTE: 'La tarea ya no está pendiente: otra persona la ha tomado o ha cambiado. Recarga la cola.',
  CUPO_OPERARIO: 'Ya tienes 3 tareas asignadas, que es el máximo. Termina alguna antes de tomar otra.',
  TAREA_NO_ENCONTRADA: 'La tarea no existe. Recarga la cola.',
  TAREA_NO_ASIGNADA: 'La tarea no está asignada: tómala antes de completarla. Recarga la cola.',
  VEHICULOS_INSUFICIENTES: 'Indica al menos un vehículo para completar la tarea.',
};

export const SIN_CONEXION = 'SIN_CONEXION';

/** Texto en castellano para un error de la API; para un código desconocido, el message de la API. */
export function mensajeDeError(code: string, message: string): string {
  if (code === SIN_CONEXION) return 'No se pudo contactar con el servidor. Inténtalo de nuevo más tarde.';
  return MENSAJES[code] ?? message;
}
