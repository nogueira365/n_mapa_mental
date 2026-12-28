import { describe, expect, it } from 'vitest';
import { b64dec, b64enc, crc32, pngReadData, pngWithData, svgWithData } from '../src/io/embed.js';
import { S } from '../src/core/state.js';

// PNG mínimo válido (1x1 transparente)
const PNG_1PX = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

describe('base64 UTF-8', () => {
  it('ida e volta com acentos e emoji', () => {
    const s = 'Ação ✓ 🚀 coração';
    expect(b64dec(b64enc(s))).toBe(s);
  });
});

describe('crc32', () => {
  it('calcula o valor conhecido de "IEND"', () => {
    expect(crc32(new TextEncoder().encode('IEND'))).toBe(0xae426082);
  });
});

describe('dados do mapa embutidos', () => {
  S.map = {
    id: 'm1',
    layout: 'map',
    theme: 'navy',
    root: { id: 'r', text: 'Mapa ç', children: [] },
    links: [],
  };

  it('PNG: grava e lê de volta o mapa', async () => {
    const blob = await pngWithData(new Blob([PNG_1PX], { type: 'image/png' }));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const json = JSON.parse(pngReadData(bytes));
    expect(json.root.text).toBe('Mapa ç');
    // continua sendo um PNG (assinatura e IEND no fim)
    expect([...bytes.slice(1, 4)]).toEqual([80, 78, 71]);
    expect(new TextDecoder().decode(bytes.slice(-8, -4))).toBe('IEND');
  });

  it('PNG sem dados retorna null', () => {
    expect(pngReadData(PNG_1PX)).toBeNull();
  });

  it('SVG: insere metadados antes de </svg>', () => {
    const svg = svgWithData('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const m = svg.match(/<mmdata[^>]*>([^<]+)<\/mmdata>/);
    expect(JSON.parse(b64dec(m[1])).root.text).toBe('Mapa ç');
    expect(svg.endsWith('</svg>')).toBe(true);
  });
});
