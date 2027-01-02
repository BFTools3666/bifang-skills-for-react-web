# 浏览器生命周期与渲染检查

沿用 React 请求与状态所有者。先核对查询客户端已经监听的前后台事件，不要并行添加另一套轮询。自有任务监听 document.visibilitychange，隐藏期间只累计失效，恢复可见时按当前范围重查。处理 pageshow 的历史缓存恢复，清理事件与定时器。跨标签页只广播受影响的范围和版本，各页独立读回。避免回声广播和泄露凭证。

使用实际滚动容器的尺寸和 CSS 容器查询。允许 flex 和 grid 子项缩小，保留主操作和键盘焦点。固定栏检查祖先 overflow、遮挡和滚动定位。图标保留外框，装饰图片用焦点定位。主题使用语义变量，按 prefers-reduced-motion 提供即时终态。

在字体就绪、图片成功及失败后分别用真实浏览器检查。记录元素矩形、焦点、滚动位置和合成背景。比较亮暗、文字放大、窄窗、历史返回及标签页切换。模拟 DOM 只能验证事件和属性。

## 自定义元素的首次事件

自定义元素可以在 `connectedCallback` 中同步派发事件。若等到 `append` 返回才监听，首次事件可能已经结束。先绑定监听器，按组件约定设置初始属性，再将元素接入文档。区分注册完成、连接到文档和内部初始化完成。`customElements.whenDefined()` 只确认注册，依赖异步初始化的方法需等待组件约定的就绪信号。[HTML 自定义元素生命周期](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-element-reactions)

下例假定组件在连接时读取 `mode` 并派发一次 `ready`。若元素提前移除，同时解除监听。

```js
function connectView(host, element, onReady) {
  element.addEventListener('ready', onReady, { once: true })
  element.setAttribute('mode', 'compact')
  host.append(element)
  return () => {
    element.removeEventListener('ready', onReady)
    element.remove()
  }
}
```

用空元素复现，在 `connectedCallback()` 内调用 `this.dispatchEvent(new Event('ready'))`。把两个新节点分别接入已连接的容器。插入后才监听的节点收到 0 次，上例收到 1 次，回调可读取初始属性。另测延迟派发时先卸载，旧回调不再执行。

## 定时器按绝对期限分段唤醒

当页面可能休眠或从历史缓存恢复时，用同一入口处理定时器、`visibilitychange` 和 `pageshow`。每次从原截止时刻重算。到期合并为一次读取，未到期只安排下一段。后台暂停唤醒，恢复后只查当前范围。不要给查询库已经接管的刷新再加一套监听器。

先按共用 React 能力 `react.foundation` 的[查询归属与结果有效期](https://github.com/BFTools3666/bifang-skills-for-react/blob/main/.agents/skills/bifang-react-foundation/references/async-consistency.md)创建 `refreshPlan`，让有效期与失败重试分开调度。绝对时间与数据来源对齐，本地退避使用单调时钟。约定休眠是否消耗退避预算，在实际宿主上验证。先用当前快照调用 `plan.success(deadlines, through)`。下面的示例用每个范围独享的计划，`timers` 可传 `window` 或测试时钟。

```js
function observeRefresh(doc, timers, plan, read, publish) {
  const controller = new AbortController()
  const { signal } = controller
  const view = doc.defaultView
  let timer, reading = false

  async function wake() {
    timers.clearTimeout(timer)
    if (signal.aborted || doc.hidden || reading) return
    const delay = plan.takeDelay()
    if (delay === null) return
    if (delay > 0) {
      timer = timers.setTimeout(wake, delay)
      return
    }
    reading = true
    let result
    try {
      const data = await read(signal)
      result = { ok: true, data }
    } catch (error) {
      result = { ok: false, error }
    }
    if (signal.aborted) return
    if (result.ok && !plan.success(result.data.deadlines, result.data.through)) {
      result = { ok: false, error: { code: 'snapshot.stale', retryable: true } }
    }
    if (!result.ok) plan.failure(result.error?.retryable === true)
    publish(result)
    reading = false
    wake()
  }

  doc.addEventListener('visibilitychange', wake)
  view.addEventListener('pageshow', wake)
  wake()
  return () => {
    doc.removeEventListener('visibilitychange', wake)
    view.removeEventListener('pageshow', wake)
    timers.clearTimeout(timer)
    controller.abort()
  }
}
```

把返回的清理函数交给当前范围的 effect。这里的 `read` 只读取、校验并返回快照，传递取消信号，按合同分类错误。快照尚未覆盖本次期限时保留上次数据，按可重试故障处理。`publish` 同步提交同范围的结果，不能抛错。卸载或换键后，即使旧读取忽略取消并迟到，也不能写回或安排下一段。不要在每次恢复时重建计划，否则连续切换标签页会重置重试次数。

**验证**　用可控定时器让页面在到期前隐藏，越过期限后连续触发恢复可见和历史返回。让读取悬停，断言只有一份请求。让请求失败，检查下一次等待取自退避预算。再换范围并完成旧请求，断言旧结果没有发布，旧定时器和监听器都已清理。模拟事件只能验证调度逻辑，真实休眠和后台限频需要单独验证。
