/** Modelo do mapa: busca na árvore, criação e normalização de mapas/tópicos. */
import { DEFAULT_THEME } from '../config/themes.js';
import { CUSTOM, saveThemes, themeExists } from '../config/theme-store.js';
import { prefs } from './prefs.js';
import { S } from './state.js';
import { uid } from './utils.js';

export function walk(n, fn, p = null, d = 0) {
  fn(n, p, d);
  n.children.forEach((c) => walk(c, fn, n, d + 1));
}
export function find(id, root) {
  root = root || S.map.root;
  let res = null;
  (function rec(n, p, d) {
    if (res) return;
    if (n.id === id) {
      res = { node: n, parent: p, depth: d };
      return;
    }
    for (const c of n.children) rec(c, n, d + 1);
  })(root, null, 0);
  return res;
}
export const contains = (node, id) => !!find(id, node);
export const kids = (n) => (n.collapsed ? [] : n.children);
export function newMap(title) {
  return {
    id: uid(),
    layout: 'map',
    theme: themeExists(prefs.defaultTheme) ? prefs.defaultTheme : DEFAULT_THEME,
    root: { id: uid(), text: title || 'Novo mapa', children: [] },
    links: [],
    created: Date.now(),
    updated: Date.now(),
  };
}
export function normalizeNode(n, idMap) {
  const o = { id: uid(), text: String(n.text ?? n.title ?? n.name ?? ''), children: [] };
  if (n.id != null && idMap) idMap[n.id] = o.id;
  [
    'color',
    'bold',
    'italic',
    'underline',
    'strike',
    'size',
    'icon',
    'note',
    'link',
    'image',
    'imgW',
    'imgH',
    'collapsed',
    'side',
    'fill',
    'border',
    'borderW',
    'borderStyle',
    'lineW',
    'lineStyle',
    'textColor',
    'shape',
  ].forEach((k) => {
    if (n[k] != null && n[k] !== '') o[k] = n[k];
  });
  if (n.task)
    o.task = { done: !!n.task.done, who: n.task.who || '', due: n.task.due || '', prio: n.task.prio || '' };
  if (Array.isArray(n.comments) && n.comments.length)
    o.comments = n.comments.map((c) => ({
      id: uid(),
      who: String(c.who || ''),
      text: String(c.text || ''),
      at: c.at || Date.now(),
    }));
  if (Array.isArray(n.files) && n.files.length)
    o.files = n.files
      .filter((f) => f && f.data)
      .map((f) => ({
        id: uid(),
        name: String(f.name || 'arquivo'),
        type: f.type || '',
        size: f.size || 0,
        data: f.data,
      }));
  o.children = (Array.isArray(n.children) ? n.children : []).map((c) => normalizeNode(c, idMap));
  return o;
}
export function normalizeMap(m) {
  const idMap = {};
  const root = normalizeNode(m.root, idMap);
  const links = (m.links || [])
    .filter((l) => idMap[l.from] && idMap[l.to])
    .map((l) => ({ id: uid(), from: idMap[l.from], to: idMap[l.to], label: l.label || '' }));
  if (m.themeData && m.theme && !themeExists(m.theme)) {
    CUSTOM[m.theme] = m.themeData;
    saveThemes();
  }
  const r = {
    id: uid(),
    layout: ['map', 'right', 'org'].includes(m.layout) ? m.layout : 'map',
    theme: themeExists(m.theme) ? m.theme : DEFAULT_THEME,
    root,
    links,
    created: Date.now(),
    updated: Date.now(),
  };
  ensureSides(r);
  return r;
}
export function ensureSides(m) {
  m.root.children.forEach((c, i) => {
    if (c.side !== 'left' && c.side !== 'right') c.side = i % 2 ? 'left' : 'right';
  });
}
export function balanceSide(except) {
  let r = 0,
    l = 0;
  S.map.root.children.forEach((c) => {
    if (c === except) return;
    c.side === 'left' ? l++ : r++;
  });
  return l < r ? 'left' : 'right';
}
export function reid(n) {
  const c = { ...n, id: uid() };
  if (c.task) c.task = { ...c.task };
  c.children = n.children.map(reid);
  return c;
}
