import { FONT_SCALE_KEY, initFontScale } from './font-size.js';

export const PROFILE_PHOTO_KEY = 'astrok.web.profile.photo';
export const PROFILE_NAME_KEY = 'astrok.web.profile.displayName';
const AUTO_BACKUP_META_KEY = 'astrok.autoBackup.meta.v1';

export const BACKUP_KEYS = {
  profileName: PROFILE_NAME_KEY,
  profilePhoto: PROFILE_PHOTO_KEY,
  kpCharts: 'astrok.kp.web.charts.v2',
  kpDisplay: 'astrok.kp.web.chart.display.v1',
  trisakkaCharts: 'astrok.web.trisakka.saved.v1',
  trisakkaStyle: 'astrok.web.trisakka.style.v1',
  trisakkaTheme: 'astrok.web.trisakka.theme.v1',
  msannCharts: 'astrok.web.msann.saved.v1',
  vargasCharts: 'astrok.web.vargas.saved.v1',
  lang: 'astrok.kp.web.lang',
  billingNotifs: 'astrok.notifications.billing.v1',
  notifSeenIds: 'astrok.notifications.seenIds.v1',
  offlineLicenses: 'astrok.offline.licenses.v1',
  offlineInstallation: 'astrok.offline.installation.v1',
  fontScale: FONT_SCALE_KEY
};

const TRACKED_KEY_SET = new Set(Object.values(BACKUP_KEYS));
const JSON_FIELDS = new Set([
  'kpCharts',
  'kpDisplay',
  'trisakkaCharts',
  'msannCharts',
  'vargasCharts',
  'billingNotifs',
  'notifSeenIds',
  'offlineLicenses'
]);

const IDB_NAME = 'AstroKProAutoBackupDB';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'latest';

let storageHookInstalled = false;
let suppressStorageHook = false;
let debounceTimer = null;
let lastRestoredInfo = null;

function readLocalArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getBackupStats() {
  const kp = readLocalArray(BACKUP_KEYS.kpCharts).length;
  const trisakka = readLocalArray(BACKUP_KEYS.trisakkaCharts).length;
  const msann = readLocalArray(BACKUP_KEYS.msannCharts).length;
  const vargas = readLocalArray(BACKUP_KEYS.vargasCharts).length;
  const plans = readLocalArray(BACKUP_KEYS.offlineLicenses).length;
  const notifs = readLocalArray(BACKUP_KEYS.billingNotifs).length;
  return { kp, trisakka, msann, vargas, plans, notifs, total: kp + trisakka + msann + vargas };
}

export function countPayloadCharts(payload) {
  const d = payload?.data;
  if (!d || typeof d !== 'object') return 0;
  const kp = Array.isArray(d.kpCharts) ? d.kpCharts.length : 0;
  const tri = Array.isArray(d.trisakkaCharts) ? d.trisakkaCharts.length : 0;
  const ms = Array.isArray(d.msannCharts) ? d.msannCharts.length : 0;
  const vg = Array.isArray(d.vargasCharts) ? d.vargasCharts.length : 0;
  return kp + tri + ms + vg;
}

export function countPayloadPlans(payload) {
  const d = payload?.data;
  return Array.isArray(d?.offlineLicenses) ? d.offlineLicenses.length : 0;
}

export function isValidBackupPayload(parsed) {
  return Boolean(parsed && parsed.app === 'AstroK Pro' && parsed.data && typeof parsed.data === 'object');
}

export function hasMeaningfulPayload(payload) {
  if (!isValidBackupPayload(payload)) return false;
  if (countPayloadCharts(payload) > 0) return true;
  if (countPayloadPlans(payload) > 0) return true;
  const d = payload.data;
  if (typeof d.profileName === 'string' && d.profileName.trim() && d.profileName.trim() !== 'AstroK Pro') return true;
  if (typeof d.profilePhoto === 'string' && d.profilePhoto.trim()) return true;
  if (Array.isArray(d.billingNotifs) && d.billingNotifs.length > 0) return true;
  return false;
}

export function buildOfflineBackupPayload() {
  const data = {};
  for (const [field, key] of Object.entries(BACKUP_KEYS)) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      data[field] = JSON_FIELDS.has(field) ? JSON.parse(raw) : raw;
    } catch {}
  }
  return {
    app: 'AstroK Pro',
    version: 2,
    exportedAt: new Date().toISOString(),
    data
  };
}

