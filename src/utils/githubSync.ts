import type { PersistedVault } from './storage';

export interface GithubCloudConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

const CLOUD_CONFIG_KEY = 'motion_vault_gh_config_v1';
const VAULT_REPO_PATH = 'public/cloud-data/vault.json';

// Built-in defaults (auto-populated once repo is configured in .env.production or vite config)
const DEFAULT_OWNER = import.meta.env.VITE_GH_OWNER || '';
const DEFAULT_REPO = import.meta.env.VITE_GH_REPO || '';
const DEFAULT_BRANCH = import.meta.env.VITE_GH_BRANCH || 'main';

export function loadCloudConfig(): GithubCloudConfig {
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GithubCloudConfig>;
      return {
        owner: (parsed.owner ?? DEFAULT_OWNER).trim(),
        repo: (parsed.repo ?? DEFAULT_REPO).trim(),
        branch: (parsed.branch || DEFAULT_BRANCH).trim(),
        token: (parsed.token || '').trim(),
      };
    }
  } catch {
    // ignore
  }

  // Also try auto-detecting if hosted on *.github.io/<repo>
  let detectedOwner = DEFAULT_OWNER;
  let detectedRepo = DEFAULT_REPO;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) {
    detectedOwner = detectedOwner || window.location.hostname.replace('.github.io', '');
    const seg = window.location.pathname.split('/').filter(Boolean)[0];
    if (seg) detectedRepo = detectedRepo || seg;
  }

  return {
    owner: detectedOwner,
    repo: detectedRepo,
    branch: DEFAULT_BRANCH,
    token: '',
  };
}

export function saveCloudConfig(cfg: GithubCloudConfig): void {
  localStorage.setItem(
    CLOUD_CONFIG_KEY,
    JSON.stringify({
      owner: cfg.owner.trim(),
      repo: cfg.repo.trim(),
      branch: (cfg.branch || 'main').trim(),
      token: cfg.token.trim(),
    })
  );
}

export function hasCloudReadConfig(cfg: GithubCloudConfig = loadCloudConfig()): boolean {
  return Boolean(cfg.owner && cfg.repo);
}

