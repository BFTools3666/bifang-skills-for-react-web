---
name: bifang-react-web-app
description: 创建或维护 React、Vite、Mantine Web 应用时使用。接入路由、主题、语言和类型化 HTTP，支持独立前端、现有 API 或同项目 Go 服务。
---

# React Web 工程接线

- [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react/blob/main/.agents/skills/bifang-react-foundation/SKILL.md) 定义组件、状态与验证。Vite 工程使用下列接线。
- 创建选择 `react-web.adapter`。下游 Web 成员为 `<projectId>_web`，前端依赖在此目录安装。
- Logo 和 favicon 由 Harness `ui.identity` 提供，在成员的 `public/logo.png` 与 `public/favicon.png` 接线。
- 需要列表、数据表格或搜索结果页时，选择 [`react-web.list-view`](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/web-implement-list-view/SKILL.md)，复用成员内的 Mantine `DataGrid`。
- `serverMode` 支持 `none`、`existing`、`create`。选了 `go-server.adapter` 时默认使用 `create`，允许显式选其他模式。纯本地环境的服务地址留空。
- 在成员目录使用 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm dev`。创建保留空的产品路由、主题和语言骨架，可在此基础上接入需求。
- `pnpm build` 输出静态 `dist/`，显示的构建时刻为上海时区 `YYMMDDHHMMSS`。Git 发布版本取该成员 `package.json.version`。

在 `adapterOptions.react-web` 提供 `description`、`descriptionZh`、`primaryColor`、`serverMode` 及适用阶段的 `devBaseUrl`、`testBaseUrl`、`betaBaseUrl`、`releaseBaseUrl`。沿用旧创建请求时可读取 `developmentBaseUrl`。
