---
name: bifang-react-web-app
description: 创建或维护 React、Vite、Mantine Web 应用时使用。接入路由、主题、语言和类型化 HTTP，支持独立前端、现有 API 和同 Workspace 的服务。
---

# React Web 工程接线

复用 npm 库时，按[浏览器兼容性与按需加载](references/browser-library-loading.md)对比生产构建的静态依赖和实际请求。

定时器按绝对期限分段唤醒时，合并页面恢复和到期回调。涉及前后台刷新、自定义元素的首次事件、响应式或视觉回归时，按[浏览器生命周期与渲染检查](references/browser-lifecycle.md)接线。

- [共用 React 标准](https://github.com/BFTools3666/bifang-skills-for-react/blob/main/.agents/skills/bifang-react-foundation/SKILL.md) 定义组件、状态与验证。Vite 工程使用下列接线。
- 创建选择 `react-web.adapter`。下游 Web 成员为 `<projectId>_web`，前端依赖在此目录安装。
- Logo 和 favicon 由 Harness `ui.identity` 提供，在成员的 `public/logo.png` 与 `public/favicon.png` 接线。
- 创建表单的 `webFeatures` 默认空白页面。选了身份认证接入时加上 `--select react-web.identity-session`，按已确认的认证接口在 Web 成员中实现登录和会话。
- 需要列表、数据表格或搜索结果页时，选择 [`react-web.list-view`](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/web-implement-list-view/SKILL.md)，复用成员内的 Mantine `DataGrid`。
- 维护已有更新后台时，按 [更新管理端](references/update-admin.md) 对接项目的上传、发布与撤回入口。
- Web 按成员的 `.env.dev`、`.env.test`、`.env.beta` 和 `.env.release` 读取 `VITE_API_BASE_URL`，本地离线模式留空。接入同 Workspace 后端时，通过通用 HTTP 客户端对接已选服务。开发时经 Vite 同源代理访问 `.env.dev` 中的后端。使用阶段配置中的 API 地址部署测试、预发布和生产站点。
- 数据库由后端成员选择。Web 保留空白的产品路由、主题和语言骨架，按下游项目已确认的接口合同实现业务页面。
- 在成员目录使用 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm dev`。
- 发布后由 Harness `build` 调用成员构建脚本并收集静态站点。页面显示的构建时刻为上海时区 `YYMMDDHHMMSS`。Git 发布版本取该成员 `package.json.version`。

在 [Harness 创建表单](https://github.com/BFTools3666/bifang-harness/blob/main/.agents/skills/bifang-workflow-forms/SKILL.md) 中读取浏览器平台和起步能力，并分别填写 Web 的后端与界面主色。端侧参数读取 `adapterOptions.react-web`，后端接入方式与地址由 Harness 统一校验后传入。
