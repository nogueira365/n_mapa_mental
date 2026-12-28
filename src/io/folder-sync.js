/**
 * Sincronização com uma pasta do computador (File System Access API — Chrome/Edge).
 *
 * A ideia é apontar para uma pasta do Google Drive para computador (ou OneDrive):
 * cada mapa vira um arquivo "Título.mindmap.json" nela e o cliente do Drive cuida
 * de subir para a nuvem. Não há login nem chave de API.
 *
 * Regras:
 *  - Ao salvar um mapa no navegador, ele também é gravado na pasta.
 *  - Ao conectar, ao clicar em "Sincronizar agora" e ao voltar para a aba, a pasta
 *    é lida: mapas que só existem lá entram na lista; em conflito, vence a versão
 *    com "updated" mais recente; mapas que só existem no navegador são gravados lá.
 *  - Excluir um mapa apaga o arquivo dele e deixa um registro em "_excluidos", para
 *    que os outros computadores também o excluam em vez de enviá-lo de novo. Se o
 *    mapa foi editado em outro lugar depois da exclusão, a edição vence e ele volta.
 */
import { CUSTOM } from '../config/theme-store.js';
import { newMap, normalizeMap } from '../core/model.js';
import { addMapToStore, flushSave, openMap, saveIndex } from '../core/persistence.js';
import { S } from '../core/state.js';
import { LS } from '../core/storage.js';
import { endPresent } from '../features/presentation.js';
import { renderSidebar } from '../ui/sidebar.js';
import { toast } from '../ui/toast.js';
import { isMapData, planSync, safeName } from './sync-utils.js';

const EXT = '.mindmap.json';
const FILES_KEY = 'mm.sync.files'; // { idDoMapa: nomeDoArquivo }
const PENDING_KEY = 'mm.sync.deleted'; // { idDoMapa: horário } — exclusões ainda não gravadas na pasta
const DELETED_DIR = '_excluidos';

export const syncSupported = typeof window !== 'undefined' && 'showDirectoryPicker' in window;

/** Estado visível para a interface. */
export const SYNC = {
  dir: null, // FileSystemDirectoryHandle
  state: 'off', // off | prompt | ok | busy | error
  last: 0, // horário da última sincronização completa
  error: '',
};
let files = LS.get(FILES_KEY, {});
const saveFiles = () => LS.set(FILES_KEY, files);
let pending = LS.get(PENDING_KEY, {});
const savePending = () => LS.set(PENDING_KEY, pending);
const listeners = [];
export const onSyncChange = (fn) => listeners.push(fn);
const emit = () => listeners.forEach((fn) => fn(SYNC));

/* ---------- IndexedDB: guarda o "handle" da pasta entre sessões ---------- */
function idb(mode, fn) {
  return new Promise((res, rej) => {
    const rq = indexedDB.open('mm-sync', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onerror = () => rej(rq.error);
    rq.onsuccess = () => {
      const tx = rq.result.transaction('kv', mode),
        r = fn(tx.objectStore('kv'));
      tx.oncomplete = () => res(r?.result);
      tx.onerror = () => rej(tx.error);
    };
  });
}
const idbGet = (k) => idb('readonly', (s) => s.get(k));
const idbSet = (k, v) => idb('readwrite', (s) => s.put(v, k));
const idbDel = (k) => idb('readwrite', (s) => s.delete(k));

/* ---------- Nomes de arquivo ---------- */
function fileNameFor(id, title) {
  const base = safeName(title),
    taken = new Set(
      Object.entries(files)
        .filter(([k]) => k !== id)
        .map(([, v]) => v.toLowerCase()),
    );
  let name = base + EXT,
    i = 2;
  while (taken.has(name.toLowerCase())) name = `${base} (${i++})${EXT}`;
  return name;
}

/* ---------- Conexão ---------- */
const ready = () => SYNC.dir && (SYNC.state === 'ok' || SYNC.state === 'busy');
function setState(st, err = '') {
  SYNC.state = st;
  SYNC.error = err;
  emit();
}

/** Na abertura do app: reaproveita a pasta escolhida antes, se o navegador ainda permitir. */
export async function initSync() {
  if (!syncSupported) return;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && SYNC.state === 'ok') syncNow({ quiet: true });
  });
  try {
    const dir = await idbGet('dir');
    if (!dir) return;
    SYNC.dir = dir;
    const p = await dir.queryPermission({ mode: 'readwrite' });
    if (p === 'granted') await syncNow();
    else setState('prompt'); // precisa de um clique do usuário para reautorizar
  } catch (e) {
    setState('error', e.message);
  }
}

