# bifang-skills-for-react-web

提供 React 19、Vite、Mantine、TanStack Router/Query、类型化 HTTP、日志、主题、中文和英文语言资源。按需加载列表、会话、权限、写操作恢复和接口契约。通用前端 Skill 也可用于 Plasmo 工程。

- [能力登记](pack.json)
- [工程接线](.agents/skills/bifang-react-web-app/SKILL.md)
- [Mantine 列表与表格](.agents/skills/web-implement-list-view/SKILL.md)，按需选择 `react-web.list-view`。
- [构建与交付](.agents/skills/bifang-build-react-web/SKILL.md)

从同级 [bifang-harness](https://github.com/BFTools3666/bifang-harness) 执行 `node scripts/harness.mjs load --select react-web.adapter`。创建与后续工程管理走 Harness 生命周期。工作区之外可使用 `--packs-dir` 指向包含本项目的父目录。

本包源自 [Web / Extension Harness 模板](https://github.com/BFTools3666/bifang-web-extension-harness-template/tree/ba9f7d1be6b33c6f6b80e172f24cd6b3ae8114c1)。源码保留原有中英文许可。
