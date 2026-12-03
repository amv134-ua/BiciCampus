/** Céntimos enteros a euros con coma decimal: 100 -> "1,00 €". */
export function formatearEuros(centimos: number): string {
  const euros = Math.trunc(centimos / 100);
  const cent = Math.abs(centimos % 100);
  return `${euros},${String(cent).padStart(2, '0')} €`;
}
