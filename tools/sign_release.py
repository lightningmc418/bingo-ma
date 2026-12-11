"""发版签名脚本：用正式 keystore 给未签名 APK 签名
用法：
  python tools/sign_release.py <未签名apk路径>          # 签名，输出到同目录
  python tools/sign_release.py --latest                 # 自动下载 Release 最新 unsigned apk 并签名
密钥与密码存放在 keystore/ 目录（勿提交、勿外传；丢失将无法给老用户更新）
"""
import subprocess, sys, os, urllib.request, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KS = os.path.join(ROOT, 'keystore', 'bingo-ma-release.keystore')
CRED = os.path.join(ROOT, 'keystore', 'credentials.txt')
UBER = os.path.join(ROOT, 'uber-apk-signer.jar')

def load_pass():
    for line in open(CRED, encoding='utf-8'):
        if line.startswith('storepass:'):
            return line.strip().split(' ', 1)[1]
    raise SystemExit('credentials.txt 缺少 storepass')

def sign(apk):
    pw = load_pass()
    r = subprocess.run(['java', '-jar', UBER, '--apks', apk,
                        '--ks', KS, '--ksAlias', 'bingo-ma',
                        '--ksPass', pw, '--ksKeyPass', pw,
                        '--out', os.path.dirname(os.path.abspath(apk))],
                       capture_output=True, text=True)
    tail = [l for l in (r.stdout + r.stderr).splitlines() if 'file:' in l or 'verified' in l or 'error' in l.lower()]
    print('\n'.join(tail[-6:]))
    for l in (r.stdout + r.stderr).splitlines():
        if 'aligned-signed' in l and '.apk' in l:
            import re
            m = re.search(r'([A-Za-z]:\\[^\s"]+\.apk|/[^\s"]+\.apk)', l)
            if m:
                print('\n可分发 APK：', m.group(1))
                return

def latest_unsigned():
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({'https': proxy} if proxy else {}))
    rel = json.load(opener.open('https://api.github.com/repos/lightningmc418/bingo-ma/releases/latest', timeout=30))
    for a in rel['assets']:
        if a['name'].endswith('unsigned.apk'):
            dst = os.path.join(ROOT, 'preview', a['name'])
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            print('下载', a['name'], '...')
            open(dst, 'wb').write(opener.open(a['browser_download_url'], timeout=300).read())
            return dst
    raise SystemExit('最新 Release 没有未签名 APK')

if __name__ == '__main__':
    arg = sys.argv[1] if len(sys.argv) > 1 else '--latest'
    if arg == '--latest':
        arg = latest_unsigned()
    if not os.path.exists(KS):
        raise SystemExit('找不到 keystore：' + KS)
    sign(arg)
