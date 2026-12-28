/** Modelo do mapa: busca na árvore, criação e normalização de mapas/tópicos. */
import { DEFAULT_THEME } from '../config/themes.js';
import { addThemes, themeExists } from '../config/theme-store.js';
import { prefs } from './prefs.js';
import { cleanFields, cleanTask, isFileData, isSafeId } from './sanitize.js';
import { S } from './state.js';
import { clone, uid } from './utils.js';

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
    layout: 'right',
    theme: themeExists(prefs.defaultTheme) ? prefs.defaultTheme : DEFAULT_THEME,
    root: { id: uid(), text: title || 'Novo mapa', children: [] },
    links: [],
    created: Date.now(),
    updated: Date.now(),
  };
}
/**
 * Tópico vindo de fora → tópico válido. Gera ids novos, a menos que "keep" (um Set com
 * os ids já usados) peça para manter os que forem seguros e únicos.
 */
export function normalizeNode(n, idMap, keep) {
  n = n && typeof n === 'object' ? n : {};
  const own = keep && isSafeId(n.id) && !keep.has(n.id);
  const o = {
    id: own ? n.id : uid(),
    text: String(n.text ?? n.title ?? n.name ?? ''),
    children: [],
    ...cleanFields(n),
  };
  keep?.add(o.id);
  if (n.id != null && idMap) idMap.set(n.id, o.id);
  if (n.task) o.task = cleanTask(n.task);
  if (Array.isArray(n.comments) && n.comments.length)
    o.comments = n.comments.filter(Boolean).map((c) => ({
      id: uid(),
      who: String(c.who || ''),
      text: String(c.text || ''),
      at: Number(c.at) || Date.now(),
    }));
  if (Array.isArray(n.files)) {
    const files = n.files
      .filter((f) => f && isFileData(f.data))
      .map((f) => ({
        id: uid(),
        name: String(f.name || 'arquivo'),
        type: String(f.type || ''),
        size: Number(f.size) || 0,
        data: f.data,
      }));
    if (files.length) o.files = files;
  }
  o.children = (Array.isArray(n.children) ? n.children : []).map((c) => normalizeNode(c, idMap, keep));
  return o;
}
/**
 * Mapa vindo de fora → mapa válido. Com { keepIds: true } (sincronização) mantém a
 * identidade e as datas; sem isso (importação) cria um mapa novo.
 */
export function normalizeMap(m, { keepIds = false } = {}) {
  const idMap = new Map();
  const root = normalizeNode(m.root, idMap, keepIds ? new Set() : undefined);
  const links = (Array.isArray(m.links) ? m.links : [])
    .filter((l) => l && idMap.has(l.from) && idMap.has(l.to))
    .map((l) => ({
      id: keepIds && isSafeId(l.id) ? l.id : uid(),
      from: idMap.get(l.from),
      to: idMap.get(l.to),
      label: String(l.label || ''),
    }));
  if (m.themeData && m.theme) addThemes({ [m.theme]: m.themeData });
  const r = {
    id: keepIds ? m.id : uid(),
    layout: ['map', 'right', 'org'].includes(m.layout) ? m.layout : 'map',
    theme: themeExists(m.theme) ? m.theme : DEFAULT_THEME,
    root,
    links,
    created: (keepIds && Number(m.created)) || Date.now(),
    updated: keepIds ? Number(m.updated) || 0 : Date.now(),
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
  const c = clone(n);
  walk(c, (x) => (x.id = uid()));
  return c;
}
