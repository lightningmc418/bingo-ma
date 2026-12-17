# 宾果 / M&A

基于经典桌游 **Acquire** 规则的 Roguelike 商业大亨桌游。模块化源码构建单文件 HTML，支持三种游玩方式：

| 平台 | 入口 |
|---|---|
| 🌐 网页版 | GitHub Pages 直连（本仓库 Pages） |
| 🪟 Windows | `Releases` 页下载 exe 安装包 |
| 🤖 Android | `Releases` 页下载 apk |

> 当前版本 **v0.60**：本地多人 · 创意工坊 · 拟物棋盘 · 竖屏全面适配

## 玩法核心

- **10×8 中盘**（经典模式 12×9），落子建链、并购、控股分红
- 每通过一个财年的 **DP 目标线** 进入董事会采购遗物，构筑流派人各有志
- **主动技能**：敌意收购 / 断贷施压（一次性，招反垄断调查；竖屏在玩家卡内快捷施放）
- **银行系统**：信贷、理财、公司债，负债滚存与强制平仓；入口在行动区「结束出牌」旁
- **通关条件**：让所有对手在同一财年内全部破产；净资产达标另解锁「富可敌国」成就
- **24 个成就**：从「第一桶金」到「高朋满座」，全部有真实触发条件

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

## 界面

- **拟物风**：皮革桌面、木框棋盘、纸砖纹理；三级立体层次——空格是凹槽、落子是凸起砖、成链是更厚的楼群
- **横竖屏全自适应**：竖屏顶栏三行重排、连点购股不回顶、银行并排按钮、技能按钮进玩家卡
- **行列表刻字**、可落子格内壁金线呼吸提示

## 开发

```bash
# 源码在 src/（HTML/CSS 壳 + 24 个 JS 模块），acquire-rogue.html 是构建产物
python tools/build_game.py       # 拼接 src/ → acquire-rogue.html（含语法校验，自动嵌入 mods/）
python tools/publish.py          # 构建并更新网页版
python tools/publish.py v0.60    # 构建并更新网页版 + CI 出安装包
python tools/sign_release.py --latest   # CI 完成后签名 apk
```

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
