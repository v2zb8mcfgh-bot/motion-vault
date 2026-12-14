import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Cloud,
  Check,
  RefreshCw,
  UploadCloud,
  Download,
  Upload,
  ExternalLink,
  KeyRound,
} from 'lucide-react';
import {
  fetchVaultFromGithub,
  loadCloudConfig,
  pushVaultToGithub,
  saveCloudConfig,
  verifyGithubConnection,
  type GithubCloudConfig,
} from '../utils/githubSync';
import {
  exportVaultJson,
  mergeVaults,
  normalizeVault,
  type PersistedVault,
  type StorageSyncStatus,
} from '../utils/storage';

interface CloudSyncModalProps {
  open: boolean;
  onClose: () => void;
  currentVault: PersistedVault;
  syncStatus: StorageSyncStatus;
  onVaultSynced: (nextVault: PersistedVault) => void;
  onImportBackup: (file: File) => void;
  onNotify: (msg: string) => void;
}

export function CloudSyncModal({
  open,
  onClose,
  currentVault,
  syncStatus,
  onVaultSynced,
  onImportBackup,
  onNotify,
}: CloudSyncModalProps) {
  const [owner, setOwner] = useState('');
  const [repo, setRepo] = useState('');
  const [branch, setBranch] = useState('main');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const cfg = loadCloudConfig();
    setOwner(cfg.owner);
    setRepo(cfg.repo);
    setBranch(cfg.branch || 'main');
    setToken(cfg.token);
    setStatusMsg(null);
  }, [open]);

  if (!open) return null;

  const getFormConfig = (): GithubCloudConfig => ({
    owner: owner.trim(),
    repo: repo.trim(),
    branch: branch.trim() || 'main',
    token: token.trim(),
  });

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    const cfg = getFormConfig();
    setBusy(true);
    setStatusMsg('正在验证 GitHub 仓库连接...');
    try {
      const check = await verifyGithubConnection(cfg);
      if (!check.ok) {
        setStatusMsg(`❌ ${check.message}`);
        setBusy(false);
        return;
      }

      saveCloudConfig(cfg);

      // Fetch cloud data and merge with local items so nothing is lost
      const cloudRaw = await fetchVaultFromGithub(cfg);
      const cloudVault = normalizeVault(cloudRaw);
      const merged = mergeVaults(currentVault, cloudVault);

      if (cfg.token) {
        setStatusMsg('正在将合并后的素材同步至云端仓库...');
        const pushed = await pushVaultToGithub(
          merged,
          cfg,
          'sync: merge & update design vault assets'
        );
        if (pushed) {
          onVaultSynced(merged);
          setStatusMsg(`✅ 云端同步成功！当前共 ${merged.customAssets.length} 项个人上传素材`);
          onNotify('云端自动同步已开启，换任何电脑均可实时访问');
        } else {
          setStatusMsg('⚠️ 连接成功，但写入失败，请确认 Token 勾选了 repo (Contents 读写) 权限');
        }
      } else {
        onVaultSynced(cloudVault.customAssets.length > 0 ? cloudVault : merged);
        setStatusMsg('✅ 已开启云端只读同步（如需跨设备上传修改请填写 Token）');
        onNotify('已连接云端仓库只读模式');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePullLatest = async () => {
    const cfg = getFormConfig();
    if (!cfg.owner || !cfg.repo) {
      setStatusMsg('请先填写 GitHub 用户名与仓库名');
      return;
    }
    setBusy(true);
    setStatusMsg('正在从云端拉取最新素材...');
    try {
      const cloudRaw = await fetchVaultFromGithub(cfg);
      if (cloudRaw) {
        const cloudVault = normalizeVault(cloudRaw);
        onVaultSynced(cloudVault);
        setStatusMsg(`✅ 已同步云端最新数据（${cloudVault.customAssets.length} 项自定义素材）`);
        onNotify('已拉取云端最新素材库');
      } else {
        setStatusMsg('云端暂无 vault.json 数据，可点击「保存并同步上云」初始化');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-[#303030] bg-[#161616] shadow-[0_30px_100px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#262626] bg-[#1a1a1a] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Cloud size={18} className="text-[#f5f5f5]" />
            <h2 className="text-base font-extrabold text-[#f5f5f5]">云端多端同步设置</h2>
          </div>
          <button
            onClick={onClose}
            className="ms-tactile-pill rounded-full p-2 text-[#aaa] hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSaveAndSync} className="space-y-4 p-6">
          {/* Current Status Banner */}
          <div className="flex items-center justify-between rounded-2xl border border-[#2a2a2a] bg-[#1d1d1d] px-4 py-3 text-xs">
            <span className="flex items-center gap-2 font-medium text-[#e5e5e5]">
              <span
                className={`h-2 w-2 rounded-full ${
                  syncStatus === 'cloud-rw'
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : syncStatus === 'cloud-ro'
                    ? 'bg-sky-400'
                    : 'bg-[#777]'
                }`}
              />
              <span>
                {syncStatus === 'cloud-rw'
                  ? '云端双向实时同步已开启'
                  : syncStatus === 'cloud-ro'
                  ? '云端只读已连接（输入 Token 解锁上传与编辑）'
                  : '当前为单机浏览器存储模式'}
              </span>
            </span>
            <span className="font-mono text-[11px] text-[#8e8e8e]">
              本地自定义: {currentVault.customAssets.length}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#d4d4d4]">GitHub 用户名</label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="如: your-name"
                className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#101010] px-3 py-2 text-xs text-white placeholder:text-[#555] focus:border-white/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#d4d4d4]">仓库名 (Repo)</label>
              <input
                type="text"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                placeholder="如: motion-vault"
                className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#101010] px-3 py-2 text-xs text-white placeholder:text-[#555] focus:border-white/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#d4d4d4]">分支</label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="mt-1 w-full rounded-xl border border-[#2f2f2f] bg-[#101010] px-3 py-2 text-xs text-white placeholder:text-[#555] focus:border-white/40 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#d4d4d4]">
                <KeyRound size={12} />
                <span>管理员同步密钥 (GitHub Token)</span>
              </label>
              <a
                href="https://github.com/settings/tokens/new?scopes=repo&description=MotionVault-Cloud-Sync"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-[#bdbdbd] underline hover:text-white"
              >
                <span>一键生成 Token</span>
                <ExternalLink size={11} />
              </a>
            </div>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx（仅保存在你当前浏览器本地）"
              className="mt-1.5 w-full rounded-xl border border-[#2f2f2f] bg-[#101010] px-3 py-2 font-mono text-xs text-white placeholder:text-[#555] focus:border-white/40 focus:outline-none"
            />
          </div>

          {statusMsg && (
            <div className="rounded-xl border border-[#2c2c2c] bg-[#111111] px-3.5 py-2.5 text-xs text-[#d4d4d4]">
              {statusMsg}
            </div>
          )}

          {/* Primary Sync Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="ms-chrome-cta flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold disabled:opacity-50"
            >
              {busy ? <RefreshCw size={14} className="animate-spin" /> : <UploadCloud size={14} />}
              <span>保存并把本地素材同步上云</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handlePullLatest}
              className="ms-tactile-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-[#d4d4d4] hover:text-white disabled:opacity-50"
            >
              <RefreshCw size={13} />
              <span>从云端拉取</span>
            </button>
          </div>

          {/* Local JSON Backup Fallback Section */}
          <div className="flex items-center justify-between border-t border-[#262626] pt-4 text-xs text-[#8e8e8e]">
            <span>离线备份导出 / 导入 (.json)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  exportVaultJson(currentVault);
                  onNotify('已导出 JSON 备份文件');
                }}
                className="ms-tactile-pill flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] text-[#d4d4d4] hover:text-white"
              >
                <Download size={12} />
                <span>导出</span>
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="ms-tactile-pill flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] text-[#d4d4d4] hover:text-white"
              >
                <Upload size={12} />
                <span>导入</span>
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportBackup(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="hidden"
            >
              <Check size={12} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
