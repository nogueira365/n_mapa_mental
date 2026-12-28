import { describe, expect, it } from 'vitest';
import { ensureSides, newMap, normalizeMap, reid, walk } from '../src/core/model.js';
import { DEFAULT_THEME } from '../src/config/themes.js';

const ids = (n) => {
  const out = [];
  walk(n, (x) => out.push(x.id));
  return out;
};

describe('normalizeMap', () => {
  const src = {
    layout: 'org',
    theme: 'inexistente',
    root: {
      id: 'r',
      text: 'Raiz',
      children: [
        { id: 'a', text: 'A', children: [], color: '#ff0000', task: { done: 1 } },
        { id: 'b', title: 'B via title', children: [] },
      ],
    },
    links: [
      { from: 'a', to: 'b', label: 'liga' },
      { from: 'a', to: 'zzz' },
    ],
  };
  const m = normalizeMap(src);

  it('gera ids novos e remapeia conexões válidas', () => {
    expect(ids(m.root)).not.toContain('a');
    expect(m.links).toHaveLength(1);
    expect(m.links[0].label).toBe('liga');
    expect(ids(m.root)).toContain(m.links[0].from);
  });

  it('mantém layout válido e troca tema inexistente pelo padrão', () => {
    expect(m.layout).toBe('org');
    expect(m.theme).toBe(DEFAULT_THEME);
  });

  it('aceita "title" como texto e normaliza tarefas', () => {
    expect(m.root.children[1].text).toBe('B via title');
    expect(m.root.children[0].task).toEqual({ done: true, who: '', due: '', prio: '' });
  });

  it('distribui os ramos do 1º nível entre os dois lados', () => {
    expect(m.root.children.map((c) => c.side)).toEqual(['right', 'left']);
  });
});

describe('reid / ensureSides', () => {
  it('reid copia o ramo com ids novos sem alterar o original', () => {
    const n = { id: 'x', text: 'X', task: { done: false }, children: [{ id: 'y', text: 'Y', children: [] }] };
    const c = reid(n);
    expect(c.id).not.toBe('x');
    expect(c.children[0].id).not.toBe('y');
    c.task.done = true;
    expect(n.task.done).toBe(false);
  });

  it('ensureSides só preenche lados ausentes', () => {
    const m = { root: { children: [{ side: 'left' }, {}, {}] } };
    ensureSides(m);
    expect(m.root.children.map((c) => c.side)).toEqual(['left', 'left', 'right']);
  });
});

describe('newMap', () => {
  it('começa com os ramos à direita e no tema padrão', () => {
    expect(newMap('Teste')).toMatchObject({ layout: 'right', theme: DEFAULT_THEME, root: { text: 'Teste' } });
  });
});
