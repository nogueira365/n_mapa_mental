import { describe, expect, it } from 'vitest';
import { isMapData, planSync, safeName } from '../src/io/sync-utils.js';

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

describe('planSync', () => {
  const NONE = { dropLocal: [], dropRemote: [], pull: [], push: [], revive: [] };
  const plan = (l, r, d = {}) => planSync(...[l, r, d].map((o) => new Map(Object.entries(o))));

  it('sem exclusões, envia, traz e respeita a versão mais recente', () => {
    expect(plan({ so_aqui: 1, novo_aqui: 5, igual: 3 }, { so_la: 1, novo_aqui: 2, igual: 3 })).toEqual({
      ...NONE,
      push: ['so_aqui', 'novo_aqui'],
      pull: ['so_la'],
    });
  });

  it('mapa excluído em outro computador não é enviado de novo', () => {
    expect(plan({ a: 10 }, {}, { a: 20 })).toEqual({ ...NONE, dropLocal: ['a'] });
  });

  it('remove da pasta o mapa excluído que voltou por uma versão antiga do app', () => {
    expect(plan({}, { a: 10 }, { a: 20 })).toEqual({ ...NONE, dropRemote: ['a'] });
    expect(plan({ a: 10 }, { a: 10 }, { a: 20 })).toEqual({ ...NONE, dropLocal: ['a'], dropRemote: ['a'] });
  });

  it('edição posterior à exclusão vence, de qualquer lado', () => {
    expect(plan({ a: 30 }, {}, { a: 20 })).toEqual({ ...NONE, push: ['a'], revive: ['a'] });
    expect(plan({ a: 10 }, { a: 30 }, { a: 20 })).toEqual({ ...NONE, pull: ['a'], revive: ['a'] });
  });

  it('arquivo que apenas sumiu da pasta não apaga o mapa do navegador', () => {
    expect(plan({ a: 10 }, {})).toEqual({ ...NONE, push: ['a'] });
  });
});
