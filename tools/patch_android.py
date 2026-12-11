"""安卓沉浸式补丁：tauri android init 之后运行
- 重写 MainActivity.kt：状态栏/导航条透明，WebView 铺满全屏（暖纸浅底 → 系统图标用深色）
- 确保 androidx.core 依赖存在（WindowCompat / WindowInsetsControllerCompat）
幂等：重复运行结果一致。CI 在 init 后调用；本地构建前也应调用。
"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
gen = root / 'app' / 'src-tauri' / 'gen' / 'android'
if not gen.exists():
    print('gen/android 不存在（先 tauri android init）'); sys.exit(1)

# 1. MainActivity.kt —— 整文件重写，保留原 package 名
mk_list = list(gen.glob('app/src/main/java/**/MainActivity.kt'))
if not mk_list:
    print('找不到 MainActivity.kt'); sys.exit(1)
mk = mk_list[0]
pkg = re.search(r'package\s+([\w.]+)', mk.read_text(encoding='utf-8')).group(1)
mk.write_text(f'''package {pkg}

import android.os.Bundle
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : TauriActivity() {{
  override fun onCreate(savedInstanceState: Bundle?) {{
    super.onCreate(savedInstanceState)
    // 沉浸式：内容铺满全屏，状态栏与手势条透明，露出页面暖纸底
    WindowCompat.setDecorFitsSystemWindows(window, false)
    window.statusBarColor = android.graphics.Color.TRANSPARENT
    window.navigationBarColor = android.graphics.Color.TRANSPARENT
    val c = WindowInsetsControllerCompat(window, window.decorView)
    c.isAppearanceLightStatusBars = true        // 浅色底 → 深色状态栏图标
    c.isAppearanceLightNavigationBars = true    // 浅色底 → 深色导航条图标
  }}
}}
''', encoding='utf-8')
print('patched:', mk)

# 2. app/build.gradle.kts —— 确保 androidx.core 依赖
gradle = gen / 'app' / 'build.gradle.kts'
g = gradle.read_text(encoding='utf-8') if gradle.exists() else ''
if g and 'androidx.core:core' not in g:
    if re.search(r'dependencies\s*\{', g):
        g = re.sub(r'(dependencies\s*\{)', r'\1\n    implementation("androidx.core:core-ktx:1.13.1")', g, count=1)
        gradle.write_text(g, encoding='utf-8')
        print('gradle: 已注入 androidx.core 依赖')
    else:
        print('gradle: 未找到 dependencies 块（模板可能已含传递依赖，跳过）')
else:
    print('gradle: androidx.core 已存在或模板缺失，跳过')
