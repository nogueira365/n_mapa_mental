import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/config/themes.js';
import { normalizeMap, walk } from '../src/core/model.js';
import { sampleMap } from '../src/core/sample.js';

describe('mapa modelo', () => {
  const m = sampleMap();

  it('não leva imagens, anexos nem comentários', () => {
    walk(m.root, (n) => {
      expect(n).not.toHaveProperty('image');
      expect(n).not.toHaveProperty('files');
      expect(n).not.toHaveProperty('comments');
    });
    expect(JSON.stringify(m)).not.toContain('data:');
  });

  it('usa um tema pronto, para ter o mesmo visual em qualquer computador', () => {
    expect(THEMES).toHaveProperty(m.theme);
  });

  it('continua igual depois de exportado e importado', () => {
    const c = normalizeMap(JSON.parse(JSON.stringify(m)));
    expect([c.theme, c.layout, c.root.size, c.root.lineW]).toEqual(['vivoMono', 'right', 's', '2']);
    expect(c.root.children.map((x) => x.children.length)).toEqual([7, 6, 4, 3]);
  });
});
