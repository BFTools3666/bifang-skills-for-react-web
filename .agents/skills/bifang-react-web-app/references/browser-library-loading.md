# 浏览器兼容性与按需加载

## 判断加载时机

1. 从实际入口追到库的公开导出，核对目标浏览器、模块格式、样式、字体、Worker 和全局副作用。检查生产构建能否解析浏览器入口，特别留意依赖 Node 内置模块或导入时就访问 DOM 的代码。存在预渲染或 Worker 时分别验证对应环境。
2. 首屏必用的小功能可直接静态导入。低频且成本高的组件沿用路由拆分，或在模块顶层声明 `const Preview = lazy(() => import('./Preview'))`，在需要时才渲染。让默认导出该组件的模块导入重依赖。普通工具可在使用事件里执行 `await import('./format')`，处理加载失败和结果过期。检查入口、公共聚合文件和其他页面是否仍静态引用同一依赖。
3. 给延迟组件保留稳定占位和可操作的错误恢复入口。模拟慢网、首次加载失败、加载中离开和再次进入。React 会缓存同一 lazy 组件的加载 Promise，不能假定重新渲染就能重试。保留用户输入，按已有路由或应用恢复策略处理。[React lazy](https://react.dev/reference/react/lazy)

## 核对生产产物

按成员的锁文件安装并使用项目构建入口。固定目标、构建模式和压缩方式，记录改动前后的入口文件、静态共享块、功能独有块与样式。项目已生成 [Vite 构建清单](https://vite.dev/guide/backend-integration)时，从实际页面的入口键出发，只沿 `imports` 查静态依赖，按文件去重。

```js
function staticFiles(manifest, entry) {
  const seen = new Set()
  const files = new Set()
  function visit(key) {
    if (seen.has(key)) return
    seen.add(key)
    const chunk = Object.hasOwn(manifest, key) && manifest[key]
    if (!chunk?.file) throw new Error('Missing chunk: ' + key)
    files.add(chunk.file)
    for (const file of chunk.css ?? []) files.add(file)
    for (const child of chunk.imports ?? []) visit(child)
  }
  visit(entry)
  return files
}
```

再以目标 `dynamicImports` 中的键单独调用，扣除与入口重合的文件，估算点击后新增的 JS 和关联 CSS。若同一模块也在静态路径上，它已计入入口。独立样式表、HTML 预加载、字体和其他资源另查产物与浏览器网络记录。

最后用实际页面冷启动、首次操作和重复进入三组请求验证，分别观察传输字节、请求时机与交互等待。预取可能使动态块提前下载。没有可比测量时只记录加载路径的变化，保留尚未验证的性能影响。
