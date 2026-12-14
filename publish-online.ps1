[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

$env:PATH = "C:\Users\Administrator\AppData\Local\hermes\node;C:\Users\Administrator\AppData\Local\hermes\git\cmd;$env:PATH"
Set-Location -Path $PSScriptRoot

Write-Host ""
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "   MotionVault · 切换新 GitHub 账号并一键发布在线版" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "检测到本机曾缓存旧账号 (BoBo-123-eng)，本脚本将严格使用你的【新账号】独立配置并发布。" -ForegroundColor Yellow
Write-Host ""
Write-Host "如果你还没有生成新账号的 Token，请先在浏览器登录新 GitHub 账号并打开：" -ForegroundColor Gray
Write-Host "https://github.com/settings/tokens/new?scopes=repo,workflow&description=MotionVault" -ForegroundColor Green
Write-Host "滑到页面最底部点击绿色 [Generate token]，复制 ghp_ 开头的密钥。" -ForegroundColor Gray
Write-Host ""

$ghToken = (Read-Host "1. 请粘贴新账号的 GitHub Token (ghp_...)").Trim()
if (-not $ghToken) {
  Write-Host "未输入 Token，已退出。" -ForegroundColor Red
  Read-Host "按回车键关闭"
  exit 1
}

$headers = @{
  "Authorization"        = "Bearer $ghToken"
  "Accept"               = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent"           = "MotionVault-Deployer"
}

Write-Host "正在验证新 GitHub 账号身份..." -ForegroundColor Cyan
try {
  $userResp = Invoke-RestMethod -Uri "https://api.github.com/user" -Headers $headers -Method Get
} catch {
  Write-Host "Token 验证失败，请检查 Token 是否完整复制：$_" -ForegroundColor Red
  Read-Host "按回车键关闭"
  exit 1
}

$owner = $userResp.login
Write-Host "✓ 已成功识别新 GitHub 账号: $owner" -ForegroundColor Green

$repoInput = (Read-Host "2. 请输入要创建的仓库名 (直接按回车默认使用 motion-vault)").Trim()
$repo = if ($repoInput) { $repoInput } else { "motion-vault" }

$visInput = (Read-Host "3. 仓库类型：直接回车=公开仓库(自动免费开通 github.io 在线网址) / 输入 p=私有仓库(配合 Cloudflare Pages)").Trim().ToLower()
$isPrivate = ($visInput -eq "p")

# 1. Create repo if not exists
Write-Host ""
Write-Host "正在检查/创建仓库 $owner/$repo ..." -ForegroundColor Cyan
$repoExists = $false
try {
  $null = Invoke-RestMethod -Uri "https://api.github.com/repos/$owner/$repo" -Headers $headers -Method Get
  $repoExists = $true
  Write-Host "✓ 仓库 $owner/$repo 已存在，将直接同步更新。" -ForegroundColor Green
} catch {
  $repoExists = $false
}

if (-not $repoExists) {
  $createBody = @{
    name        = $repo
    description = "Personal Motion & UI Design Asset Vault for AI Coding"
    private     = $isPrivate
    auto_init   = $false
  } | ConvertTo-Json
  $null = Invoke-RestMethod -Uri "https://api.github.com/user/repos" -Headers $headers -Method Post -Body $createBody -ContentType "application/json"
  Write-Host "✓ 已在新账号下成功创建仓库: https://github.com/$owner/$repo" -ForegroundColor Green
}

# 2. Write .env.production so online site auto-binds to this cloud repo on every computer
$envContent = @"
VITE_GH_OWNER=$owner
VITE_GH_REPO=$repo
VITE_GH_BRANCH=main
"@
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot ".env.production"), $envContent, [System.Text.Encoding]::UTF8)

Write-Host "正在编译绑定了云端仓库信息的生产包..." -ForegroundColor Cyan
& pnpm build
& node build-standalone.mjs

# 3. Initialize isolated local Git repo under new account
if (-not (Test-Path (Join-Path $PSScriptRoot ".git"))) {
  & git init -b main
} else {
  & git branch -M main
}

& git config --local user.name $owner
& git config --local user.email "$owner@users.noreply.github.com"

$remoteUrl = "https://github.com/$owner/$repo.git"
$remotes = (& git remote)
if ($remotes -contains "origin") {
  & git remote set-url origin $remoteUrl
} else {
  & git remote add origin $remoteUrl
}

& git add -A
$status = (& git status --porcelain)
if ($status) {
  & git commit -m "feat: deploy MotionVault online with GitHub cloud sync"
}

Write-Host "正在使用新账号推送代码至 GitHub..." -ForegroundColor Cyan
$pair = "${owner}:${ghToken}"
$basicB64 = [Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes($pair))
& git -c credential.helper= -c "http.extraHeader=Authorization: Basic $basicB64" push -u origin main --force

if ($LASTEXITCODE -ne 0) {
  Write-Host "推送失败，请确保 Token 勾选了 repo 和 workflow 权限！" -ForegroundColor Red
  Read-Host "按回车键关闭"
  exit 1
}

Write-Host "✓ 代码已成功推送至新账号仓库: https://github.com/$owner/$repo" -ForegroundColor Green

# 4. Auto-enable GitHub Pages (Workflow mode) if public
if (-not $isPrivate) {
  try {
    $pagesBody = @{ build_type = "workflow" } | ConvertTo-Json
    $null = Invoke-RestMethod -Uri "https://api.github.com/repos/$owner/$repo/pages" -Headers $headers -Method Post -Body $pagesBody -ContentType "application/json"
    Write-Host "✓ 已自动开启 GitHub Pages 在线构建！" -ForegroundColor Green
  } catch {
    # May already be enabled
    try {
      $pagesBody = @{ build_type = "workflow" } | ConvertTo-Json
      $null = Invoke-RestMethod -Uri "https://api.github.com/repos/$owner/$repo/pages" -Headers $headers -Method Put -Body $pagesBody -ContentType "application/json"
    } catch {}
  }
}

Write-Host ""
Write-Host "=========================================================" -ForegroundColor Green
Write-Host " 🎉 发布成功！你的专属在线设计素材库已上线：" -ForegroundColor Green
if (-not $isPrivate) {
  Write-Host " 🌐 GitHub Pages 网址 (约1分钟构建完即可打开):" -ForegroundColor Cyan
  Write-Host "    https://$owner.github.io/$repo/" -ForegroundColor White
}
Write-Host ""
Write-Host " ⚡ 如需绑定国内访问更快的 Cloudflare Pages (免费):" -ForegroundColor Cyan
Write-Host "    打开 https://dash.cloudflare.com -> Workers & Pages -> Create -> Pages -> Connect to Git" -ForegroundColor Gray
Write-Host "    选择 $owner/$repo ，Build command 填: pnpm build ，Build output 填: dist" -ForegroundColor Gray
Write-Host ""
Write-Host " 💡 跨电脑同步使用方法：" -ForegroundColor Yellow
Write-Host "    打开在线网址 -> 点右上角 [☁️ 云朵图标] -> 粘贴一次你的 Token -> 点 [保存并把本地素材同步上云] 即可！" -ForegroundColor White
Write-Host "=========================================================" -ForegroundColor Green
Write-Host ""
Read-Host "按回车键完成退出"
