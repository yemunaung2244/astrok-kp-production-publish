import { chartKey } from '../chart-sync.js';

export const savedChartKeys = {
  kp: 'astrok.kp.web.charts.v2',
  msann: 'astrok.web.msann.saved.v1',
  trisakka: 'astrok.web.trisakka.saved.v1',
};

const bridge = globalThis.AstroKSavedFolder;
const requests = new Map();
let sequence = 0;
let status = 'permission_required';
let loading = false;
let ready = false;
let dirty = false;
let saving = false;
let onRestore;

if (bridge) {
  bridge.onmessage = event => {
    const reply = JSON.parse(event.data);
    requests.get(reply.id)?.(reply);
    requests.delete(reply.id);
  };
}

function request(action, fields = {}) {
  return new Promise(resolve => {
    const id = ++sequence;
    requests.set(id, resolve);
    try {
      bridge.postMessage(JSON.stringify({ id, action, ...fields }));
    } catch {
      requests.delete(id);
      resolve({ status: 'error' });
    }
  });
}

function localRows(storageKey) {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(rows) ? rows.filter(row => row && typeof row === 'object' && !Array.isArray(row)) : [];
  } catch {
    return [];
  }
}

function rowKey(collection, row) {
  if (collection === 'kp') return chartKey(row);
  return JSON.stringify(Object.keys(row).sort().map(key => [key, row[key]]));
}

export function mergeSavedChartRows(collection, local, backup) {
  const rows = new Map();
  for (const row of [...local, ...backup]) {
    const key = rowKey(collection, row);
    if (!rows.has(key)) rows.set(key, row);
  }
  return [...rows.values()];
}

function snapshot() {
  return Object.fromEntries(Object.entries(savedChartKeys).map(([collection, key]) => [collection, localRows(key)]));
}

const messages = {
  permission_required: ['ဖိုင်တွဲချိတ်ရန် Documents သို့မဟုတ် AstroK Saved ကို ရွေးပါ။', 'Choose Documents or AstroK Saved to connect.'],
  choose_documents: ['ဖုန်း၏ Internal storage ထဲက Documents သို့မဟုတ် AstroK Saved ကို ရွေးပါ။', 'Choose Documents or AstroK Saved in internal storage.'],
  cancelled: ['ဖိုင်တွဲရွေးခြင်းကို ပိတ်လိုက်ပါသည်။', 'Folder selection cancelled.'],
  loading: ['ဇာတာဖိုင်တွဲ ဖတ်နေပါသည်…', 'Reading the backup folder…'],
  saving: ['ဇာတာများ ကူးသိမ်းနေပါသည်…', 'Backing up charts…'],
  saved: ['ဇာတာများကို Documents / AstroK Saved ထဲ ကူးသိမ်းပြီးပါပြီ။', 'Charts backed up in Documents / AstroK Saved.'],
  error: ['ဇာတာဖိုင်တွဲကို အသုံးပြုလို့မရသေးပါ။ ထပ်စမ်းပါ။', 'Could not access the backup folder. Try again.'],
};

function syncStatus(english) {
  const label = messages[status]?.[english ? 1 : 0] ?? '';
  for (const panel of document.querySelectorAll('[data-chart-backup]')) {
    panel.querySelector('[role="status"]').textContent = label;
    panel.querySelector('button').disabled = loading || saving;
  }
}

let languageEnglish = false;

function setStatus(value) {
  status = value;
  syncStatus(languageEnglish);
}

async function flush() {
  if (!bridge || !ready || saving || loading || !dirty) return;
  saving = true;
  setStatus('saving');
  try {
    while (dirty && ready && !loading) {
      dirty = false;
      const result = await request('save', { charts: snapshot() });
      if (result.status !== 'saved') {
        dirty = true;
        if (result.status === 'permission_required') ready = false;
        setStatus(result.status);
        return;
      }
    }
    setStatus('saved');
  } catch {
    dirty = true;
    setStatus('error');
  } finally {
    saving = false;
    syncStatus(languageEnglish);
  }
}

async function load(action) {
  if (!bridge || loading || saving) return;
  loading = true;
  const wasReady = ready;
  const oldStatus = status;
  setStatus('loading');
  try {
    const result = await request(action);
    if (result.status !== 'connected') {
      if (result.status === 'permission_required') ready = false;
      setStatus(wasReady && result.status === 'cancelled' ? oldStatus : result.status);
      return;
    }
    for (const [collection, key] of Object.entries(savedChartKeys)) {
      const backup = result.charts?.[collection] ?? [];
      const existing = localRows(key);
      // On an ordinary restart, a local collection includes any saves or deletions
      // made since the last successful backup. Only merge when linking a folder.
      const rows = action === 'connect' ? mergeSavedChartRows(collection, existing, backup)
        : localStorage.getItem(key) === null ? backup : existing;
      if (localStorage.getItem(key) !== null || rows.length) localStorage.setItem(key, JSON.stringify(rows));
    }
    ready = true;
    dirty = true;
    onRestore?.();
  } catch {
    setStatus('error');
  } finally {
    loading = false;
    syncStatus(languageEnglish);
    if (ready && dirty) void flush();
  }
}

export function initializeSavedChartBackup(restored) {
  if (!bridge) return;
  onRestore = restored;
  void load('load');
}

export function queueSavedChartBackup() {
  if (!bridge) return;
  dirty = true;
  void flush();
}

export function isSavedChartBackupBusy() {
  return loading || saving;
}

export function renderSavedChartBackup(english) {
  if (!bridge) return '';
  return `<section class="saved-chart-folder" data-chart-backup>
    <button type="button" class="ios-soft-action-btn">${ready
      ? (english ? 'Back up AstroK Saved' : 'AstroK Saved ထဲ ကူးသိမ်းရန်')
      : (english ? 'Connect AstroK Saved' : 'AstroK Saved ဖိုင်တွဲ ချိတ်ရန်')}</button>
    <p role="status"></p>
  </section>`;
}

export function bindSavedChartBackup(english) {
  if (!bridge) return;
  languageEnglish = english;
  for (const panel of document.querySelectorAll('[data-chart-backup]')) {
    panel.querySelector('button').onclick = () => {
      if (!ready) void load('connect');
      else queueSavedChartBackup();
    };
  }
  syncStatus(english);
}