/** Abre o seletor de pastas (precisa vir de um clique). */
export async function connectFolder() {
  if (!syncSupported) {
    toast('Seu navegador não permite salvar em pastas. Use o Chrome ou o Edge.', 5000);
    return;
  }
  let dir;
  try {
    dir = await window.showDirectoryPicker({ id: 'mindmap-sync', mode: 'readwrite' });
  } catch (e) {
    return; // usuário cancelou
  }
  if (SYNC.dir && !(await SYNC.dir.isSameEntry(dir))) {
    files = {};
    saveFiles();
    pending = {};
    savePending();
  }
  SYNC.dir = dir;
  await idbSet('dir', dir).catch(() => {});
  await syncNow();
  if (SYNC.state === 'ok') toast(`Sincronizando com a pasta “${dir.name}”`);
}

/** Pede de novo a permissão da pasta já conhecida (precisa vir de um clique). */
export async function reconnectFolder() {
  if (!SYNC.dir) return connectFolder();
  try {
    const p = await SYNC.dir.requestPermission({ mode: 'readwrite' });
    if (p === 'granted') await syncNow();
    else setState('prompt');
  } catch (e) {
    setState('error', e.message);
  }
}

export async function disconnectFolder() {
  SYNC.dir = null;
  SYNC.last = 0;
  files = {};
  saveFiles();
  pending = {};
  savePending();
  await idbDel('dir').catch(() => {});
  setState('off');
  toast('Pasta desconectada. Os mapas continuam salvos neste navegador e na pasta.');
}

/* ---------- Escrita / exclusão de um mapa ---------- */
let chain = Promise.resolve();
const queue = (fn) => (chain = chain.then(fn, fn));

async function writeFile(name, data, dir = SYNC.dir) {
  const fh = await dir.getFileHandle(name, { create: true });
  const w = await fh.createWritable();
  await w.write(JSON.stringify(data, null, 1));
  await w.close();
}
async function removeFile(name) {
  try {
    await SYNC.dir.removeEntry(name);
  } catch (e) {
    /* já não existe */
  }
}

async function doWrite(id) {
  const m = LS.get('mm.map.' + id, null);
  if (!m) return;
  const old = files[id],
    name = fileNameFor(id, m.root.text);
  // Leva junto o tema personalizado, que só existe neste navegador.
  await writeFile(name, { ...m, themeData: CUSTOM[m.theme] });
  if (old && old !== name) await removeFile(old);
  files[id] = name;
  saveFiles();
}

/** Grava o mapa na pasta (chamado depois de salvar no navegador). */
export function syncWrite(id) {
  if (!ready() || !id) return;
  queue(async () => {
    try {
      await doWrite(id);
      if (SYNC.state === 'error') setState('ok');
    } catch (e) {
      handleError(e);
    }
  });
}

/** Exclui o mapa também da pasta. Sem acesso a ela agora, fica pendente para a próxima sincronização. */
export function syncRemove(id) {
  if (!SYNC.dir && !files[id]) return; // nunca foi sincronizado
  pending[id] = Date.now();
  savePending();
  if (!ready()) return;
  queue(async () => {
    try {
      await flushDeleted();
      if (files[id]) await removeFile(files[id]);
      delete files[id];
      saveFiles();
    } catch (e) {
      handleError(e);
    }
  });
}

/* ---------- Registro de exclusões (um arquivo por mapa em "_excluidos") ---------- */
const deletedName = (id) => encodeURIComponent(id) + '.json';

async function flushDeleted() {
  const ids = Object.keys(pending);
  if (!ids.length) return;
  const d = await SYNC.dir.getDirectoryHandle(DELETED_DIR, { create: true });
  for (const id of ids) {
    await writeFile(deletedName(id), { id, deleted: pending[id] }, d);
    delete pending[id];
    savePending();
  }
}
async function readDeleted() {
  const out = new Map();
  let d;
  try {
    d = await SYNC.dir.getDirectoryHandle(DELETED_DIR);
  } catch (e) {
    if (e.name === 'NotFoundError') return out; // nada foi excluído ainda
    throw e;
  }
  for await (const [, h] of d.entries()) {
    if (h.kind !== 'file') continue;
    try {
      const r = JSON.parse(await (await h.getFile()).text());
      if (typeof r?.id === 'string' && r.deleted > 0) out.set(r.id, Math.max(r.deleted, out.get(r.id) || 0));
    } catch (e) {
      /* em upload: vale na próxima rodada */
    }
  }
  return out;
}
async function clearDeleted(id) {
  const d = await SYNC.dir.getDirectoryHandle(DELETED_DIR);
  await d.removeEntry(deletedName(id)).catch(() => {});
}

