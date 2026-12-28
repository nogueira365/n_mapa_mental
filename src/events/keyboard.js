/** Atalhos de teclado e colar (texto, ramos e imagens). */
import { commit, redo, undo } from '../core/history.js';
import { balanceSide, find } from '../core/model.js';
import {
  addChild,
  addSibling,
  copySel,
  deleteSel,
  duplicateSel,
  pasteNodes,
  reorder,
  setNodeImage,
  toggleCollapse,
  viewRoot,
} from '../core/operations.js';
import { flushSave } from '../core/persistence.js';
import { S } from '../core/state.js';
import { $ } from '../core/utils.js';
import { startEdit } from '../features/editing.js';
import { navigate } from '../features/navigation.js';
import { endPresent, goSlide } from '../features/presentation.js';
import { deselect, select, selectAll, targets } from '../features/selection.js';
import { parseOutline } from '../io/parsers.js';
import { render } from '../render/render.js';
import { fit, zoomAt } from '../render/viewport.js';
import { POP, closePop, renderPop, updateOverlay } from '../ui/popover.js';
import { closeMenus, openSide, toggleZen } from '../ui/shell.js';
import { toast } from '../ui/toast.js';

document.addEventListener('keydown', (e) => {
  if (S.present) {
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) {
      e.preventDefault();
      goSlide(S.present.i + 1);
    } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) {
      e.preventDefault();
      goSlide(S.present.i - 1);
    } else if (k === 'Home') {
      e.preventDefault();
      goSlide(0);
    } else if (k === 'End') {
      e.preventDefault();
      goSlide(1e9);
    } else if (k === 'Escape') {
      e.preventDefault();
      endPresent();
    }
    return;
  }
  const tg = e.target,
    typing = tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName),
    k = e.key,
    ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.shiftKey && k.toLowerCase() === 'f') {
    e.preventDefault();
    toggleZen();
    return;
  }
  if (ctrl && k.toLowerCase() === 'f') {
    e.preventDefault();
    if (document.body.classList.contains('zen')) toggleZen(false);
    $('#searchBox').classList.add('open');
    $('#q').focus();
    $('#q').select();
    return;
  }
  if (typing || $('dialog[open]') || !S.map) return;
  // Menu ou gaveta abertos: Esc fecha, e os atalhos não mexem no mapa que está atrás.
  const side = document.body.classList.contains('sbopen');
  if (side || $('.menu:not([hidden])')) {
    if (k === 'Escape') {
      e.preventDefault();
      closeMenus();
      openSide(false);
      return;
    }
    if (side) return;
  }
  if (ctrl) {
    switch (k.toLowerCase()) {
      case 'z':
        e.preventDefault();
        e.shiftKey ? redo() : undo();
        return;
      case 'y':
        e.preventDefault();
        redo();
        return;
      case 'c':
        if (S.sel) {
          e.preventDefault();
          copySel(false);
        }
        return;
      case 'x':
        if (S.sel) {
          e.preventDefault();
          copySel(true);
        }
        return;
      case 'd':
        e.preventDefault();
        duplicateSel();
        return;
      case 'a':
        e.preventDefault();
        selectAll();
        return;
      case 'b':
      case 'i': {
        e.preventDefault();
        const T = targets(),
          key = k.toLowerCase() === 'b' ? 'bold' : 'italic';
        if (!T.length) return;
        const on = !T[0][key];
        commit(() =>
          T.forEach((t) => {
            if (on) t[key] = true;
            else delete t[key];
          }),
        );
        if (POP) {
          renderPop();
          updateOverlay();
        }
        return;
      }
      case 's':
        e.preventDefault();
        flushSave();
        toast('Salvo neste navegador. Para guardar em arquivo: Exportar → Backup.');
        return;
      case '0':
        e.preventDefault();
        fit();
        return;
    }
    return;
  }
  if (S.view === 'list') return;
  if (S.multi.size > 1 && !['Delete', 'Backspace', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(k))
    select(S.sel);
  switch (k) {
    case 'Tab':
    case 'Insert':
      e.preventDefault();
      addChild();
      return;
    case 'Enter':
      e.preventDefault();
      e.shiftKey ? addChild() : addSibling();
      return;
    case 'Delete':
    case 'Backspace':
      e.preventDefault();
      deleteSel();
      return;
    case 'F2':
      e.preventDefault();
      if (S.sel) startEdit(S.sel);
      return;
    case ' ':
      e.preventDefault();
      if (S.sel) toggleCollapse(S.sel);
      return;
    case 'Escape':
      if (POP) {
        closePop();
        updateOverlay();
      } else if (S.multi.size > 1) select(S.sel);
      else if (S.connectFrom) {
        S.connectFrom = null;
        render({ keepInspector: true });
      } else deselect();
      return;
    case 'ArrowUp':
    case 'ArrowDown':
      if (e.altKey) {
        e.preventDefault();
        reorder(k === 'ArrowUp' ? -1 : 1);
        return;
      }
    // falls through
    case 'ArrowLeft':
    case 'ArrowRight':
      e.preventDefault();
      navigate(k);
      return;
    case '+':
    case '=':
      zoomAt(1.2);
      return;
    case '-':
      zoomAt(1 / 1.2);
      return;
  }
  if (k.length === 1 && !e.altKey && S.sel) {
    e.preventDefault();
    startEdit(S.sel, k);
  }
});
document.addEventListener('paste', (e) => {
  const tg = e.target;
  if (tg.isContentEditable || /^(INPUT|TEXTAREA)$/.test(tg.tagName) || !S.map || S.present) return;
  const items = [...(e.clipboardData?.items || [])],
    img = items.find((i) => i.type.startsWith('image/'));
  if (img && S.sel) {
    e.preventDefault();
    setNodeImage(S.sel, img.getAsFile());
    return;
  }
  const txt = (e.clipboardData?.getData('text') || '').replace(/\r\n/g, '\n');
  if (S.clip && (!txt || txt === S.clipText)) {
    e.preventDefault();
    pasteNodes(S.clip);
    return;
  }
  if (txt.trim()) {
    e.preventDefault();
    const r = parseOutline(txt, 'Colado');
    if (!r) return;
    const f = find(S.sel || viewRoot().id);
    if (!f) return;
    const add = r.text === 'Colado' && r.children.length ? r.children : [r];
    commit(() => {
      f.node.collapsed = false;
      add.forEach((c) => {
        if (f.node === S.map.root) c.side = balanceSide();
        f.node.children.push(c);
      });
      S.sel = add[0].id;
    });
  }
});
$('#fImg').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (f) setNodeImage(e.target.dataset.id, f);
  e.target.value = '';
});