export function applyBackupPayload(parsed) {
  if (!isValidBackupPayload(parsed)) throw new Error('INVALID_BACKUP');
  const d = parsed.data;
  suppressStorageHook = true;
  try {
    const setStr = (key, val) => {
      if (typeof val === 'string') localStorage.setItem(key, val);
    };
    const setArr = (key, val) => {
      if (Array.isArray(val)) localStorage.setItem(key, JSON.stringify(val));
    };
    const setObj = (key, val) => {
      if (val && typeof val === 'object' && !Array.isArray(val)) localStorage.setItem(key, JSON.stringify(val));
    };

    setStr(BACKUP_KEYS.profileName, d.profileName);
    setStr(BACKUP_KEYS.profilePhoto, d.profilePhoto);
    setArr(BACKUP_KEYS.kpCharts, d.kpCharts);
    setObj(BACKUP_KEYS.kpDisplay, d.kpDisplay);
    setArr(BACKUP_KEYS.trisakkaCharts, d.trisakkaCharts);
    setStr(BACKUP_KEYS.trisakkaStyle, d.trisakkaStyle);
    setStr(BACKUP_KEYS.trisakkaTheme, d.trisakkaTheme);
    setArr(BACKUP_KEYS.msannCharts, d.msannCharts);
    setArr(BACKUP_KEYS.vargasCharts, d.vargasCharts);
    setStr(BACKUP_KEYS.lang, d.lang);
    setArr(BACKUP_KEYS.billingNotifs, d.billingNotifs);
    setArr(BACKUP_KEYS.notifSeenIds, d.notifSeenIds);
    if (typeof d.offlineInstallation === 'string' && d.offlineInstallation.trim()) {
      localStorage.setItem(BACKUP_KEYS.offlineInstallation, d.offlineInstallation);
    }
    if (Array.isArray(d.offlineLicenses) && d.offlineLicenses.length > 0) {
      const validTokens = d.offlineLicenses.filter(tok => typeof tok === 'string' && tok.trim());
      if (validTokens.length > 0) {
        const existing = readLocalArray(BACKUP_KEYS.offlineLicenses);
        const merged = [...new Set([...existing, ...validTokens])];
        localStorage.setItem(BACKUP_KEYS.offlineLicenses, JSON.stringify(merged));
      }
    }
    setStr(BACKUP_KEYS.fontScale, d.fontScale);
    initFontScale();
  } finally {
    suppressStorageHook = false;
  }
  return countPayloadCharts(parsed);
}

export function hasAndroidBackupBridge() {
  return (
    typeof window !== 'undefined' &&
    typeof window.AstroKAndroid?.saveAutoBackup === 'function' &&
    typeof window.AstroKAndroid?.readAutoBackup === 'function'
  );
}

function readAndroidBridgeBackup() {
  if (!hasAndroidBackupBridge()) return null;
  try {
    const raw = window.AstroKAndroid.readAutoBackup();
    if (!raw || typeof raw !== 'string') return null;
    const parsed = JSON.parse(raw);
    return isValidBackupPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeAndroidBridgeBackup(payload) {
  if (!hasAndroidBackupBridge()) return false;
  try {
    window.AstroKAndroid.saveAutoBackup(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function openBackupDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IDB_UNAVAILABLE'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IDB_OPEN_FAILED'));
  });
}

