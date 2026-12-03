import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/estilos.css', 'utf8');
const html = readFileSync('index.html', 'utf8');

function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2);
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Reglas con color de texto y fondo hexadecimales declarados a la vez. */
function paresDeColor(): { regla: string; texto: string; fondo: string }[] {
  const pares: { regla: string; texto: string; fondo: string }[] = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const cuerpo = m[2];
    const texto = /(?:^|[;\s])color:\s*(#[0-9a-fA-F]{6})/.exec(cuerpo)?.[1];
    const fondo = /background(?:-color)?:\s*(#[0-9a-fA-F]{6})/.exec(cuerpo)?.[1];
    if (texto && fondo) pares.push({ regla: m[1].trim(), texto, fondo });
  }
  return pares;
}

describe('hoja de estilos', () => {
  it('[US-1] UI El contraste de la paleta cumple AA', () => {
    const pares = paresDeColor();
    expect(pares.length).toBeGreaterThanOrEqual(8);
    for (const p of pares) {
      expect(contraste(p.texto, p.fondo), `${p.regla}: ${p.texto} sobre ${p.fondo}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('[US-1] UI La hoja de estilos se adapta a pantallas estrechas', () => {
    expect(html).toMatch(/<meta\s+name="viewport"\s+content="[^"]*width=device-width/);
    expect(css).toMatch(/@media\s*\(min-width:\s*\d+px\)/);
    expect(css).toMatch(/\.filtros[^{]*\{[^}]*flex-direction:\s*column/);
    expect(css).toMatch(/button\s*\{[^}]*min-height:\s*44px/);
  });
});
