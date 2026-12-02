const HORA_APERTURA = 7;
const HORA_CIERRE = 22;

const formato = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** R1: servicio de 07:00 a 22:00 (intervalo [07:00, 22:00)) en hora local de Europe/Madrid. */
export function dentroDeHorario(ahora: Date): boolean {
  const partes = formato.formatToParts(ahora);
  const hora = Number(partes.find((p) => p.type === 'hour')?.value);
  return hora >= HORA_APERTURA && hora < HORA_CIERRE;
}
