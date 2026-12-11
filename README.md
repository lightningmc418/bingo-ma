# 宾果 / M&A

基于经典桌游 **Acquire** 规则的 Roguelike 商业大亨桌游。单文件 HTML 实现，支持三种游玩方式：

| 平台 | 入口 |
|---|---|
| 🌐 网页版 | GitHub Pages 直连（本仓库 Pages） |
| 🪟 Windows | `Releases` 页下载 exe 安装包 |
| 🤖 Android | `Releases` 页下载 apk |

## 玩法核心

- **10×8 中盘**（经典模式 12×9），落子建链、并购、控股分红
- 每通过一个财年的 **DP 目标线** 进入董事会采购遗物，构筑流派人各有志
- **主动技能**：敌意收购 / 断贷施压（一次性，招反垄断调查）
- **银行系统**：信贷、理财、公司债，负债滚存与强制平仓
- **通关条件**：让所有对手在同一财年内全部破产；净资产达标另解锁「富可敌国」成就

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

## 快速发版

```bash
# 改 acquire-rogue.html 后：
python tools/publish.py              # 只更新网页版
python tools/publish.py v0.51        # 更新网页版 + CI 出安装包
python tools/sign_release.py --latest # CI 完成后签名 apk
```
