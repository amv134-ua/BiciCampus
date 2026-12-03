export function plural(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

export const bicis = (n: number) => plural(n, 'bici', 'bicis');
export const patinetes = (n: number) => plural(n, 'patinete', 'patinetes');