export function hasCloudWriteConfig(cfg: GithubCloudConfig = loadCloudConfig()): boolean {
  return Boolean(cfg.owner && cfg.repo && cfg.token);
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function ghHeaders(token?: string, accept = 'application/vnd.github+json'): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function verifyGithubConnection(
  cfg: GithubCloudConfig
): Promise<{ ok: boolean; message: string; privateRepo?: boolean }> {
  if (!cfg.owner || !cfg.repo) {
    return { ok: false, message: '请填写 GitHub 用户名和仓库名' };
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}`, {
      headers: ghHeaders(cfg.token),
      cache: 'no-store',
    });
    if (!res.ok) {
      if (res.status === 401) return { ok: false, message: 'Token 无效或已过期 (401)' };
      if (res.status === 404)
        return { ok: false, message: '未找到该仓库，如果是私有仓库请检查 Token 是否有 repo 权限' };
      return { ok: false, message: `连接失败 (HTTP ${res.status})` };
    }
    const info = (await res.json()) as { private?: boolean; permissions?: { push?: boolean } };
    if (cfg.token && info.permissions && info.permissions.push === false) {
      return { ok: false, message: '当前 Token 没有该仓库的写入 (Contents Read & Write) 权限' };
    }
    return {
      ok: true,
      privateRepo: info.private,
      message: cfg.token
        ? `云端读写已就绪 (${cfg.owner}/${cfg.repo})`
        : `云端只读连接成功 (${cfg.owner}/${cfg.repo})`,
    };
  } catch (err) {
    return { ok: false, message: `网络请求异常：${String(err)}` };
  }
}

export async function fetchVaultFromGithub(
  cfg: GithubCloudConfig = loadCloudConfig()
): Promise<PersistedVault | null> {
  // 1. Primary Real-Time Read (0s cache, works up to 100MB via vnd.github.raw+json for both token & public!)
  if (cfg.owner && cfg.repo) {
    try {
      const apiUrl = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${VAULT_REPO_PATH}?ref=${encodeURIComponent(
        cfg.branch || 'main'
      )}&_t=${Date.now()}`;
      const res = await fetch(apiUrl, {
        headers: ghHeaders(cfg.token, 'application/vnd.github.raw+json'),
        cache: 'no-store',
      });
      if (res.ok) {
        const text = await res.text();
        return JSON.parse(text) as PersistedVault;
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Fallback: Deployed ./cloud-data/vault.json on GitHub Pages / Cloudflare Pages CDN
  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    try {
      const staticRes = await fetch(`./cloud-data/vault.json?_t=${Date.now()}`, { cache: 'no-store' });
      if (staticRes.ok) {
        const ct = staticRes.headers.get('content-type') || '';
        if (ct.includes('application/json') || ct.includes('text/plain')) {
          return (await staticRes.json()) as PersistedVault;
        }
      }
    } catch {
      // ignore
    }
  }

  // 3. Secondary Fallback: raw.githubusercontent.com
  if (cfg.owner && cfg.repo) {
    try {
      const rawUrl = `https://raw.githubusercontent.com/${cfg.owner}/${cfg.repo}/${encodeURIComponent(
        cfg.branch || 'main'
      )}/${VAULT_REPO_PATH}?_t=${Date.now()}`;
      const rawRes = await fetch(rawUrl, { cache: 'no-store' });
      if (rawRes.ok) {
        return (await rawRes.json()) as PersistedVault;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

// Serialized write queue so rapid favorite/upload clicks never hit SHA conflict (409)
let saveQueue: Promise<boolean> = Promise.resolve(true);

export function pushVaultToGithub(
  vault: PersistedVault,
  cfg: GithubCloudConfig = loadCloudConfig(),
  commitMsg = 'sync: update design vault assets'
): Promise<boolean> {
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    return Promise.resolve(false);
  }

  saveQueue = saveQueue
    .catch(() => false)
    .then(async () => {
      const apiUrl = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${VAULT_REPO_PATH}`;
      let existingSha: string | undefined;

      // Get latest SHA first
      const getRes = await fetch(
        `${apiUrl}?ref=${encodeURIComponent(cfg.branch || 'main')}&_t=${Date.now()}`,
        {
          headers: ghHeaders(cfg.token),
          cache: 'no-store',
        }
      );
      if (getRes.ok) {
        const meta = (await getRes.json()) as { sha?: string };
        existingSha = meta.sha;
      }

      const contentB64 = utf8ToBase64(JSON.stringify(vault, null, 2));
      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          ...ghHeaders(cfg.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: commitMsg,
          content: contentB64,
          branch: cfg.branch || 'main',
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      return putRes.ok;
    });

  return saveQueue;
}

export async function uploadMediaToGithub(
  filename: string,
  dataUrl: string,
  cfg: GithubCloudConfig = loadCloudConfig()
): Promise<string | null> {
  if (!cfg.owner || !cfg.repo || !cfg.token) return null;

  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const rawBase64 = match[2];

  const dotIdx = filename.lastIndexOf('.');
  const ext = dotIdx >= 0 ? filename.slice(dotIdx) : '.bin';
  const baseName = (dotIdx >= 0 ? filename.slice(0, dotIdx) : filename)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const finalName = `${Date.now()}-${baseName || 'media'}${ext}`;
  const repoPath = `public/cloud-data/uploads/${finalName}`;

  const apiUrl = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${repoPath}`;
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...ghHeaders(cfg.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `upload: add media ${finalName}`,
      content: rawBase64,
      branch: cfg.branch || 'main',
    }),
  });

  if (!putRes.ok) return null;

  const result = (await putRes.json()) as {
    content?: { download_url?: string };
  };

  // Return download_url if public/available immediately, or site-relative /cloud-data/uploads/...
  return result.content?.download_url || `/cloud-data/uploads/${finalName}`;
}
