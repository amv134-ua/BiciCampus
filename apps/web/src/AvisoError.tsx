import { mensajeDeError, SIN_CONEXION } from './errores';

export interface ErrorMostrado {
  code: string;
  message: string;
}

export function AvisoError({ error }: { error: ErrorMostrado | null }) {
  if (!error) return null;
  return (
    <div role="alert" className="aviso">
      {error.code !== SIN_CONEXION && <strong className="aviso-codigo">{error.code}</strong>}{' '}
      <span>{mensajeDeError(error.code, error.message)}</span>
    </div>
  );
}
