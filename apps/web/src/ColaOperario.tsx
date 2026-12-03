import { useEffect, useState } from 'react';
import { ErrorApi, type Api, type Incidencia } from './api';
import { AvisoError, type ErrorMostrado } from './AvisoError';
import { SeccionTareas } from './SeccionTareas';

const TIPOS: Record<string, string> = {
  FRENOS: 'Frenos',
  PINCHAZO: 'Pinchazo',
  BATERIA: 'Batería',
  LUCES: 'Luces',
  CADENA: 'Cadena',
  OTRO: 'Otro',
};

function comoError(e: unknown): ErrorMostrado {
  if (e instanceof ErrorApi) return { code: e.code, message: e.message };
  return { code: 'SIN_CONEXION', message: '' };
}

const sinResolver = (lista: Incidencia[]) => lista.filter((i) => i.estado !== 'RESUELTA');

export function ColaOperario({ api }: { api: Api }) {
  const [cola, setCola] = useState<Incidencia[] | null>(null);
  const [error, setError] = useState<ErrorMostrado | null>(null);

  useEffect(() => {
    let vigente = true;
    setError(null);
    api
      .incidencias()
      .then((l) => vigente && setCola(sinResolver(l)))
      .catch((e) => vigente && setError(comoError(e)));
    return () => {
      vigente = false;
    };
  }, [api]);

  async function tomar(i: Incidencia) {
    setError(null);
    try {
      const nueva = await api.cambiarEstadoIncidencia(i.id, 'EN_REPARACION');
      setCola((c) => (c ? c.map((x) => (x.id === nueva.id ? nueva : x)) : c));
    } catch (e) {
      setError(comoError(e));
    }
  }

  async function resolver(i: Incidencia) {
    setError(null);
    try {
      await api.cambiarEstadoIncidencia(i.id, 'RESUELTA');
      setCola(sinResolver(await api.incidencias()));
    } catch (e) {
      setError(comoError(e));
    }
  }

  return (
    <section className="cola-operario" aria-labelledby="titulo-cola">
      <h2 id="titulo-cola">Cola del operario</h2>
      <SeccionTareas api={api} />
      <h3>Incidencias</h3>
      <AvisoError error={error} />
      {!cola && !error && <p role="status">Cargando la cola…</p>}
      {cola && cola.length === 0 && <p>No hay incidencias abiertas</p>}
      {cola && cola.length > 0 && (
        <ul className="lista-cola" aria-label="Incidencias sin resolver">
          {cola.map((i) => (
            <li key={i.id} className="fila-cola">
              <strong>{i.gravedad}</strong> <span>{i.vehiculoId}</span> <span>{TIPOS[i.tipo] ?? i.tipo}</span>{' '}
              <span>«{i.descripcion}»</span> <span>{i.estado}</span>{' '}
              {i.estado === 'ABIERTA' ? (
                <button type="button" onClick={() => tomar(i)}>
                  Tomar
                </button>
              ) : (
                <button type="button" onClick={() => resolver(i)}>
                  Resolver
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
