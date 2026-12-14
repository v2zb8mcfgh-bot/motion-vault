import fs from 'node:fs';
import path from 'node:path';
import type { Plugin, ViteDevServer, PreviewServer } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

const STORAGE_DIR = path.resolve(process.cwd(), 'storage');
const UPLOADS_DIR = path.join(STORAGE_DIR, 'uploads');
const VAULT_FILE = path.join(STORAGE_DIR, 'vault.json');

interface VaultState {
  customAssets: unknown[];
  customCategories: unknown[];
  favorites: string[];
  hiddenPresetIds: string[];
}

const DEFAULT_VAULT: VaultState = {
  customAssets: [],
  customCategories: [],
  favorites: [],
  hiddenPresetIds: [],
};

function ensureStorage() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(VAULT_FILE)) {
    fs.writeFileSync(VAULT_FILE, JSON.stringify(DEFAULT_VAULT, null, 2), 'utf-8');
  }
}

function getMimeType(ext: string): string {
  const map: Record<string, string> = {
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.avif': 'image/avif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.json': 'application/json',
  };
  return map[ext.toLowerCase()] || 'application/octet-stream';
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const MAX_SIZE = 80 * 1024 * 1024; // 80MB max upload
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_SIZE) {
        reject(new Error('Payload too large (max 80MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf-8'));
    });
    req.on('error', reject);
  });
}

function attachVaultMiddleware(server: ViteDevServer | PreviewServer) {
  ensureStorage();

  server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url?.split('?')[0] || '';

    // Serve uploaded media files from disk
    if (url.startsWith('/uploads/') && req.method === 'GET') {
      const filename = decodeURIComponent(url.replace('/uploads/', ''));
      const safeName = path.basename(filename);
      const filePath = path.join(UPLOADS_DIR, safeName);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(safeName);
        res.setHeader('Content-Type', getMimeType(ext));
        res.setHeader('Cache-Control', 'public, max-age=31536000');
        fs.createReadStream(filePath).pipe(res);
        return;
      }
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    // GET /api/vault
    if (url === '/api/vault' && req.method === 'GET') {
      try {
        ensureStorage();
        const raw = fs.readFileSync(VAULT_FILE, 'utf-8');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(raw);
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: String(err) }));
      }
      return;
    }

    // POST /api/vault/save
    if (url === '/api/vault/save' && req.method === 'POST') {
      try {
        ensureStorage();
        const body = await readBody(req);
        const parsed = JSON.parse(body) as VaultState;
        const safeData: VaultState = {
          customAssets: Array.isArray(parsed.customAssets) ? parsed.customAssets : [],
          customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
          hiddenPresetIds: Array.isArray(parsed.hiddenPresetIds) ? parsed.hiddenPresetIds : [],
        };
        fs.writeFileSync(VAULT_FILE, JSON.stringify(safeData, null, 2), 'utf-8');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: true, savedAt: new Date().toISOString() }));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: String(err) }));
      }
      return;
    }

    // POST /api/vault/upload-media
    if (url === '/api/vault/upload-media' && req.method === 'POST') {
      try {
        ensureStorage();
        const body = await readBody(req);
        const { filename, dataUrl } = JSON.parse(body) as { filename: string; dataUrl: string };
        const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid dataUrl format' }));
          return;
        }
        const buffer = Buffer.from(match[2], 'base64');
        const ext = path.extname(filename) || '.bin';
        const base = path
          .basename(filename, ext)
          .replace(/[^a-zA-Z0-9_\u4e00-\u9fa5-]/g, '_')
          .slice(0, 48);
        const finalName = `${Date.now()}-${base || 'asset'}${ext}`;
        const destPath = path.join(UPLOADS_DIR, finalName);
        fs.writeFileSync(destPath, buffer);

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: true, url: `/uploads/${encodeURIComponent(finalName)}` }));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: String(err) }));
      }
      return;
    }

    next();
  });
}

export function designVaultStoragePlugin(): Plugin {
  return {
    name: 'design-vault-storage',
    configureServer(server) {
      attachVaultMiddleware(server);
    },
    configurePreviewServer(server) {
      attachVaultMiddleware(server);
    },
  };
}
