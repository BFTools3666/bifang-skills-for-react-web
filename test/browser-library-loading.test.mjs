import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const text = file => readFileSync(new URL(file, root), 'utf8');
const capability = JSON.parse(text('pack.json')).capabilities.find(c => c.id === 'react-web.adapter');
const skill = new URL(capability.skill, root);
const guide = new URL('references/browser-library-loading.md', skill);

test('Web bundle checks are available from both skill entry points and narrow searches', () => {
  for (const page of [skill, new URL(capability.downstreamSkill, skill)]) {
    const [, relative] = text(page).match(/\]\(([^)]*browser-library-loading\.md)\)/u);
    assert.equal(new URL(relative, page).href, guide.href);
  }
  const entries = JSON.parse(text(new URL('references/task-guides.json', skill)));
  const { triggers } = entries.find(e => new URL(e.file, skill).href === guide.href);
  for (const term of ['复用 npm 库', '使用 npm 库', 'npm 库按需加载', '浏览器依赖兼容性', '首屏依赖体积']) {
    assert.ok(triggers.includes(term) && capability.keywords.includes(term), term);
  }
  for (const task of ['调整 npm 脚本', '首屏配色', '按需加载分页数据']) {
    assert.ok(!triggers.some(term => task.includes(term)), task);
  }
});

test('manifest example isolates deferred files, counts shared files once and detects broken imports', () => {
  const [, example] = text(guide).match(/^```js\r?\n([\s\S]*?)^```/mu);
  const staticFiles = runInNewContext(example + '\n;staticFiles');
  const manifest = {
    entry: { file: 'app.js', imports: ['shared', 'ui'], dynamicImports: ['preview'] },
    ui: { file: 'ui.js', imports: ['shared'], css: ['base.css'] },
    shared: { file: 'lib.js', imports: ['ui'], css: ['base.css'] },
    preview: { file: 'preview.js', imports: ['ui'], css: ['preview.css'] },
  };
  const initial = staticFiles(manifest, 'entry');
  assert.deepEqual([...initial].sort(), ['app.js', 'base.css', 'lib.js', 'ui.js']);
  const extra = [...staticFiles(manifest, 'preview')].filter(file => !initial.has(file));
  assert.deepEqual(extra.sort(), ['preview.css', 'preview.js']);
  manifest.entry.imports.push('preview');
  assert.ok(staticFiles(manifest, 'entry').has('preview.js'));
  delete manifest.shared;
  assert.throws(() => staticFiles(manifest, 'entry'), /Missing chunk: shared/u);
});
