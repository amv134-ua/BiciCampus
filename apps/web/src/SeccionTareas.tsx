import { useEffect, useState } from 'react';
import { ErrorApi, type Api, type CuerpoCompletar, type Tarea } from './api';
import { FormularioCompletar } from './FormularioCompletar';
import { AvisoError, type ErrorMostrado } from './AvisoError';

const TIPOS: Record<string, string> = {
  REPONER: 'Reponer',
  RETIRAR: 'Retirar',
  RECOGER: 'Recoger',
  RECARGAR: 'Recargar',
};

function comoError(e: unknown): ErrorMostrado {
  if (e instanceof ErrorApi) return { code: e.code, message: e.message };
  return { code: 'SIN_CONEXION', message: '' };
}

export function SeccionTareas({ api }: { api: Api }) {
  const [tareas, setTareas] = useState<Tarea[] | null>(null);
  const [error, setError] = useState<ErrorMostrado | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    setError(null);
    api
      .tareas()
      .then((l) => vigente && setTareas(l))
      .catch((e) => vigente && setError(comoError(e)));
    return () => {
      vigente = false;
    };
  }, [api]);

  async function tomar(t: Tarea) {
    setError(null);
    try {
      const nueva = await api.tomarTarea(t.id);
      setTareas((l) => (l ? l.map((x) => (x.id === nueva.id ? nueva : x)) : l));
    } catch (e) {
      setError(comoError(e));
    }
  }

  async function completar(t: Tarea, cuerpo?: CuerpoCompletar) {
    setError(null);
    try {
      const hecha = await api.completarTarea(t.id, cuerpo);
      setTareas((l) => (l ? l.filter((x) => x.id !== hecha.id) : l));
      setAbierta(null);
    } catch (e) {
      setError(comoError(e));
    }
  }

  return (
    <section className="seccion-tareas" aria-labelledby="titulo-tareas">
      <h3 id="titulo-tareas">Tareas</h3>
      <AvisoError error={error} />
      {!tareas && !error && <p role="status">Cargando las tareas…</p>}
      {tareas && tareas.length === 0 && <p>No hay tareas abiertas</p>}
      {tareas && tareas.length > 0 && (
        <ul className="lista-cola" aria-label="Tareas abiertas">
          {tareas.map((t) => (
            <li key={t.id} className="fila-cola">
              <strong>{t.prioridad}</strong> <span>{TIPOS[t.tipo] ?? t.tipo}</span>{' '}
              <span>{t.vehiculoId ?? t.estacionId}</span>
              {t.cantidad !== null && <span> · cantidad {t.cantidad}</span>} <span>{t.estado}</span>
              {t.estado === 'ASIGNADA' && t.asignadaA && <span> · asignada a {t.asignadaA}</span>}{' '}
              {t.estado === 'PENDIENTE' && (
                <button type="button" onClick={() => tomar(t)}>
                  Tomar
                </button>
              )}
              {t.estado === 'ASIGNADA' && t.asignadaA === api.usuarioId && (
                <button
                  type="button"
                  onClick={() => (t.tipo === 'RECARGAR' ? completar(t) : setAbierta(abierta === t.id ? null : t.id))}
                >
                  Completar
                </button>
              )}
              {abierta === t.id && t.estado === 'ASIGNADA' && t.tipo !== 'RECARGAR' && (
                <FormularioCompletar tarea={t} api={api} onEnviar={(c) => completar(t, c)} onCancelar={() => setAbierta(null)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
