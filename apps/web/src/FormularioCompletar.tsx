import { useEffect, useState, type FormEvent } from 'react';
import type { Api, CuerpoCompletar, Estacion, Tarea } from './api';

interface Props {
  tarea: Tarea;
  api: Api;
  onEnviar: (cuerpo: CuerpoCompletar) => void;
  onCancelar: () => void;
}

/** Formulario de completar una tarea REPONER, RETIRAR o RECOGER (US-18, US-19, US-20). */
export function FormularioCompletar({ tarea, api, onEnviar, onCancelar }: Props) {
  const [estaciones, setEstaciones] = useState<Estacion[]>([]);
  const [estacionId, setEstacionId] = useState('');
  const [vehiculos, setVehiculos] = useState('');

  useEffect(() => {
    let vigente = true;
    api
      .estaciones()
      .then((l) => vigente && setEstaciones(l))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [api]);

  const pideVehiculos = tarea.tipo === 'REPONER' || tarea.tipo === 'RETIRAR';
  const etiqueta = tarea.tipo === 'REPONER' ? 'Estación de origen' : 'Estación de destino';
  const opciones = tarea.tipo === 'RECOGER' ? estaciones : estaciones.filter((e) => e.id !== tarea.estacionId);
  const idCampo = `completar-${tarea.id}`;

  function enviar(ev: FormEvent) {
    ev.preventDefault();
    const ids = vehiculos
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '');
    if (tarea.tipo === 'REPONER') onEnviar({ origenId: estacionId, vehiculoIds: ids });
    else if (tarea.tipo === 'RETIRAR') onEnviar({ destinoId: estacionId, vehiculoIds: ids });
    else onEnviar({ estacionId });
  }

  return (
    <form className="formulario-completar" onSubmit={enviar}>
      <label htmlFor={`${idCampo}-estacion`}>{etiqueta}</label>
      <select id={`${idCampo}-estacion`} value={estacionId} onChange={(e) => setEstacionId(e.target.value)} required>
        <option value="">Elige una estación</option>
        {opciones.map((e) => (
          <option key={e.id} value={e.id}>
            {e.id} · {e.nombre}
          </option>
        ))}
      </select>
      {pideVehiculos && (
        <>
          <label htmlFor={`${idCampo}-vehiculos`}>Vehículos</label>
          <input
            id={`${idCampo}-vehiculos`}
            type="text"
            value={vehiculos}
            onChange={(e) => setVehiculos(e.target.value)}
            placeholder="B-001, B-002"
          />
        </>
      )}
      <button type="submit">Enviar</button>
      <button type="button" onClick={onCancelar}>
        Cancelar
      </button>
    </form>
  );
}