/** Tira do navegador os mapas excluídos em outro computador e devolve quantos eram. */
function dropLocal(ids) {
  if (!ids.length) return 0;
  const current = ids.includes(S.map?.id);
  if (current) endPresent();
  ids.forEach((id) => {
    LS.del('mm.map.' + id);
    delete files[id];
  });
  S.index = S.index.filter((x) => !ids.includes(x.id));
  if (!S.index.length) addMapToStore(newMap());
  saveIndex();
  if (current) {
    S.map = null;
    openMap(S.index[0].id);
  }
  return ids.length;
}

function handleError(e) {
  if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') setState('prompt');
  else if (e?.name === 'NotFoundError')
    setState('error', 'A pasta não foi encontrada (foi movida ou apagada?)');
  else setState('error', e?.message || String(e));
}

/* ---------- Sincronização completa ---------- */
export function syncNow({ quiet = false } = {}) {
  if (!SYNC.dir) return Promise.resolve();
  return queue(async () => {
    flushSave();
    setState('busy');
    try {
      await flushDeleted();
      // 1) Lê os mapas e o registro de exclusões da pasta
      const remote = new Map();
      for await (const [name, h] of SYNC.dir.entries()) {
        if (h.kind !== 'file' || !name.toLowerCase().endsWith(EXT)) continue;
        try {
          const m = JSON.parse(await (await h.getFile()).text());
          if (!isMapData(m)) continue;
          const prev = remote.get(m.id);
          if (!prev || (m.updated || 0) > (prev.m.updated || 0)) remote.set(m.id, { m, name });
        } catch (e) {
          /* arquivo corrompido ou em upload: ignora nesta rodada */
        }
      }
      const deleted = await readDeleted();
      // Edições e exclusões feitas durante a leitura entram na comparação
      flushSave();
      for (const id in pending) deleted.set(id, pending[id]);
      const local = new Map();
      for (const e of S.index) {
        const m = LS.get('mm.map.' + e.id, null);
        if (m) local.set(e.id, m.updated || 0);
      }
      const plan = planSync(local, new Map([...remote].map(([id, r]) => [id, r.m.updated || 0])), deleted);
      // 2) Aplica no navegador: exclusões vindas da pasta e mapas novos ou mais recentes
      let added = 0,
        updated = 0,
        reloadCurrent = false;
      for (const [id, { name }] of remote) files[id] = name;
      const dropped = dropLocal(plan.dropLocal);
      for (const id of plan.pull) {
        if (id === S.map?.id && S.editing) continue; // texto sendo digitado: fica para a próxima
        const m = normalizeMap(remote.get(id).m, { keepIds: true });
        LS.set('mm.map.' + id, m);
        const e = S.index.find((x) => x.id === id),
          title = m.root.text || 'Sem título';
        if (e) {
          e.title = title;
          e.updated = m.updated || Date.now();
          updated++;
          if (id === S.map?.id) reloadCurrent = true;
        } else {
          S.index.push({ id, title, updated: m.updated || Date.now() });
          added++;
        }
      }
      saveFiles();
      saveIndex();
      // Reabre já, antes de qualquer espera, para uma edição nova não partir da versão antiga
      if (reloadCurrent) openMap(S.map.id);
      // 3) Aplica na pasta: remove excluídos e envia o que só existe (ou está mais novo) no navegador
      for (const id of plan.dropRemote) await removeFile(remote.get(id).name);
      for (const id of plan.dropRemote) delete files[id];
      for (const id of plan.push) await doWrite(id);
      for (const id of plan.revive) await clearDeleted(id);
      saveFiles();
      const sent = plan.push.length;
      SYNC.last = Date.now();
      setState('ok');
      renderSidebar();
      if (reloadCurrent) toast('Este mapa foi atualizado com a versão mais recente da pasta');
      if (dropped) toast(`${dropped} mapa(s) excluído(s) em outro computador`, 5000);
      else if (!quiet && !reloadCurrent && (added || updated || sent))
        toast(
          [
            added && `${added} mapa(s) trazido(s) da pasta`,
            updated && `${updated} atualizado(s)`,
            sent && `${sent} enviado(s) para a pasta`,
          ]
            .filter(Boolean)
            .join(' · '),
        );
    } catch (e) {
      handleError(e);
    }
  });
}
