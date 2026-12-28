/** Modo apresentação: percorre os tópicos com zoom animado. */
import { find, kids, walk } from '../core/model.js';
import { expandPath, viewRoot } from '../core/operations.js';
import { flushSave } from '../core/persistence.js';
import { S } from '../core/state.js';
import { $ } from '../core/utils.js';
import { ensureMapView } from '../io/export.js';
import { render } from '../render/render.js';
import { fit, fitSoon } from '../render/viewport.js';

export function startPresent() {
  ensureMapView();
  flushSave();
  const order = [];
  walk(viewRoot(), (n) => order.push(n.id));
  const fold = {};
  walk(S.map.root, (n) => {
    if (n.collapsed) fold[n.id] = true;
  });
  S.present = { order, i: 0, fold };
  document.body.classList.add('presenting');
  setTimeout(() => goSlide(0), 60);
}
export function goSlide(i) {
  const P = S.present;
  if (!P) return;
  P.i = Math.max(0, Math.min(P.order.length - 1, i));
  const id = P.order[P.i];
  expandPath(id);
  S.sel = id;
  render({ keepInspector: true });
  const n = find(id).node;
  const ids = [id, ...kids(n).map((c) => c.id)];
  const w = $('#world');
  w.classList.add('anim');
  fit(ids, 1.9);
  setTimeout(() => w.classList.remove('anim'), 600);
  $('#presCount').textContent = `${P.i + 1} / ${P.order.length}`;
}
export function endPresent() {
  const P = S.present;
  if (!P) return;
  S.present = null;
  walk(S.map.root, (n) => {
    n.collapsed = !!P.fold[n.id];
  });
  document.body.classList.remove('presenting');
  render();
  fitSoon();
}
