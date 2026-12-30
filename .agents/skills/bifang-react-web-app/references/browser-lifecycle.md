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
