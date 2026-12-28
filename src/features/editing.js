/** Edição de texto direto no tópico (contenteditable). */
import { commit, undo } from '../core/history.js';
import { find } from '../core/model.js';
import { addChild } from '../core/operations.js';
import { scheduleSave } from '../core/persistence.js';
import { S } from '../core/state.js';
import { focusRow } from './outline.js';
import { doLayout } from '../render/layout.js';
import { L, render } from '../render/render.js';
import { ensureVisible } from '../render/viewport.js';
import { renderTop } from '../ui/topbar.js';

export function startEdit(id, initial, isNew) {
  if (S.view === 'list') {
    focusRow(id);
    return;
  }
  const b = L.get(id);
  if (!b) return;
  const n = find(id)?.node;
  if (!n) return;
  const t = b.el.querySelector('.ntext');
  S.editing = id;
  S.editingNew = !!isNew;
  b.el.classList.add('editing');
  try {
    t.contentEditable = 'plaintext-only';
  } catch (e) {}
  if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true';
  t.textContent = initial != null ? initial : n.text;
  t.focus();
  const r = document.createRange();
  r.selectNodeContents(t);
  if (initial != null) r.collapse(false);
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
  t.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      finishEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finishEdit(false);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      finishEdit(true);
      if (find(id)) addChild(id);
    }
  });
  t.addEventListener('input', () => doLayout());
  t.addEventListener('blur', () => finishEdit(true));
  t.addEventListener('paste', (e) => {
    e.preventDefault();
    const tx = (e.clipboardData || window.clipboardData).getData('text');
    document.execCommand('insertText', false, tx);
  });
  ensureVisible(id);
}
export function finishEdit(save) {
  const id = S.editing;
  if (!id) return;
  S.editing = null;
  const isNew = S.editingNew;
  S.editingNew = false;
  const b = L.get(id),
    t = b?.el.querySelector('.ntext');
  let txt = t ? t.innerText.replace(/\u00a0/g, ' ').trim() : '';
  if (t) t.contentEditable = 'false';
  const f = find(id);
  if (!f) {
    render();
    return;
  }
  // Esc num tópico novo descarta. Enter/clicar fora mantém, mesmo vazio — assim dá
  // para criar o tópico e depois anexar só uma imagem ou um arquivo.
  if (isNew && !txt && save) {
    render();
    return;
  }
  if (!save) {
    if (isNew) {
      undo();
      S.redo.pop();
      renderTop();
    } else render();
    return;
  }
  // Tópico com imagem ou anexo pode ficar sem texto; nos demais, mantém o texto anterior.
  const hasMedia = !!f.node.image || !!f.node.files?.length;
  if (!txt && !hasMedia) txt = f.node.text || 'Tópico';
  if (txt === f.node.text) {
    render();
    return;
  }
  if (isNew) {
    f.node.text = txt;
    scheduleSave();
    render();
  } else
    commit(
      () => {
        f.node.text = txt;
      },
      { fromEdit: true },
    );
}
