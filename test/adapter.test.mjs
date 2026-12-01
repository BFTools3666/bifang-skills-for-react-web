import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { check, collectArtifacts, inspectBackend, renderBackend, ship, validateOptions, version } from '../.agents/skills/bifang-react-web-app/scripts/workspace.mjs';
import { detect } from '../.agents/skills/bifang-react-web-app/scripts/detect-adoption.mjs';

const reactFrontend = pathToFileURL(path.resolve(
  new URL('../../bifang-skills-for-react/.agents/skills/bifang-react-foundation/scripts/frontend.mjs', import.meta.url).pathname,
));
const skillResource = (id, relative) => {
  assert.equal(id, 'react.foundation');
  assert.equal(relative, 'scripts/frontend.mjs');
  return reactFrontend;
};

test('react-web validateOptions, detect, check, version and stage-aware ship', async t => {
  const identity = { projectId: 'portal', nameZh: '门户', nameEn: 'Portal' };
  const plan = { steps: [] };
  const backend = { serverMode: 'none', baseUrls: {} };
  await assert.rejects(validateOptions({ options: { serverMode: 'existing' }, backend, plan, identity, skillResource }), /未知前端选项/u);
  const ok = await validateOptions({ options: { primaryColor: '#112233' }, backend, plan, identity, skillResource });
  assert.equal(ok.color, '#112233');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bifang-react-web-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'portal', version: '1.4.0',
    scripts: { dev: 'vite', test: 'vitest run' },
    dependencies: { react: '^19.0.0' },
    devDependencies: { vite: '^6.0.0' },
  }));
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html>\n');
  fs.writeFileSync(path.join(dir, 'vite.config.ts'), 'export default {};\n');
  fs.writeFileSync(path.join(dir, 'src/main.tsx'), 'export {};\n');
  fs.writeFileSync(path.join(dir, '.env.beta'), 'VITE_API_BASE_URL=\n');

  const marked = [];
  const detected = detect({
    directory: '.', dependencies: new Set(['react', 'vite']),
    files: { mark: file => { marked.push(file); return true; } },
  });
  assert.deepEqual(detected, { selection: ['react-web.adapter'], targets: ['web'] });

  const checked = await check({ root: dir, skillResource });
  assert.equal(checked.host, 'vite');
  assert.equal(checked.unit.reporter, 'vitest-json');
  assert.equal(await version({ root: dir, skillResource }), '1.4.0');

  assert.deepEqual(await inspectBackend({ root: dir, skillResource }), { connected: false, baseUrls: {}, sources: {} });
  const [env] = await renderBackend({ root: dir, baseUrls: { beta: 'https://beta.example.test' }, skillResource });
  assert.deepEqual(env, { path: '.env.beta', content: 'VITE_API_BASE_URL=https://beta.example.test\n' });
  fs.writeFileSync(path.join(dir, env.path), env.content);
  assert.deepEqual(await inspectBackend({ root: dir, skillResource }),
    { connected: true, baseUrls: { beta: 'https://beta.example.test' }, sources: { beta: '.env.beta' } });
  assert.deepEqual(checked.ready, { package: false });

  await assert.rejects(ship({ root: dir, target: 'web', stage: 'test', skillResource }), /需要 .env.test/u);
  fs.writeFileSync(path.join(dir, '.env.test'), 'VITE_APP_ENV=test\n');
  assert.equal(path.basename((await ship({ root: dir, target: 'web', stage: 'test', skillResource })).artifact), 'dist-test');
  const betaShip = await ship({ root: dir, target: 'web', stage: 'beta', skillResource });
  assert.equal(path.basename(betaShip.artifact), 'dist-beta');
  const releaseShip = await ship({ root: dir, target: 'web', stage: 'release', skillResource });
  assert.equal(path.basename(releaseShip.artifact), 'dist');
  fs.rmSync(path.join(dir, '.env.beta'));
  const legacy = await ship({ root: dir, target: 'web', stage: 'beta', skillResource });
  assert.equal(legacy.artifact, releaseShip.artifact);

  assert.throws(() => collectArtifacts({ route: betaShip }), /缺少静态目录/u);
  fs.mkdirSync(betaShip.artifact);
  const entry = path.join(betaShip.artifact, 'index.html');
  fs.writeFileSync(entry, '');
  assert.throws(() => collectArtifacts({ route: betaShip }), /缺少有效的入口/u);
  fs.writeFileSync(entry, '<!doctype html>');
  assert.deepEqual(collectArtifacts({ route: betaShip }), [betaShip.artifact]);
});

test('seed uses the shared React version line and toolchain ranges', () => {
  const read = url => JSON.parse(fs.readFileSync(url, 'utf8'));
  const catalog = read(new URL('../../bifang-skills-for-react/.agents/skills/bifang-react-foundation/references/registry-candidates.json', import.meta.url));
  const seed = read(new URL('../.agents/skills/bifang-react-web-app/assets/seed/package.json', import.meta.url));
  const declared = { ...seed.dependencies, ...seed.devDependencies };
  const shared = Object.keys(declared).filter(name => Object.hasOwn(catalog.npm, name));
  assert.ok(shared.length >= 15);
  for (const name of shared) assert.equal(declared[name], catalog.npm[name].version, name);
  assert.deepEqual(seed.engines, catalog.constraints);
});
