# 宾果 / M&A

基于经典桌游 **Acquire** 规则的 Roguelike 商业大亨桌游。模块化源码构建单文件 HTML，支持三种游玩方式：

| 平台 | 入口 |
|---|---|
| 🌐 网页版 | GitHub Pages 直连（本仓库 Pages） |
| 🪟 Windows | `Releases` 页下载 exe 安装包 |
| 🤖 Android | `Releases` 页下载 apk |

[在线游玩](https://lightningmc418.github.io/bingo-ma/) · [下载安装包](https://github.com/lightningmc418/bingo-ma/releases/latest)

## v0.71.0 网页版

- 新手教程改为两轮实操，练习创立公司、购股、并购和年度结算。
- 肉鸽入门、稳健开局、负债开局、地狱开局的年度目标增速分别为 17%、20.5%、22%、28.5%。后期监管的单次分红上限随财年提高。
- 本次仅更新网页版和源码，Windows 和 Android 安装包仍为 v0.70.0。
- 用 Node.js 运行 `node simulate.js index.html 1002 results.jsonl 67542191` 可复测四档难度，每档 1,002 局。模拟胜率仅代表脚本策略。

## v0.70.0 资本博弈

- 肉鸽模式开局三选一天赋，连续八个财年达标或同年淘汰全部 AI 即获胜。八年通关后可继续无尽挑战。
- 第 3、6、8 年进入监管挑战。市场新闻会提前预告，点击行情栏可查看持续效果。
- 连击与并购分红倍率、60 件遗物、年度路线选择。点击对手头像查看详情。
- 肉鸽只保存本局最新进度，失败结束本局。经典模式保留手动存档。新版本使用独立存档。

## 本地多人（最多 8 座位）

- 主页「多人游戏」：预设 1–4 人，或**自定义座位**——每个位置独立设为真人 / AI / 空位，真人与 AI 可任意穿插
- 每个人的现金、手牌、持股独立；遗物与债务为桌面共担，由 1 号位采购结算
- 同屏轮流：每个人物各自打满 12 回合 / 财年，共享 DP 目标线竞速

## 创意工坊（Mod）

- 主页「创意工坊」：内置 4 个 Mod（豪赌之夜 / 极速财年 / 荒野绞杀 / 大都会）
- **两种导入方式**：
  1. 把 Mod JSON 放进游戏目录的 [`mods/`](mods/) 文件夹（网页 / 桌面版自动扫描加载，类似 Minecraft 的 mods 文件夹）
  2. 游戏内「导入 Mod」粘贴 JSON 或选文件（存本地）
- Mod 规则补丁可改：起始现金、初始债务、财年回合、DP 目标、AI 现金与强度、棋盘尺寸、单链股数、购股上限等
- **全自由开局**：点开始直接按 Mod 规则开打，不选难度；人数最多 8，与本地多人完全兼容

Mod JSON 格式示例（完整字段见 [mods/mod-vegas.json](mods/mod-vegas.json)）：

```json
{
  "id": "my-mod", "name": "我的模组", "author": "作者", "version": "1.0",
  "desc": "一句话说明", "players": 4,
  "rules": { "cashMul": 2, "turnsPerYear": 8, "board": [14, 10] }
}
```

## 开发和测试

使用 Python 3 与 Node.js 24。在仓库根目录运行以下命令。

```bash
python tools/build_game.py
npm install --no-save --no-package-lock jsdom@31.2.0
node _smoke.js
node _preview_test.js
node _season_test.js
node _mod_test.js
node _tut_test.js
```

编辑 src 目录下的模块。发布前将构建生成的 acquire-rogue.html 同步到 index.html 和 app/src/index.html。

## 双端打包（Tauri 2）

```bash
cd app
npm install
npx tauri build          # Windows exe (NSIS)
npx tauri android init   # 首次初始化安卓工程
npx tauri android build --apk
```

## 自动化

- 推送到 `main` 且 `index.html` 变更 → 自动部署 Pages
- 打 `v*` 标签（或手动 workflow_dispatch）→ CI 自动构建 exe + apk 并发布到 Releases

## APK 发版签名（重要）

CI 出的 apk 是**未签名**的（无法直接安装）。发版流程：

```bash
# 1. 打 tag 触发 CI → Releases 出现 app-universal-release-unsigned.apk
# 2. 用正式密钥签名（keystore 在本地，不入库）
python tools/sign_release.py --latest     # 自动下载最新未签名包并签名
# 或指定文件
python tools/sign_release.py <apk路径>
```

- `keystore/bingo-ma-release.keystore` + `keystore/credentials.txt` 是发布密钥，**务必本地备份**
- 所有版本更新必须用同一把密钥签名，否则老用户无法覆盖安装
- 密钥**绝不**提交到仓库或发给任何人

## 许可

代码以 [MIT](LICENSE) 协议开源。规则原型来自 Acquire Standard © 其权利人，本作仅作学习与娱乐用途。

规则原型来自 Acquire Standard © 其权利人；本作仅作学习与娱乐用途。
