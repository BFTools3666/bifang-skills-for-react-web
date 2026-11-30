---
name: bifang-build-react-web
description: 在实际 React Web 成员通过 Vite 生产构建生成静态 dist，核对源版本、公开配置、构建时间版本与部署路径。
---

# 构建 React Web 静态制品

1. 用 [打包指引表单](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/bifang-build-react-web/references/package-form.json) 核对生产站点设置。发布能力为 `react-web.build`，目标为 `web`。源码版本来自成员 `package.json.version`，页面构建版本来自上海时区时间戳。
2. 在 Web 成员按 `BIFANG_STAGE` 使用 `.env.beta` 或 `.env.release`。联机模式核对该阶段的 BaseURL，地址按 [表单 Skill](https://github.com/BFTools3666/bifang-harness/blob/main/.agents/skills/bifang-workflow-forms/SKILL.md) 的 Workspace 共用规则确定。复用 Harness 的单元测试门禁和本次已选检查，再按发布流程运行 `pnpm run build`。beta 输出到 `dist-beta/`，release 输出到 `dist/`。
3. 从本轮 Web 成员收集对应阶段的完整静态制品目录（`beta` 为 `dist-beta/`，`release` 为 `dist/`），核对 `index.html` 及其引用的静态资源。在可用的目标环境或等效预览中检查部署基址、SPA 直达路由与受影响的 API。
