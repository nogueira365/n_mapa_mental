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
 *  - Excluir um mapa no app apaga o arquivo dele na pasta.
 */
import { ensureSides } from '../core/model.js';
import { flushSave, openMap, saveIndex } from '../core/persistence.js';
import { S } from '../core/state.js';
import { LS } from '../core/storage.js';
import { renderSidebar } from '../ui/sidebar.js';
import { toast } from '../ui/toast.js';
import { isMapData, safeName } from './sync-utils.js';

const EXT = '.mindmap.json';
const FILES_KEY = 'mm.sync.files'; // { idDoMapa: nomeDoArquivo }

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
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && SYNC.state === 'ok') syncNow({ quiet: true });
  });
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
  await idbDel('dir').catch(() => {});
  setState('off');
  toast('Pasta desconectada. Os mapas continuam salvos neste navegador e na pasta.');
}

/* ---------- Escrita / exclusão de um mapa ---------- */
let chain = Promise.resolve();
const queue = (fn) => (chain = chain.then(fn, fn));

async function writeFile(name, data) {
  const fh = await SYNC.dir.getFileHandle(name, { create: true });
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
  await writeFile(name, m);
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

/** Apaga o arquivo do mapa excluído. */
export function syncRemove(id) {
  const name = files[id];
  delete files[id];
  saveFiles();
  if (!ready() || !name) return;
  queue(() => removeFile(name).catch(handleError));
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
      // 1) Lê os mapas da pasta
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
      // 2) Traz o que é novo ou mais recente
      let added = 0,
        updated = 0,
        reloadCurrent = false;
      for (const [id, { m, name }] of remote) {
        const local = LS.get('mm.map.' + id, null);
        files[id] = name;
        if (local && (local.updated || 0) >= (m.updated || 0)) continue;
        m.links = m.links || [];
        ensureSides(m);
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
      // 3) Envia o que só existe (ou está mais novo) no navegador
      let sent = 0;
      for (const e of S.index) {
        const r = remote.get(e.id),
          local = LS.get('mm.map.' + e.id, null);
        if (!local) continue;
        if (!r || (local.updated || 0) > (r.m.updated || 0)) {
          await doWrite(e.id);
          sent++;
        }
      }
      SYNC.last = Date.now();
      setState('ok');
      if (reloadCurrent) {
        openMap(S.map.id);
        toast('Este mapa foi atualizado com a versão mais recente da pasta');
      } else renderSidebar();
      if (!quiet && (added || updated || sent))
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
