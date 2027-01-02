---
name: bifang-react-web-app
description: 在毕方 Harness 中创建或核对 React、Vite 与 Mantine Web 工程，按独立前端、现有服务或同 Workspace 的服务落地环境与运行入口。
---

# React Web 开发入口

复用 npm 库时，按[浏览器兼容性与按需加载](browser-library-loading.md)对比生产构建的静态依赖和实际请求。

定时器按绝对期限分段唤醒时，合并页面恢复和到期回调。涉及前后台刷新、自定义元素的首次事件、响应式或视觉回归时，按[浏览器生命周期与渲染检查](browser-lifecycle.md)接线。

组件、状态与验证遵循 [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react/blob/main/.agents/skills/bifang-react-foundation/SKILL.md)。

在 React Web 成员运行 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test` 和 `pnpm dev`。源码发布后，通过 Harness `build` 构建静态站点并获取最终交付目录。

通过成员的 `.env.dev`、`.env.test`、`.env.beta`、`.env.release` 管理公开配置。联机应用分别配置 beta 与正式服务。接入同 Workspace 后端时，用 `src/data/api/` 下的 HTTP 客户端发出相对 API 请求。开发服务器把同源 API 请求代理到 `.env.dev` 的 `VITE_API_BASE_URL`。页面与业务模块按后端实际接口合同解析响应。

Logo 和 favicon 从项目能力地图的 `ui.identity` 取得。核对 `public/logo.png`、`public/favicon.png` 及应用与 HTML 的引用。

项目启用列表能力时，从本地能力地图打开 `react-web.list-view`，使用成员内的 Mantine `DataGrid` 实施列表与表格。

项目启用身份认证接入时，从本地能力地图打开 `react-web.identity-session`，按已确认的认证接口实现登录和会话。

项目已有更新管理端时，按 [更新管理端](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/bifang-react-web-app/references/update-admin.md) 对接实际接口。
