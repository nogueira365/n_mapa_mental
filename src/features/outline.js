/** Visão em lista (tópicos indentados) e seus atalhos. */
import { fi, renderIcon } from '../config/icons.js';
import { commit, redo, snap, undo } from '../core/history.js';
import { balanceSide, find, kids } from '../core/model.js';
import { deleteSel, moveNode, toggleCollapse, viewRoot } from '../core/operations.js';
import { scheduleSave } from '../core/persistence.js';
import { S } from '../core/state.js';
import { $, $$, esc, uid } from '../core/utils.js';
import { INFO } from '../render/render.js';
import { renderTop } from '../ui/topbar.js';

export function renderList(opt = {}) {
  const box = $('#outline'),
    vr = viewRoot(),
    base = INFO.get(vr.id).d;
  let h = '<div class="ol">';
  (function rec(n) {
    const inf = INFO.get(n.id),
      d = inf.d - base;
    h += `<div class="orow${n.id === S.sel ? ' sel' : ''}${n.task?.done ? ' done' : ''}" data-id="${n.id}" style="--d:${d};--c:${d === 0 ? 'var(--root)' : inf.color}">
      <button class="obul" tabindex="-1" title="${n.children.length ? 'Recolher/expandir' : ''}">${n.children.length ? (n.collapsed ? '▸' : '▾') : '•'}</button>
      ${n.task ? `<input type="checkbox" class="ochk" ${n.task.done ? 'checked' : ''}>` : ''}${n.icon ? `<span class="oicon" style="color:var(--c)">${renderIcon(n.icon)}</span>` : ''}
      <input class="otext${d === 0 ? ' oroot' : ''}" value="${esc(n.text)}" placeholder="Tópico">${n.note ? `<span class="obadge" title="Tem nota">${fi('note')}</span>` : ''}${n.link ? `<span class="obadge" title="Tem link">${fi('link')}</span>` : ''}
      ${n.children.length && n.collapsed ? `<span class="ocnt">${n.children.length}</span>` : ''}</div>`;
    kids(n).forEach(rec);
  })(vr);
  h +=
    '</div><div class="ohint">Enter: novo tópico · Tab / Shift+Tab: descer / subir de nível · ↑↓: navegar · Backspace em linha vazia: excluir</div>';
  box.innerHTML = h;
  if (opt.focusId) focusRow(opt.focusId);
}
export function focusRow(id) {
  const inp = id && $(`.orow[data-id="${id}"] .otext`);
  if (inp) {
    inp.focus();
    const n = inp.value.length;
    inp.setSelectionRange(n, n);
  }
}
export const ol = $('#outline');
/** Guarda o texto digitado na linha como um passo próprio do desfazer. */
function flushRow(inp) {
  if (!S.listSnap || inp.value === S.listOrig) return;
  S.undo.push(S.listSnap);
  S.redo = [];
  S.listSnap = snap();
  S.listOrig = inp.value;
  renderTop();
}
ol.addEventListener('focusin', (e) => {
  const inp = e.target.closest('.otext');
  if (!inp) return;
  const row = inp.closest('.orow'),
    id = row.dataset.id;
  if (S.sel !== id) {
    S.sel = id;
    S.selLink = null;
    $$('.orow.sel').forEach((r) => r.classList.remove('sel'));
    row.classList.add('sel');
  }
  S.listSnap = snap();
  S.listOrig = inp.value;
});
ol.addEventListener('input', (e) => {
  const inp = e.target.closest('.otext');
  if (!inp) return;
  const n = find(inp.closest('.orow').dataset.id)?.node;
  if (n) {
    n.text = inp.value;
    scheduleSave();
    renderTop();
  }
});
ol.addEventListener('change', (e) => {
  const t = e.target;
  if (t.classList.contains('otext')) {
    flushRow(t);
  } else if (t.classList.contains('ochk')) {
    const n = find(t.closest('.orow').dataset.id)?.node;
    if (n?.task)
      commit(() => {
        n.task.done = t.checked;
      });
  }
});
ol.addEventListener('click', (e) => {
  const b = e.target.closest('.obul');
  if (b) toggleCollapse(b.closest('.orow').dataset.id);
});
ol.addEventListener('keydown', (e) => {
  const inp = e.target.closest('.otext');
  if (!inp) return;
  const row = inp.closest('.orow'),
    id = row.dataset.id,
    f = find(id);
  if (!f) return;
  const vr = viewRoot(),
    isRoot = id === vr.id;
  if (e.key === 'Enter' || e.key === 'Tab') flushRow(inp);
  if (e.key === 'Enter') {
    e.preventDefault();
    const n = { id: uid(), text: '', children: [] };
    commit(
      () => {
        if (isRoot || (f.node.children.length && !f.node.collapsed)) {
          f.node.collapsed = false;
          f.node.children.unshift(n);
          if (f.node === S.map.root) n.side = balanceSide();
        } else {
          const a = f.parent.children;
          a.splice(a.indexOf(f.node) + 1, 0, n);
          if (f.node.side) n.side = f.node.side;
        }
        S.sel = n.id;
      },
      { focusId: n.id },
    );
  } else if (e.key === 'Tab') {
    e.preventDefault();
    if (isRoot) return;
    if (e.shiftKey) {
      if (f.parent === vr) return;
      commit(() => moveNode(id, f.parent.id, 'after'), { focusId: id });
    } else {
      const a = f.parent.children,
        i = a.indexOf(f.node);
      if (i < 1) return;
      commit(() => moveNode(id, a[i - 1].id, 'in'), { focusId: id });
    }
  } else if (e.key === 'Backspace' && inp.value === '' && !isRoot) {
    e.preventDefault();
    const prev = row.previousElementSibling?.dataset.id;
    S.sel = id;
    deleteSel();
    focusRow(prev);
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    const r = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
    if (r) focusRow(r.dataset.id);
  } else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'y')) {
    e.preventDefault();
    inp.blur();
    e.key === 'z' && !e.shiftKey ? undo() : redo();
  }
});
