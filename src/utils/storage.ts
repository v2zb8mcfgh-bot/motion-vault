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
  };
}

export function mergeVaults(primary: PersistedVault, secondary: PersistedVault): PersistedVault {
  const seenAssets = new Set<string>();
  const mergedAssets: DesignAsset[] = [];
  for (const item of [...primary.customAssets, ...secondary.customAssets]) {
    if (!seenAssets.has(item.id)) {
      seenAssets.add(item.id);
      mergedAssets.push(item);
    }
  }

  const seenCats = new Set<string>();
  const mergedCats: CategoryItem[] = [];
  for (const cat of [...primary.customCategories, ...secondary.customCategories]) {
    if (!seenCats.has(cat.id)) {
      seenCats.add(cat.id);
      mergedCats.push(cat);
    }
  }

  return {
    customAssets: mergedAssets,
    customCategories: mergedCats,
    favorites: Array.from(new Set([...primary.favorites, ...secondary.favorites])),
    hiddenPresetIds: Array.from(new Set([...primary.hiddenPresetIds, ...secondary.hiddenPresetIds])),
  };
}

export function getSyncStatus(): StorageSyncStatus {
  const cfg = loadCloudConfig();
  if (hasCloudWriteConfig(cfg)) return 'cloud-rw';
  if (hasCloudReadConfig(cfg)) return 'cloud-ro';
  return 'local';
}

export async function loadLocalOnlyVault(): Promise<PersistedVault> {
  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    try {
      const res = await fetch('/api/vault');
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const diskVault = normalizeVault((await res.json()) as Partial<PersistedVault>);
          const idbRaw = await readIdb();
          return idbRaw ? mergeVaults(diskVault, normalizeVault(idbRaw)) : diskVault;
        }
      }
    } catch {
      // ignore
    }
  }

  const idbData = await readIdb();
  if (idbData) return normalizeVault(idbData);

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

  // Try loading from Cloud (GitHub API or deployed ./cloud-data/vault.json)
  const cloudRaw = await fetchVaultFromGithub(cfg);
  if (cloudRaw) {
    const cloudVault = normalizeVault(cloudRaw);
    // If cloud is populated, cloud is source of truth; if cloud is brand-new empty while local has items, preserve local items!
    const finalVault =
      cloudVault.customAssets.length === 0 && localData.customAssets.length > 0
        ? mergeVaults(localData, cloudVault)
        : cloudVault;

    await writeIdb(finalVault);
    return {
      data: finalVault,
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

  // Sync directly to GitHub Cloud if configured!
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

  // 1. Upload directly to GitHub Cloud repo if connected
  const cfg = loadCloudConfig();
  if (hasCloudWriteConfig(cfg)) {
    const cloudUrl = await uploadMediaToGithub(file.name, dataUrl, cfg);
    if (cloudUrl) return cloudUrl;
  }

  // 2. Upload to local Node disk server if running locally
  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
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
