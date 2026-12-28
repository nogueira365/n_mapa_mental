/** Seleção simples, múltipla (Ctrl+A / Ctrl+clique / área) e de conexões. */
import { contains, find } from '../core/model.js';
import { expandPath, viewRoot } from '../core/operations.js';
import { scheduleSave } from '../core/persistence.js';
import { S } from '../core/state.js';
import { $$ } from '../core/utils.js';
import { finishEdit } from './editing.js';
import { focusRow } from './outline.js';
import { drawEdges } from '../render/edges.js';
import { L, render } from '../render/render.js';
import { centerOn } from '../render/viewport.js';
import { closePop, renderRelPop, updateOverlay } from '../ui/popover.js';
import { toast } from '../ui/toast.js';

export function select(id) {
  if (S.editing && S.editing !== id) finishEdit(true);
  if (S.sel !== id || S.multi.size) closePop();
  S.sel = id;
  const hadLink = S.selLink;
  S.selLink = null;
  if (S.multi.size) {
    S.multi.clear();
    $$('#nodes .node.msel').forEach((e) => e.classList.remove('msel'));
  }
  if (S.view === 'map') {
    $$('#nodes .node.sel').forEach((e) => e.classList.remove('sel'));
    L.get(id)?.el.classList.add('sel');
    if (hadLink) drawEdges();
  }
  updateOverlay();
}
export function refreshSel() {
  $$('#nodes .node').forEach((el) => {
    el.classList.toggle('sel', el.dataset.id === S.sel);
    el.classList.toggle('msel', S.multi.has(el.dataset.id));
  });
}
export function setMulti(ids, primary) {
  if (S.editing) finishEdit(true);
  closePop();
  S.selLink = null;
  if (ids.length < 2) {
    S.multi.clear();
    refreshSel();
    if (ids.length) select(ids[0]);
    else deselect();
    return;
  }
  S.multi = new Set(ids);
  S.sel = primary && S.multi.has(primary) ? primary : ids[0];
  drawEdges();
  refreshSel();
  updateOverlay();
}
export function toggleMulti(id) {
  const s = new Set(S.multi.size ? S.multi : S.sel ? [S.sel] : []);
  const adding = !s.has(id);
  adding ? s.add(id) : s.delete(id);
  const arr = [...s];
  setMulti(arr, adding ? id : S.sel !== id ? S.sel : arr[arr.length - 1]);
}
export function selectAll() {
  if (S.view !== 'map' || !L.size) return;
  setMulti([...L.keys()], viewRoot().id);
  toast(`${S.multi.size} tópicos selecionados — use a barra flutuante para editar todos`);
}
export function targets() {
  if (S.multi.size > 1) return [...S.multi].map((id) => find(id)?.node).filter(Boolean);
  const n = S.sel && find(S.sel)?.node;
  return n ? [n] : [];
}
export function selectLink(id) {
  closePop();
  S.multi.clear();
  refreshSel();
  S.selLink = id;
  S.sel = null;
  $$('#nodes .node.sel').forEach((e) => e.classList.remove('sel'));
  drawEdges();
  updateOverlay();
  renderRelPop();
}
export function deselect() {
  closePop();
  if (S.multi.size) {
    S.multi.clear();
    refreshSel();
  }
  if (!S.sel && !S.selLink) return;
  S.sel = null;
  const h = S.selLink;
  S.selLink = null;
  $$('#nodes .node.sel').forEach((e) => e.classList.remove('sel'));
  if (h) drawEdges();
  updateOverlay();
}
export function jumpTo(id) {
  if (!find(id)) return;
  if (S.focusId && !contains(viewRoot(), id)) S.focusId = null;
  if (expandPath(id)) scheduleSave();
  S.sel = id;
  S.selLink = null;
  render();
  if (S.view === 'map') requestAnimationFrame(() => centerOn(id));
  else focusRow(id);
}
