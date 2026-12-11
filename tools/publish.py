"""一条命令发版：同步游戏文件 → 提交 → 推送 GitHub（网页版自动更新）
用法：
  python tools/publish.py                # 只推 main（网页版 1 分钟内自动更新）
  python tools/publish.py v0.51          # 同时打 tag → CI 自动出 exe + 未签名 apk
改游戏只改 D:/WorkBuddy/2026-12-11-02-33-58/acquire-rogue.html 这一份，其余自动同步。
"""
import subprocess, sys, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.join(ROOT, 'bingo-ma-repo')
SRC = os.path.join(ROOT, 'acquire-rogue.html')
G = 'C:/Program Files/Git/cmd/git.exe'
TLS = ['-c', 'http.sslBackend=schannel', '-c', 'http.schannelCheckRevoke=false', '-c', 'credential.helper=manager']

def git(*args, cwd=REPO):
    r = subprocess.run([G] + TLS + list(args), cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit('git 失败: ' + (r.stderr or r.stdout)[-500:])
    return r.stdout.strip()

# 1. 同步游戏文件到仓库的两个位置（网页版 + Tauri 打包源）
shutil.copy(SRC, os.path.join(REPO, 'index.html'))
shutil.copy(SRC, os.path.join(REPO, 'app', 'src', 'index.html'))

# 2. 提交 + 推送
git('add', '-A')
msg = sys.argv[2] if len(sys.argv) > 2 else 'update: 游戏更新'
git('-c', 'user.name=lightningmc418', '-c', 'user.email=lightningmc418@users.noreply.github.com',
    'commit', '-m', msg)
print(git('push', 'origin', 'main'))

# 3. 可选 tag（触发 CI 出安装包）
if len(sys.argv) > 1 and sys.argv[1].startswith('v'):
    tag = sys.argv[1]
    git('tag', tag, '-f')
    print(git('push', 'origin', tag))
    print(f'\n✅ {tag} 已推送 → CI 构建中（约 10-20 分钟）')
    print('   构建完成后：Releases 页出 exe；apk 再执行 python tools/sign_release.py --latest')

print('\n✅ 已发布，网页版 1 分钟内自动更新：https://lightningmc418.github.io/bingo-ma/')
