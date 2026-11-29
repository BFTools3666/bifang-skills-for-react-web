---
name: bifang-build-react-web
description: 在实际 React Web 成员通过 Vite 生产构建生成静态 dist，核对源版本、公开配置、构建时间版本与部署路径。
---

# 构建 React Web 静态制品

1. 用 [打包指引表单](references/package-form.json) 核对生产站点设置。发布能力为 `react-web.build`，目标为 `web`。源码版本来自成员 `package.json.version`，页面构建版本来自上海时区时间戳。
2. 在 Web 成员使用项目正式的 `.env.production`。服务模式从生产配置读取 BaseURL。运行成员 `pnpm typecheck` 和 `pnpm test`，按项目发布流程使用 `pnpm run build`。
3. 从本轮 Web 成员收集完整的 `dist/`，核对 `index.html` 及其引用的静态资源。在可用的目标环境或等效预览中检查部署基址、SPA 直达路由与受影响的 API。
