# bifang-skills-for-react-web

提供 React、Vite、Mantine Web 工程、主题、语言资源和类型化 HTTP 接线。组件、状态与验证遵循 [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react)，按需从该包加载接口、会话、权限、存储与写操作恢复。

- [能力登记](pack.json)
- [工程接线](.agents/skills/bifang-react-web-app/SKILL.md)
- [Mantine 列表与表格](.agents/skills/web-implement-list-view/SKILL.md)，按需选择 `react-web.list-view`。
- [构建与交付](.agents/skills/bifang-build-react-web/SKILL.md)

把 Web 与 React 共用包放在同一父目录。从 [bifang-harness](https://github.com/BFTools3666/bifang-harness) 执行 `node scripts/harness.mjs load --select react-web.adapter`。创建和后续工程管理走 Harness 生命周期，可用 `--packs-dir` 指向包所在父目录。

本包源自 [Web / Extension Harness 模板](https://github.com/BFTools3666/bifang-web-extension-harness-template/tree/ba9f7d1be6b33c6f6b80e172f24cd6b3ae8114c1)。源码保留原有中英文许可。
