---
name: bifang-build-react-web
description: 在实际 React Web 成员通过 Vite 生产构建生成静态 dist，核对源版本、公开配置、构建时间版本与部署路径。
---

# 构建 React Web 静态制品

1. 用 [打包指引表单](https://github.com/BFTools3666/bifang-skills-for-react-web/blob/main/.agents/skills/bifang-build-react-web/references/package-form.json) 核对生产站点设置。发布能力为 `react-web.build`，目标为 `web`。源码版本来自成员 `package.json.version`，页面构建版本来自上海时区时间戳。
2. 核对 `BIFANG_STAGE` 所选阶段的 `.env.test`、`.env.beta` 或 `.env.release`。联机模式沿用 Workspace 的服务地址。[Workspace 服务地址规则](https://github.com/BFTools3666/bifang-harness/blob/main/.agents/skills/bifang-workflow-forms/SKILL.md)
3. 用 `build --root <Workspace> --project <ID> --tag <标签> --stage <阶段> --capability react-web.build --target web` 预览标签打包。指定正式构建的本地提交时，使用 `build --root <Workspace> --project <ID> --local react-web.build --commit <SHA> --stage release --target web`。通过 `--apply <摘要>` 应用预览。提交打包按成员锁文件准备依赖，随后在成员运行 `pnpm run build`。新版模板直接写入本次专用的空输出目录，其他构建沿用成员的输出目录，通常是 test 的 `dist-test/`、beta 的 `dist-beta/` 或 release 的 `dist/`。旧工程缺少 `.env.beta` 时使用 `dist/`。
4. 适配器从归档副本核对 `index.html`、其入口脚本和阶段配置。新版模板的浏览器运行时从入口中的配置读取实际 API 地址。旧 Vite 工程可通过入口脚本可达的 `apiBaseUrl` 或 `VITE_API_BASE_URL` 字符串字段提供证据。旧构建复用固定输出目录时应完整刷新目录。使用自定义配置入口且现有制品缺少可核验字段时，同步模板的运行时配置接线或使该入口输出可验证的字段。另按本次所选门禁检查部署基址、SPA 直达路由和受影响的 API。
