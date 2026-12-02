export type Rol = 'USUARIO' | 'OPERARIO' | 'GESTOR';

export interface Usuario {
  id: string;
  nombre: string;
  rol: Rol;
}

/** Solo el GESTOR puede crear zonas. */
export function puedeCrearZona(rol: Rol | undefined): boolean {
  return rol === 'GESTOR';
}
