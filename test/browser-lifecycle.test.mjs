import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const guide = new URL('../.agents/skills/bifang-react-web-app/references/browser-lifecycle.md', import.meta.url);
const [, example] = readFileSync(guide, 'utf8').match(/^```js\r?\n([\s\S]*?)^```/mu);
const connectView = runInNewContext(example + '\n;connectView');

test('listen before synchronous connection, and detach before a late event', () => {
  class View extends EventTarget {
    setAttribute(name, value) { this[name] = value; }
    remove() { this.removed = true; }
  }
  const events = [];
  const ready = event => events.push(event.target.mode);
  const view = new View();
  const host = { append: node => node.dispatchEvent(new Event('ready')) };
  const detach = connectView(host, view, ready);
  view.dispatchEvent(new Event('ready'));
  assert.deepEqual(events, ['compact']);
  detach();
  assert.ok(view.removed);
  const late = new View();
  connectView({ append() {} }, late, ready)();
  late.dispatchEvent(new Event('ready'));
  assert.deepEqual(events, ['compact']);
});

test('a connectedCallback can dispatch ready before append returns', t => {
  const local = createRequire(resolve('package.json'));
  try {
    local.resolve('jsdom');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    return t.skip('Run node --test <absolute-test-path> from a Web member with jsdom');
  }
  const { window } = new (local('jsdom').JSDOM)('<main></main>');
  t.after(() => window.close());
  const host = window.document.querySelector('main');
  window.customElements.define('probe-view', class extends window.HTMLElement {
    connectedCallback() { this.dispatchEvent(new window.Event('ready')); }
  });
  const events = [];
  const ready = event => events.push(event.target.getAttribute('mode'));
  const missed = window.document.createElement('probe-view');
  host.append(missed);
  missed.addEventListener('ready', ready);
  assert.deepEqual(events, []);
  missed.remove();
  const element = window.document.createElement('probe-view');
  const detach = connectView(host, element, ready);
  assert.deepEqual(events, ['compact']);
  detach();
  assert.equal(host.childElementCount, 0);
});
