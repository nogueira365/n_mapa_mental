/** Desfazer/refazer por snapshots e o ciclo commit → salvar → renderizar. */
import { find } from './model.js';
import { scheduleSave } from './persistence.js';
import { S } from './state.js';
import { finishEdit } from '../features/editing.js';
import { render } from '../render/render.js';

export const snap = () =>
  JSON.stringify({ root: S.map.root, links: S.map.links, layout: S.map.layout, theme: S.map.theme });
export function restore(s) {
  Object.assign(S.map, JSON.parse(s));
}
export function commit(fn, opt = {}) {
  if (S.editing && !opt.fromEdit) finishEdit(true);
  S.undo.push(snap());
  if (S.undo.length > 200) S.undo.shift();
  S.redo = [];
  fn();
  scheduleSave();
  render(opt);
}
export function fixSel() {
  if (S.sel && !find(S.sel)) S.sel = S.map.root.id;
  S.multi = new Set([...S.multi].filter((id) => find(id)));
  if (S.multi.size < 2) S.multi.clear();
  if (S.focusId && !find(S.focusId)) S.focusId = null;
  if (S.selLink && !S.map.links.some((l) => l.id === S.selLink)) S.selLink = null;
}
export function undo() {
  if (!S.undo.length) return;
  S.redo.push(snap());
  restore(S.undo.pop());
  fixSel();
  scheduleSave();
  render();
}
export function redo() {
  if (!S.redo.length) return;
  S.undo.push(snap());
  restore(S.redo.pop());
  fixSel();
  scheduleSave();
  render();
}
