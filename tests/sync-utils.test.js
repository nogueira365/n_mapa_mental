import { describe, expect, it } from 'vitest';
import { isMapData, safeName } from '../src/io/sync-utils.js';

describe('sincronização com pasta', () => {
  it('gera nomes de arquivo válidos no Windows', () => {
    expect(safeName('Plano: Q1/Q2 <rascunho>?')).toBe('Plano Q1 Q2 rascunho');
    expect(safeName('  termina com ponto.  ')).toBe('termina com ponto');
    expect(safeName('')).toBe('Sem título');
    expect(safeName('x'.repeat(200))).toHaveLength(80);
  });

  it('aceita só arquivos com cara de mapa', () => {
    expect(isMapData({ id: 'a', root: { text: 'R', children: [] } })).toBe(true);
    expect(isMapData({ id: 'a', root: { text: 'R' } })).toBe(false);
    expect(isMapData({ root: { children: [] } })).toBe(false);
    expect(isMapData(null)).toBe(false);
  });
});
