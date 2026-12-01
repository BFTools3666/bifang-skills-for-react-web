---
name: bifang-react-web-app
description: 在毕方 Harness 中创建或核对 React、Vite 与 Mantine Web 工程，按独立前端、现有服务或同项目 Go 服务落地环境与运行入口。
---

# React Web 开发入口

组件、状态与验证遵循 [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react/blob/main/.agents/skills/bifang-react-foundation/SKILL.md)。

在 React Web 成员运行 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test` 和 `pnpm dev`。源码发布后，通过 Harness `build` 构建静态站点并获取最终交付目录。

通过成员的 `.env.dev`、`.env.test`、`.env.beta`、`.env.release` 管理公开配置。联机应用分别配置 beta 与正式服务。自建 Go 服务的传输适配与健康读取入口在 `src/data/api/`。前端服务使用可信接口契约和独立领域模块。

Logo 和 favicon 从项目能力地图的 `ui.identity` 取得。核对 `public/logo.png`、`public/favicon.png` 及应用与 HTML 的引用。

项目启用列表能力时，从本地能力地图打开 `react-web.list-view`，使用成员内的 Mantine `DataGrid` 实施列表与表格。

项目启用身份认证接入时，从本地能力地图打开 `react-web.identity-session`，按已确认的认证接口实现登录和会话。
