---
name: bifang-react-web-app
description: 创建或维护 React、Vite、Mantine Web 应用时使用。接入路由、主题、语言和类型化 HTTP，支持独立前端、现有 API 或同项目 Go 服务。
---

# React Web 工程接线

- [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react/blob/main/.agents/skills/bifang-react-foundation/SKILL.md) 定义组件、状态与验证。Vite 工程使用下列接线。
- 创建选择 `react-web.adapter`。下游 Web 成员为 `<projectId>_web`，前端依赖在此目录安装。
- Logo 和 favicon 由 Harness `ui.identity` 提供，在成员的 `public/logo.png` 与 `public/favicon.png` 接线。
- 创建表单的 `webFeatures` 默认空白页面。选了身份认证接入时加上 `--select react-web.identity-session`，按已确认的认证接口在 Web 成员中实现登录和会话。
- 需要列表、数据表格或搜索结果页时，选择 [`react-web.list-view`](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/web-implement-list-view/SKILL.md)，复用成员内的 Mantine `DataGrid`。
- Web 按成员的 `.env.dev`、`.env.test`、`.env.beta` 和 `.env.release` 读取 `VITE_API_BASE_URL`。本地模式留空，连接同批创建的 Go 服务时启用 Go HTTP 响应适配。
- 在成员目录使用 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm dev`。创建保留空的产品路由、主题和语言骨架，可在此基础上接入需求。
- 发布后由 Harness `build` 调用成员构建脚本并收集静态站点。页面显示的构建时刻为上海时区 `YYMMDDHHMMSS`。Git 发布版本取该成员 `package.json.version`。

在 [Harness 创建表单](https://github.com/BFTools3666/bifang-harness/blob/main/.agents/skills/bifang-workflow-forms/SKILL.md) 中读取浏览器平台和起步能力，并分别填写 Web 的后端与界面主色。端侧参数读取 `adapterOptions.react-web`，后端接入方式与地址由 Harness 统一校验后传入。
