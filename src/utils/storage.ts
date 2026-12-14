import type { CategoryItem, DesignAsset } from '../types';
import {
  fetchVaultFromGithub,
  hasCloudReadConfig,
  hasCloudWriteConfig,
  loadCloudConfig,
  pushVaultToGithub,
  uploadMediaToGithub,
} from './githubSync';

export interface PersistedVault {
  customAssets: DesignAsset[];
  customCategories: CategoryItem[];
  favorites: string[];
  hiddenPresetIds: string[];
  deletedCustomIds?: string[];
}

export type StorageSyncStatus = 'cloud-rw' | 'cloud-ro' | 'local';

const LOCAL_BACKUP_KEY = 'design_bits_vault_v1';
const IDB_NAME = 'MotionVaultDB';
const IDB_STORE = 'vault_store';
const IDB_KEY = 'primary_vault';

const EMPTY_VAULT: PersistedVault = {
  customAssets: [],
  customCategories: [],
  favorites: [],
  hiddenPresetIds: [],
  deletedCustomIds: [],
};

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIdb(): Promise<Partial<PersistedVault> | null> {
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as Partial<PersistedVault>) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeIdb(vault: PersistedVault): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(vault, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function normalizeVault(raw: Partial<PersistedVault> | null | undefined): PersistedVault {
  if (!raw) return EMPTY_VAULT;
  return {
    customAssets: Array.isArray(raw.customAssets) ? raw.customAssets : [],
    customCategories: Array.isArray(raw.customCategories) ? raw.customCategories : [],
    favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
    hiddenPresetIds: Array.isArray(raw.hiddenPresetIds) ? raw.hiddenPresetIds : [],
    deletedCustomIds: Array.isArray(raw.deletedCustomIds) ? raw.deletedCustomIds : [],
  };
}

export function mergeVaults(localV: PersistedVault, cloudV: PersistedVault): PersistedVault {
  const deletedSet = new Set<string>([
    ...(localV.deletedCustomIds || []),
    ...(cloudV.deletedCustomIds || []),
  ]);

  // Map by ID, preferring whichever version has a newer updatedAt/createdAt timestamp
  const assetMap = new Map<string, DesignAsset>();
  for (const item of [...cloudV.customAssets, ...localV.customAssets]) {
    if (deletedSet.has(item.id)) continue;
    const existing = assetMap.get(item.id);
    if (!existing) {
      assetMap.set(item.id, item);
    } else {
      const tNew = Date.parse(item.updatedAt || item.createdAt || '0') || 0;
      const tOld = Date.parse(existing.updatedAt || existing.createdAt || '0') || 0;
      if (tNew >= tOld) {
        assetMap.set(item.id, item);
      }
    }
  }

  // Sort custom assets newest first
  const mergedAssets = Array.from(assetMap.values()).sort((a, b) => {
    const ta = Date.parse(a.createdAt || '0') || 0;
    const tb = Date.parse(b.createdAt || '0') || 0;
    return tb - ta;
  });

  const seenCats = new Set<string>();
  const mergedCats: CategoryItem[] = [];
  for (const cat of [...localV.customCategories, ...cloudV.customCategories]) {
    if (!seenCats.has(cat.id)) {
      seenCats.add(cat.id);
      mergedCats.push(cat);
    }
  }

  return {
    customAssets: mergedAssets,
    customCategories: mergedCats,
    favorites: Array.from(new Set([...localV.favorites, ...cloudV.favorites])),
    hiddenPresetIds: Array.from(new Set([...localV.hiddenPresetIds, ...cloudV.hiddenPresetIds])),
    deletedCustomIds: Array.from(deletedSet),
  };
}

export function getSyncStatus(): StorageSyncStatus {
  const cfg = loadCloudConfig();
  if (hasCloudWriteConfig(cfg)) return 'cloud-rw';
  if (hasCloudReadConfig(cfg)) return 'cloud-ro';
  return 'local';
}

export async function loadLocalOnlyVault(): Promise<PersistedVault> {
  const idbRaw = await readIdb();
  const idbVault = idbRaw ? normalizeVault(idbRaw) : null;

  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    try {
      const res = await fetch('/api/vault');
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const diskVault = normalizeVault((await res.json()) as Partial<PersistedVault>);
          return idbVault ? mergeVaults(idbVault, diskVault) : diskVault;
        }
      }
    } catch {
      // ignore
    }
  }

  if (idbVault) return idbVault;

  try {
    const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
    if (raw) return normalizeVault(JSON.parse(raw));
  } catch {
    // ignore
  }

  return EMPTY_VAULT;
}

export async function loadVaultState(): Promise<{
  data: PersistedVault;
  syncStatus: StorageSyncStatus;
}> {
  const cfg = loadCloudConfig();
  const status = getSyncStatus();
  const localData = await loadLocalOnlyVault();

  // Load from Cloud and ALWAYS merge with local IndexedDB so local uploads NEVER disappear on refresh!
  const cloudRaw = await fetchVaultFromGithub(cfg);
  if (cloudRaw) {
    const cloudVault = normalizeVault(cloudRaw);
    const merged = mergeVaults(localData, cloudVault);

    await writeIdb(merged);

    // If write token IS configured and local had unpushed new items, auto-push them to cloud in background!
    if (hasCloudWriteConfig(cfg) && merged.customAssets.length > cloudVault.customAssets.length) {
      pushVaultToGithub(merged, cfg, 'sync: auto-push pending local uploads').catch(() => {});
    }

    return {
      data: merged,
      syncStatus: status === 'local' && cloudVault.customAssets.length > 0 ? 'cloud-ro' : status,
    };
  }

  await writeIdb(localData);
  return { data: localData, syncStatus: status };
}

export async function saveVaultState(
  vault: PersistedVault
): Promise<{ ok: boolean; syncedToCloud: boolean }> {
  await writeIdb(vault);
  try {
    localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(vault));
  } catch {
    // ignore localStorage 5MB limit
  }

  // Save to local Node server if running locally
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    fetch('/api/vault/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vault),
    }).catch(() => {});
  }

  // Sync directly to GitHub Cloud if Token is configured
  const cfg = loadCloudConfig();
  if (hasCloudWriteConfig(cfg)) {
    const cloudOk = await pushVaultToGithub(vault, cfg);
    return { ok: cloudOk, syncedToCloud: cloudOk };
  }

  return { ok: true, syncedToCloud: false };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(file, 'utf-8');
  });
}

export async function uploadMediaToDisk(file: File): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);

  const cfg = loadCloudConfig();
  if (hasCloudWriteConfig(cfg)) {
    const cloudUrl = await uploadMediaToGithub(file.name, dataUrl, cfg);
    if (cloudUrl) return cloudUrl;
  }

  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    try {
      const res = await fetch('/api/vault/upload-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      if (res.ok) {
        const json = (await res.json()) as { url?: string };
        if (json.url) return json.url;
      }
    } catch {
      // fallback to dataUrl
    }
  }
  return dataUrl;
}

export function exportVaultJson(vault: PersistedVault) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'MotionVault Personal Design Vault',
    version: 1,
    ...vault,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `motion-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
