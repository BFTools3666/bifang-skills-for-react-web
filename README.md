# bifang-skills-for-react-web

提供 React、Vite、Mantine Web 工程、主题、语言资源和类型化 HTTP 接线。组件、状态与验证遵循 [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react)，按需从该包加载接口、会话、权限、存储与写操作恢复。

- [能力登记](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/pack.json)
- [工程接线](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/bifang-react-web-app/SKILL.md)
- [身份认证接入](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/react-web-identity-session/SKILL.md)，按需选择 `react-web.identity-session` 并按已确认的认证接口实施。
- [Mantine 列表与表格](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/web-implement-list-view/SKILL.md)，按需选择 `react-web.list-view`。
- [构建与交付](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/bifang-build-react-web/SKILL.md)

本包源自 [Web / Extension Harness 模板](https://github.com/BFTools3666/bifang-web-extension-harness-template/tree/ba9f7d1be6b33c6f6b80e172f24cd6b3ae8114c1)。

## 在 Harness 中使用

在 [bifang-harness](https://github.com/BFTools3666/bifang-harness) 检出目录执行。

```sh
node scripts/harness.mjs packs sync --pack react-web
# 使用返回的 cache 路径作为 --cache-dir（查看全量地图时运行 packs sync）
node scripts/harness.mjs discover --pack react-web --cache-dir "$pack_cache"
node scripts/harness.mjs load --select react-web.adapter --cache-dir "$pack_cache"
```
