"""构建游戏：把 src/ 模块拼回单文件 acquire-rogue.html
用法：python tools/build_game.py
- 源文件：src/shell-head.html + src/js/*.js（按文件名顺序）+ src/shell-tail.html
- 自动做 JS 语法校验（node --check），失败不写出
日常改游戏：编辑 src/ 下文件 → 运行本脚本 → 本地试玩/发版
"""
import pathlib, subprocess, sys, tempfile, json

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
OUT = ROOT / 'acquire-rogue.html'
MODS = ROOT / 'mods'

head = (SRC / 'shell-head.html').read_text(encoding='utf-8')
tail = (SRC / 'shell-tail.html').read_text(encoding='utf-8')
js_files = sorted((SRC / 'js').glob('*.js'))
if not js_files:
    sys.exit('src/js 下没有模块文件')

js = '\n;\n'.join(f.read_text(encoding='utf-8') for f in js_files)

# 创意工坊：扫描 mods/ 文件夹，嵌入副本（单文件直开时的兜底数据源）
embedded = []
if MODS.is_dir():
    for mf in sorted(MODS.glob('*.json')):
        if mf.name == 'index.json':
            continue
        try:
            md = json.loads(mf.read_text(encoding='utf-8'))
            if md.get('id') and md.get('name'):
                md['_file'] = mf.name
                embedded.append(md)
        except Exception as e:
            print(f'⚠ mods/{mf.name} 解析失败，跳过: {e}')
js = js.replace('/*__EMBEDDED_MODS__*/[]', json.dumps(embedded, ensure_ascii=False))
print(f'内置 Mod：{len(embedded)} 个（mods/ 文件夹）')

# 语法校验
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
    f.write(js)
    tmp = f.name
r = subprocess.run(['node', '--check', tmp], capture_output=True, text=True)
pathlib.Path(tmp).unlink()
if r.returncode != 0:
    print('JS 语法校验失败：')
    print(r.stderr[:2000])
    sys.exit(1)

html = head + '<script>\n' + js + '</script>' + tail
OUT.write_text(html, encoding='utf-8')
total = sum(len(f.read_text(encoding='utf-8').splitlines()) for f in js_files)
print(f'✅ 构建成功：acquire-rogue.html（{OUT.stat().st_size // 1024} KB，JS {len(js_files)} 个模块 / {total} 行）')
