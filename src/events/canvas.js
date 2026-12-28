/** Mouse no mapa: selecionar, arrastar tópicos, mover a tela, zoom e seleção por área. */
import { commit } from '../core/history.js';
import { contains, find } from '../core/model.js';
import { addLink, curLayout, moveNode, toggleCollapse, viewRoot } from '../core/operations.js';
import { S } from '../core/state.js';
import { $, $$, normUrl } from '../core/utils.js';
import { finishEdit, startEdit } from '../features/editing.js';
import { deselect, select, selectLink, setMulti, toggleMulti } from '../features/selection.js';
import { L, render } from '../render/render.js';
import { applyTransform, zoomAt } from '../render/viewport.js';
import { POP, closePop, openPop, updateOverlay } from '../ui/popover.js';

export const canvas = $('#canvas');
export let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || S.present) return;
  if (POP) {
    closePop();
    updateOverlay();
  }
  const tog = e.target.closest('.tog'),
    act = e.target.closest('[data-act]'),
    nel = e.target.closest('.node'),
    rel = e.target.closest('.relhit');
  const jx = e.target.closest('.jx');
  if (jx && !nel) {
    e.preventDefault();
    if (S.editing) finishEdit(true);
    toggleCollapse(jx.dataset.id);
    return;
  }
  if (nel) {
    const id = nel.dataset.id;
    if (S.editing === id) return;
    if (tog) {
      e.preventDefault();
      toggleCollapse(id);
      return;
    }
    if (S.editing) finishEdit(true);
    if (S.connectFrom) {
      addLink(S.connectFrom, id);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      e.preventDefault();
      toggleMulti(id);
      return;
    }
    if (act) {
      const n = find(id)?.node;
      e.preventDefault();
      if (act.dataset.act === 'task' && n?.task) {
        commit(() => {
          n.task.done = !n.task.done;
        });
        return;
      }
      if (act.dataset.act === 'link' && n?.link) {
        window.open(normUrl(n.link), '_blank', 'noopener');
        return;
      }
      if (['note', 'comment', 'files'].includes(act.dataset.act)) {
        select(id);
        openPop(act.dataset.act);
        return;
      }
    }
    select(id);
    drag = { type: 'node', id, el: L.get(id)?.el, sx: e.clientX, sy: e.clientY, moved: false };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  if (S.editing) finishEdit(true);
  if (rel) {
    selectLink(rel.dataset.id);
    return;
  }
  if (S.connectFrom) {
    S.connectFrom = null;
    render({ keepInspector: true });
  }
  if (e.shiftKey || e.ctrlKey || e.metaKey) {
    e.preventDefault();
    drag = {
      type: 'box',
      sx: e.clientX,
      sy: e.clientY,
      add: e.ctrlKey || e.metaKey,
      base: S.multi.size ? [...S.multi] : S.sel ? [S.sel] : [],
    };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  deselect();
  drag = { type: 'pan', sx: e.clientX, sy: e.clientY, px: S.panX, py: S.panY };
  canvas.classList.add('panning');
  canvas.setPointerCapture(e.pointerId);
});
export function boxRect(d, e) {
  return {
    l: Math.min(d.sx, e.clientX),
    t: Math.min(d.sy, e.clientY),
    r: Math.max(d.sx, e.clientX),
    b: Math.max(d.sy, e.clientY),
  };
}
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.sx,
    dy = e.clientY - drag.sy;
  if (drag.type === 'pan') {
    S.panX = drag.px + dx;
    S.panY = drag.py + dy;
    applyTransform();
    return;
  }
  if (drag.type === 'box') {
    const m = $('#marq'),
      mr = $('#main').getBoundingClientRect(),
      r = boxRect(drag, e);
    m.hidden = false;
    m.style.left = r.l - mr.left + 'px';
    m.style.top = r.t - mr.top + 'px';
    m.style.width = r.r - r.l + 'px';
    m.style.height = r.b - r.t + 'px';
    return;
  }
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 5 || !drag.el) return;
    if (drag.id === viewRoot().id) {
      drag = null;
      return;
    }
    drag.moved = true;
    drag.el.classList.add('dragging');
    updateOverlay();
  }
  drag.el.style.transform = `translate(${dx / S.zoom}px,${dy / S.zoom}px)`;
  $$('.drop-in,.drop-before,.drop-after').forEach((x) =>
    x.classList.remove('drop-in', 'drop-before', 'drop-after'),
  );
  drag.target = null;
  const under = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.node');
  if (under && under.dataset.id !== drag.id && !contains(find(drag.id).node, under.dataset.id)) {
    const r = under.getBoundingClientRect(),
      org = curLayout() === 'org',
      rr = org ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const mode =
      under.dataset.id === viewRoot().id ? 'in' : rr < 0.25 ? 'before' : rr > 0.75 ? 'after' : 'in';
    under.classList.add('drop-' + mode);
    drag.target = under.dataset.id;
    drag.mode = mode;
  }
});
export function endDrag(e) {
  if (!drag) return;
  const d = drag;
  drag = null;
  canvas.classList.remove('panning');
  if (d.type === 'box') {
    $('#marq').hidden = true;
    if (!e) return;
    const r = boxRect(d, e);
    if (r.r - r.l < 4 && r.b - r.t < 4) return;
    const hit = [];
    L.forEach((b, id) => {
      const q = b.el.getBoundingClientRect();
      if (q.right >= r.l && q.left <= r.r && q.bottom >= r.t && q.top <= r.b) hit.push(id);
    });
    const ids = d.add ? [...new Set([...d.base, ...hit])] : hit;
    if (ids.length) setMulti(ids, ids.includes(S.sel) ? S.sel : hit[0]);
    return;
  }
  if (d.type !== 'node' || !d.moved) return;
  $$('.drop-in,.drop-before,.drop-after').forEach((x) =>
    x.classList.remove('drop-in', 'drop-before', 'drop-after'),
  );
  if (d.target) {
    commit(() => moveNode(d.id, d.target, d.mode));
    return;
  }
  const f = find(d.id);
  if (e && f && f.parent === S.map.root && !S.focusId && S.map.layout === 'map') {
    const r = canvas.getBoundingClientRect(),
      wx = (e.clientX - r.left - S.panX) / S.zoom,
      side = wx < 0 ? 'left' : 'right';
    if (side !== f.node.side) {
      commit(() => {
        f.node.side = side;
        const a = S.map.root.children;
        a.splice(a.indexOf(f.node), 1);
        a.push(f.node);
      });
      return;
    }
  }
  render({ keepInspector: true });
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', () => endDrag(null));
canvas.addEventListener('dblclick', (e) => {
  if (S.present) return;
  // Com setPointerCapture no pointerdown, o alvo do dblclick vira o próprio #canvas;
  // por isso localizamos o elemento real sob o cursor.
  const hit = document.elementFromPoint(e.clientX, e.clientY);
  const nel = hit?.closest?.('.node');
  if (!nel || hit.closest('.tog,[data-act]')) return;
  if (S.editing === nel.dataset.id) return;
  e.preventDefault();
  startEdit(nel.dataset.id);
});
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (S.present) return;
    if (e.ctrlKey || e.metaKey) {
      const r = canvas.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0018), e.clientX - r.left, e.clientY - r.top);
    } else {
      const k = e.deltaMode === 1 ? 20 : 1;
      if (e.shiftKey) {
        S.panX -= e.deltaY * k;
      } else {
        S.panX -= e.deltaX * k;
        S.panY -= e.deltaY * k;
      }
      applyTransform();
    }
  },
  { passive: false },
);
