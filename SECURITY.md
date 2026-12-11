# 安全政策

## 报告漏洞

如发现安全漏洞，请**不要**在公开 Issue 中披露。使用 GitHub 的「Private vulnerability reporting」（仓库 Security 页 → Report a vulnerability）私下报告，会在 7 天内响应。

## 密钥管理

- APK 签名密钥（`keystore/`）**永不入库**，仅保存在维护者本地
- CI 使用 GitHub Actions 内置 `GITHUB_TOKEN`，权限遵循最小化原则
- 仓库已启用 Secret Scanning + Push Protection，密钥误提交会被拦截

## 依赖安全

- Dependabot 安全警报与自动安全更新已启用
- 依赖版本更新由 Dependabot 每月自动提案（Actions + npm）
