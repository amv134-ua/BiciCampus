import { useState } from 'react';
import { AvisoError, type ErrorMostrado } from './AvisoError';

export const TIPOS_INCIDENCIA = ['FRENOS', 'PINCHAZO', 'BATERIA', 'LUCES', 'CADENA', 'OTRO'] as const;

/** Reporta la incidencia; devuelve el error de la API o null si se registró. */
export type Reportar = (id: string, tipo: string, descripcion: string) => Promise<ErrorMostrado | null>;

export function FormularioIncidencia({
  vehiculoId,
  onReportar,
  onTerminar,
}: {
  vehiculoId: string;
  onReportar: Reportar;
  onTerminar: () => void;
}) {
  const [tipo, setTipo] = useState<string>('FRENOS');
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState<ErrorMostrado | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    const fallo = await onReportar(vehiculoId, tipo, descripcion);
    setEnviando(false);
    if (fallo) {
      setError(fallo);
      return;
    }
    onTerminar();
  }

  return (
    <form className="form-incidencia" onSubmit={guardar}>
      <div className="campo">
        <label>
          Tipo de incidencia
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_INCIDENCIA.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="campo">
        <label>
          Descripción
          <textarea value={descripcion} rows={3} onChange={(e) => setDescripcion(e.target.value)} />
        </label>
      </div>
      <button type="submit" disabled={enviando}>
        Guardar incidencia
      </button>
      <AvisoError error={error} />
    </form>
  );
}
