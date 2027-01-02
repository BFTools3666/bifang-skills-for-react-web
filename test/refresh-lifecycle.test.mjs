import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const text = file => readFileSync(new URL(file, root), 'utf8');
const capability = JSON.parse(text('pack.json')).capabilities.find(c => c.id === 'react-web.adapter');
const base = new URL('.', new URL(capability.skill, root));
const guide = 'references/browser-lifecycle.md';
const document = text(new URL(guide, base));
const [, example] = document.match(/^```js\r?\n(function observeRefresh[\s\S]*?)^```/mu);
const observeRefresh = runInNewContext(example + '\n;observeRefresh', { AbortController });

test('both Web skill entry points lead to the installed refresh guide', () => {
  const entries = JSON.parse(text(new URL('references/task-guides.json', base)));
  const { triggers } = entries.find(e => e.file === guide);
  for (const page of [capability.skill, capability.downstreamSkill]) {
    const skill = new URL(page, page === capability.skill ? root : base);
    const [, relative] = text(skill).match(/\]\(([^)]+browser-lifecycle\.md|browser-lifecycle\.md)\)/u);
    assert.equal(new URL(relative, skill).href, new URL(guide, base).href);
  }
  for (const phrase of ['定时器按绝对期限分段唤醒', '按截止时刻分段唤醒', '有效期与失败重试分开调度']) {
    assert.ok(capability.keywords.includes(phrase));
    assert.ok(triggers.includes(phrase));
  }
  for (const task of ['修改页面定时器', '设置提交失败重试次数']) {
    assert.ok(!triggers.some(term => task.includes(term)));
  }
});

function fixture() {
  const doc = Object.assign(new EventTarget(), { hidden: false, defaultView: new EventTarget() });
  const pending = new Map();
  const timers = {
    setTimeout(fn, delay) { const id = Symbol(); pending.set(id, { fn, delay }); return id; },
    clearTimeout(id) { pending.delete(id); },
  };
  const requests = [];
  const results = [];
  const read = signal => {
    const task = Promise.withResolvers();
    requests.push({ ...task, signal });
    return task.promise;
  };
  const calls = [];
  const delays = [60_000, 0, 2_000, 0, 30_000];
  const plan = {
    takeDelay: () => delays.shift() ?? null,
    success(deadlines, through) {
      calls.push([deadlines, through]);
      return true;
    },
    failure: retryable => calls.push(retryable),
  };
  const stop = observeRefresh(doc, timers, plan, read, result => results.push(result));
  const visible = value => {
    doc.hidden = !value;
    doc.dispatchEvent(new Event('visibilitychange'));
  };
  return { doc, pending, requests, results, calls, stop, visible };
}

test('visibility and history restoration share one read and the retry plan survives', async () => {
  const { doc, pending, requests, calls, results, stop, visible } = fixture();
  assert.deepEqual([...pending.values()].map(t => t.delay), [60_000]);
  visible(false);
  assert.equal(pending.size, 0);
  doc.defaultView.dispatchEvent(new Event('pageshow'));
  assert.equal(requests.length, 0);
  visible(true);
  doc.defaultView.dispatchEvent(new Event('pageshow'));
  assert.equal(requests.length, 1);
  requests[0].reject({ retryable: true });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, [true]);
  assert.deepEqual([...pending.values()].map(t => t.delay), [2_000]);
  const wake = [...pending.values()][0].fn;
  const retry = wake();
  requests[1].resolve({ deadlines: [33_000], through: 3_000 });
  await retry;
  assert.deepEqual(calls, [true, [[33_000], 3_000]]);
  assert.deepEqual(results.map(r => r.ok), [false, true]);
  assert.deepEqual([...pending.values()].map(t => t.delay), [30_000]);
  stop();
  assert.equal(pending.size, 0);
  assert.equal(getEventListeners(doc, 'visibilitychange').length, 0);
  assert.equal(getEventListeners(doc.defaultView, 'pageshow').length, 0);
});

test('disposal cancels the old scope even if an in-flight reader ignores abort', async () => {
  for (const outcome of ['resolve', 'reject']) {
    const { pending, requests, calls, results, stop } = fixture();
    const wake = [...pending.values()][0].fn;
    const done = wake();
    stop();
    assert.equal(requests[0].signal.aborted, true);
    requests[0][outcome]({ deadlines: [100], through: 0, retryable: true });
    await done;
    await wake();
    assert.equal(requests.length, 1);
    assert.deepEqual([calls, results, pending.size], [[], [], 0]);
  }
});
