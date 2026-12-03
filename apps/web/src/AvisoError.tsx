import { useEffect, useRef } from 'react';
import { mensajeDeError, SIN_CONEXION } from './errores';

export interface ErrorMostrado {
  code: string;
  message: string;
}

export function AvisoError({ error }: { error: ErrorMostrado | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!error || !ref.current) return;
    ref.current.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    ref.current.focus();
  }, [error]);
  if (!error) return null;
  return (
    <div role="alert" className="aviso" tabIndex={-1} ref={ref}>
      {error.code !== SIN_CONEXION && <strong className="aviso-codigo">{error.code}</strong>}{' '}
      <span>{mensajeDeError(error.code, error.message)}</span>
    </div>
  );
}
