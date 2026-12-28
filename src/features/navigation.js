/** Navegação entre tópicos pelas setas do teclado. */
import { find, kids } from '../core/model.js';
import { curLayout, viewRoot } from '../core/operations.js';
import { S } from '../core/state.js';
import { select } from './selection.js';
import { L } from '../render/render.js';
import { ensureVisible } from '../render/viewport.js';

export function navigate(key) {
  const vr = viewRoot();
  if (!S.sel || !L.get(S.sel)) {
    select(vr.id);
    return;
  }
  const f = find(S.sel),
    cur = L.get(S.sel),
    lay = curLayout(),
    ks = kids(f.node);
  const pick = (arr) => (arr.length ? arr[Math.floor((arr.length - 1) / 2)].id : null);
  let target = null;
  if (lay === 'org') {
    if (key === 'ArrowUp' && S.sel !== vr.id) target = f.parent.id;
    if (key === 'ArrowDown') target = pick(ks);
  } else if (S.sel === vr.id) {
    if (key === 'ArrowRight') target = pick(ks.filter((c) => lay !== 'map' || c.side !== 'left'));
    if (key === 'ArrowLeft' && lay === 'map') target = pick(ks.filter((c) => c.side === 'left'));
  } else {
    const out = cur.dir > 0 ? 'ArrowRight' : 'ArrowLeft',
      back = cur.dir > 0 ? 'ArrowLeft' : 'ArrowRight';
    if (key === out) target = pick(ks);
    if (key === back) target = f.parent.id;
  }
  if (!target) {
    const cx = cur.x + cur.w / 2,
      cy = cur.y + cur.h / 2;
    let bs = Infinity;
    L.forEach((b, id) => {
      if (id === S.sel) return;
      const dx = b.x + b.w / 2 - cx,
        dy = b.y + b.h / 2 - cy;
      let p, s;
      if (key === 'ArrowRight') {
        p = dx;
        s = dy;
      } else if (key === 'ArrowLeft') {
        p = -dx;
        s = dy;
      } else if (key === 'ArrowDown') {
        p = dy;
        s = dx;
      } else {
        p = -dy;
        s = dx;
      }
      if (p <= 4) return;
      const sc = p + Math.abs(s) * 2.5;
      if (sc < bs) {
        bs = sc;
        target = id;
      }
    });
  }
  if (target) {
    select(target);
    ensureVisible(target);
  }
}