async function readIdbBackup() {
  try {
    const db = await openBackupDB();
    return await new Promise(resolve => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        const val = req.result;
        resolve(isValidBackupPayload(val) ? val : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

async function writeIdbBackup(payload) {
  try {
    const db = await openBackupDB();
    return await new Promise(resolve => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

function saveMeta(meta) {
  try {
    localStorage.setItem(AUTO_BACKUP_META_KEY, JSON.stringify(meta));
  } catch {}
}

export function getAutoBackupStatus() {
  let meta = {};
  try {
    meta = JSON.parse(localStorage.getItem(AUTO_BACKUP_META_KEY) || '{}') || {};
  } catch {}
  return {
    enabled: true,
    nativeBridge: hasAndroidBackupBridge(),
    lastSavedAt: typeof meta.lastSavedAt === 'string' ? meta.lastSavedAt : '',
    totalCharts: Number.isFinite(meta.totalCharts) ? meta.totalCharts : getBackupStats().total,
    lastRestored: lastRestoredInfo
  };
}

export async function saveAutoBackupNow() {
  const payload = buildOfflineBackupPayload();
  if (!hasMeaningfulPayload(payload)) return false;

  const nativeSaved = writeAndroidBridgeBackup(payload);
  const idbSaved = await writeIdbBackup(payload);
  if (nativeSaved || idbSaved) {
    saveMeta({
      lastSavedAt: payload.exportedAt,
      totalCharts: countPayloadCharts(payload),
      nativeSaved,
      idbSaved
    });
    return true;
  }
  return false;
}

export function scheduleAutoBackup(delayMs = 500) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void saveAutoBackupNow();
  }, delayMs);
}

function installStorageAutoBackupHook() {
  if (storageHookInstalled || typeof Storage === 'undefined' || typeof localStorage === 'undefined') return;
  storageHookInstalled = true;

  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;

  Storage.prototype.setItem = function (key, value) {
    origSetItem.call(this, key, value);
    if (!suppressStorageHook && this === window.localStorage && TRACKED_KEY_SET.has(String(key))) {
      scheduleAutoBackup();
    }
  };

  Storage.prototype.removeItem = function (key) {
    origRemoveItem.call(this, key);
    if (!suppressStorageHook && this === window.localStorage && TRACKED_KEY_SET.has(String(key))) {
      scheduleAutoBackup();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        clearTimeout(debounceTimer);
        debounceTimer = null;
        void saveAutoBackupNow();
      }
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
      clearTimeout(debounceTimer);
      debounceTimer = null;
      const payload = buildOfflineBackupPayload();
      if (hasMeaningfulPayload(payload)) {
        writeAndroidBridgeBackup(payload);
      }
    });
  }
}

function pickBestBackup(candidates) {
  const valid = candidates.filter(c => c && hasMeaningfulPayload(c.payload));
  if (!valid.length) return null;
  valid.sort((a, b) => {
    const planDiff = countPayloadPlans(b.payload) - countPayloadPlans(a.payload);
    if (planDiff !== 0) return planDiff;
    const countDiff = countPayloadCharts(b.payload) - countPayloadCharts(a.payload);
    if (countDiff !== 0) return countDiff;
    const tA = Date.parse(a.payload.exportedAt || '') || 0;
    const tB = Date.parse(b.payload.exportedAt || '') || 0;
    return tB - tA;
  });
  return valid[0];
}

export async function initAutoBackup(onAutoRestored = null) {
  installStorageAutoBackupHook();
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {}

  const currentLocal = buildOfflineBackupPayload();
  const localHasData = hasMeaningfulPayload(currentLocal);

  if (!localHasData) {
    const nativePayload = readAndroidBridgeBackup();
    if (nativePayload && hasMeaningfulPayload(nativePayload)) {
      const restoredCharts = applyBackupPayload(nativePayload);
      const restoredPlans = countPayloadPlans(nativePayload);
      lastRestoredInfo = {
        source: 'android',
        charts: restoredCharts,
        plans: restoredPlans,
        restoredAt: new Date().toISOString()
      };
      void writeIdbBackup(nativePayload);
      saveMeta({
        lastSavedAt: nativePayload.exportedAt || new Date().toISOString(),
        totalCharts: restoredCharts,
        nativeSaved: true,
        idbSaved: true
      });
      if (typeof onAutoRestored === 'function') onAutoRestored(lastRestoredInfo);
      return lastRestoredInfo;
    }

    const idbPayload = await readIdbBackup();
    const best = pickBestBackup([
      nativePayload ? { source: 'android', payload: nativePayload } : null,
      idbPayload ? { source: 'indexeddb', payload: idbPayload } : null
    ]);
    if (best) {
      const restoredCharts = applyBackupPayload(best.payload);
      const restoredPlans = countPayloadPlans(best.payload);
      lastRestoredInfo = {
        source: best.source,
        charts: restoredCharts,
        plans: restoredPlans,
        restoredAt: new Date().toISOString()
      };
      writeAndroidBridgeBackup(best.payload);
      saveMeta({
        lastSavedAt: best.payload.exportedAt || new Date().toISOString(),
        totalCharts: restoredCharts,
        nativeSaved: hasAndroidBackupBridge(),
        idbSaved: true
      });
      if (typeof onAutoRestored === 'function') onAutoRestored(lastRestoredInfo);
      return lastRestoredInfo;
    }
  } else {
    void saveAutoBackupNow();
  }

  return null;
}
