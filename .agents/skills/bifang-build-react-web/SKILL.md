---
name: bifang-build-react-web
description: 在实际 React Web 成员通过 Vite 生产构建生成静态 dist，核对源版本、公开配置、构建时间版本与部署路径。
---

# 构建 React Web 静态制品

1. 用 [打包指引表单](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/bifang-build-react-web/references/package-form.json) 核对生产站点设置。发布能力为 `react-web.build`，目标为 `web`。源码版本来自成员 `package.json.version`，页面构建版本来自上海时区时间戳。
2. 核对 `BIFANG_STAGE` 所选阶段的 `.env.test`、`.env.beta` 或 `.env.release`。联机模式沿用 Workspace 的服务地址。[Workspace 服务地址规则](https://github.com/BFTools3666/bifang-harness/blob/main/.agents/skills/bifang-workflow-forms/SKILL.md)
3. 用户要求打包时，检出已发布标签，用 `build --root <Workspace> --project <ID> --tag <标签> --stage <阶段> --capability react-web.build --target web` 预览，再用 `--apply <摘要>` 执行。Harness 在 Web 成员运行 `pnpm run build` 并收集整棵静态目录。test 的源目录为 `dist-test/`，beta 的源目录为 `dist-beta/`，release 为 `dist/`。旧工程缺少 `.env.beta` 时使用 `dist/`。
4. 旧工程或自定义脚本复用固定的 `dist/` 时，构建应完整刷新该目录并移除上一版已废弃的资源。Harness 会收集目录中的全部内容。适配器核对源目录中的 `index.html`，从最终目录核对 HTML 引用的静态资源，并按本次门禁检查部署基址、SPA 直达路由与受影响的 API。
