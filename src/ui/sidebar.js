/** Gaveta "Meus mapas" e lista de tarefas. */
import { PRIO, fi } from '../config/icons.js';
import { walk } from '../core/model.js';
import { S } from '../core/state.js';
import { $, esc, fmtDate, norm, today } from '../core/utils.js';

export function renderSidebar() {
  const q = norm($('#mapFilter').value);
  const cur = S.map?.id;
  const list = S.index.filter((e) => !q || norm(e.title).includes(q)).sort((a, b) => b.updated - a.updated);
  $('#mapList').innerHTML = list.length
    ? list
        .map(
          (
            e,
          ) => `<div class="mi ${e.id === cur ? 'on' : ''}" data-id="${e.id}"><div class="mt">${esc(e.title)}</div><div class="md">${new Date(e.updated).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>
    <div class="ma"><button data-a="ren" title="Renomear">${fi('pen')}</button><button data-a="dup" title="Duplicar">${fi('copy')}</button><button data-a="del" title="Excluir">${fi('trash')}</button></div></div>`,
        )
        .join('')
    : '<div class="empty">Nenhum mapa</div>';
  if (S.sideTab === 'tasks') renderTasks();
}
export function renderTasks() {
  if (!S.map) return;
  const fl = $('#taskFilter').value,
    td = today(),
    items = [];
  walk(S.map.root, (n) => {
    if (!n.task) return;
    const late = n.task.due && !n.task.done && n.task.due < td;
    if (fl === 'open' && n.task.done) return;
    if (fl === 'late' && !late) return;
    items.push({ n, late });
  });
  items.sort(
    (a, b) => a.n.task.done - b.n.task.done || ((a.n.task.due || '9999') < (b.n.task.due || '9999') ? -1 : 1),
  );
  $('#taskList').innerHTML = items.length
    ? items
        .map(
          ({
            n,
            late,
          }) => `<div class="ti ${n.task.done ? 'done' : ''}" data-id="${n.id}"><input type="checkbox" ${n.task.done ? 'checked' : ''}><div><div class="tt">${esc(n.text || 'Tópico')}</div>
    <div class="tm ${late ? 'late' : ''}">${[n.task.prio && PRIO[n.task.prio] ? PRIO[n.task.prio].dot : '', n.task.who ? fi('user') + esc(n.task.who) : '', n.task.due ? fi('calendar') + fmtDate(n.task.due) + (late ? ' (atrasada)' : '') : ''].filter(Boolean).join(' · ') || 'sem detalhes'}</div></div></div>`,
        )
        .join('')
    : '<div class="empty">Nenhuma tarefa aqui.<br>Clique em um tópico e use o botão Tarefa da barra.</div>';
}
