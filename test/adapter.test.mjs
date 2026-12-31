import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { check, collectArtifacts, initialize, inspectBackend, renderBackend, ship, validateOptions, verifyArtifacts, version } from '../.agents/skills/bifang-react-web-app/scripts/workspace.mjs';
import { detect } from '../.agents/skills/bifang-react-web-app/scripts/detect-adoption.mjs';

const reactFrontend = new URL('../../bifang-skills-for-react/.agents/skills/bifang-react-foundation/scripts/frontend.mjs', import.meta.url);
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

  const detected = detect({
    directory: '.', dependencies: new Set(['react', 'vite']),
    files: { mark: file => fs.existsSync(path.join(dir, file)) },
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
  assert.equal(releaseShip.prepare, undefined);
  const commitShip = await ship({ root: dir, target: 'web', stage: 'release', source: 'commit', skillResource });
  assert.deepEqual(commitShip.prepare, { cwd: dir, command: 'pnpm', args: ['install', '--frozen-lockfile'] });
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
  assert.deepEqual(collectArtifacts({ route: releaseShip, buildOutput: betaShip.artifact }), [betaShip.artifact]);
});

test('React Web verifies packaged runtime config and legacy bindings from the final site', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bifang-web-artifacts-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const artifacts = [path.join(root, 'archived-site')];
  const verify = () => verifyArtifacts({ root, route: { cwd: root }, identity: { stage: 'release' }, artifacts });
  const writeProfile = api => fs.writeFileSync(path.join(root, '.env.release'), 'VITE_APP_ENV=release\nVITE_API_BASE_URL=' + api + '\n');
  const entry = '<script type="module" src="/portal/assets/main.js"></script>';
  const writeHtml = html => fs.writeFileSync(path.join(artifacts[0], 'index.html'), html + entry);
  const writeScript = (file, body) => fs.writeFileSync(path.join(artifacts[0], 'assets', file), body);
  const packaged = (appEnv, apiBaseUrl) => '<meta content="' +
    encodeURIComponent(JSON.stringify({ appEnv, apiBaseUrl })) + '" name="bifang-web-config">';
  const production = 'https://api.example.test';
  const loopback = 'http://127.0.0.1:8080';

  fs.mkdirSync(path.join(artifacts[0], 'assets'), { recursive: true });
  writeProfile(production);
  writeScript('main.js', 'import{config}from"./config.js";globalThis.config=config;');
  writeScript('config.js', 'export const config=document.querySelector("meta[name=bifang-web-config]").content;');
  writeHtml(packaged('release', production));
  assert.deepEqual(verify(), { method: 'packaged-runtime-config', stage: 'release', apiBaseUrl: production,
    configurationFile: '.env.release' });
  writeHtml(packaged('release', loopback));
  assert.throws(verify, /实际 API 地址/u);
  writeHtml(packaged('dev', production));
  assert.throws(verify, /阶段/u);

  writeProfile(loopback);
  writeHtml(packaged('release', loopback));
  assert.equal(verify().apiBaseUrl, loopback);
  writeProfile('');
  writeHtml(packaged('release', ''));
  assert.equal(verify().apiBaseUrl, '');

  writeProfile(production);
  writeHtml('');
  writeScript('config.js', 'export const config={appEnv:"release",apiBaseUrl:"https://api.example.test"};');
  writeScript('stale.js', 'export const config={appEnv:"dev",apiBaseUrl:"http://127.0.0.1:8080"};');
  assert.equal(verify().method, 'legacy-runtime-binding');
  fs.writeFileSync(path.join(root, '.env.release'), 'VITE_APP_ENV=dev\nVITE_API_BASE_URL=' + production + '\n');
  writeScript('config.js', 'export const config={appEnv:"dev",apiBaseUrl:"https://api.example.test"};');
  assert.throws(verify, /运行阶段与本次/u);
  writeProfile(production);
  writeScript('config.js', 'export const config={appEnv:"release",apiBaseUrl:"http://127.0.0.1:8080"};');
  writeScript('stale.js', 'export const config={appEnv:"release",apiBaseUrl:"https://api.example.test"};');
  assert.throws(verify, /无法从 Web 静态制品的入口脚本验证/u);
  writeScript('config.js', 'export const docs="https://api.example.test";');
  assert.throws(verify, /无法从 Web 静态制品的入口脚本验证/u);
  writeProfile('');
  fs.writeFileSync(path.join(root, '.env.dev'), 'VITE_API_BASE_URL=' + loopback + '\n');
  writeScript('config.js', 'export const request=()=>fetch("http://127.0.0.1:8080");');
  assert.throws(verify, /无法从 Web 静态制品的入口脚本验证/u);
  fs.rmSync(path.join(artifacts[0], 'assets', 'config.js'));
  assert.throws(verify, /缺少脚本/u);
});

test('a desktop WebView is not adopted as a standalone React Web site', () => {
  const dependencies = new Set(['react', 'vite']);
  const files = { mark: file => file === 'app/src-tauri/tauri.conf.json' };
  assert.equal(detect({ directory: 'app', dependencies, files }), null);
  dependencies.add('@tauri-apps/api');
  assert.equal(detect({ directory: '.', dependencies, files }), null);
});

test('Web initializes the selected Workspace HTTP transport and keeps the proxy after a backend URL update', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bifang-web-backend-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dev = 'http://127.0.0.1:8099';
  const cases = [
    { id: 'rust', serverMode: 'create', adapterId: 'rust-server.adapter', health: true },
    { id: 'legacy', serverMode: 'create', health: true },
    { id: 'external', serverMode: 'existing', health: false },
    { id: 'offline', serverMode: 'none', health: false },
  ];
  for (const { id, serverMode, adapterId, health } of cases) {
    const destination = path.join(root, id);
    const baseUrls = serverMode === 'none' ? {} : { dev };
    const result = await initialize({ root: destination, skillResource, options: {},
      identity: { projectId: id, nameZh: '示例', nameEn: 'Example' },
      backend: { serverMode, adapterId, baseUrls }, scaffoldIcon: () => Buffer.from('fixture') });
    const member = path.join(destination, result.member);
    const read = file => fs.readFileSync(path.join(member, file), 'utf8');
    assert.equal(result.serverMode, serverMode, id);
    assert.doesNotMatch(read('src/data/api/client/httpRuntime.ts'), /fetch:/u, id);
    assert.equal(fs.existsSync(path.join(member, 'src/data/api/system.ts')), health, id);
    assert.ok(read('src/config/environment.schema.ts').split(/\r?\n/u).includes('const REMOTE_API_REQUIRED = ' + (serverMode !== 'none')), id);
    assert.equal(/^VITE_WORKSPACE_API_PROXY=1$/mu.test(read('.env.dev')), serverMode === 'create', id);
    assert.ok(read('.env.dev').split(/\r?\n/u).includes('VITE_API_BASE_URL=' + (baseUrls.dev ?? '')), id);
    assert.doesNotMatch(read('.env.release'), /^VITE_WORKSPACE_API_PROXY=1$/mu, id);
    if (serverMode === 'create') {
      const updated = 'http://127.0.0.1:9100';
      const [edit] = await renderBackend({ root: member, baseUrls: { dev: updated }, skillResource });
      assert.equal(edit.path, '.env.dev');
      assert.match(edit.content, /^VITE_WORKSPACE_API_PROXY=1$/mu);
      assert.ok(edit.content.split(/\r?\n/u).includes('VITE_API_BASE_URL=' + updated));
    }
  }
});

test('seed uses the shared React version line and toolchain ranges', () => {
  const read = url => JSON.parse(fs.readFileSync(url, 'utf8'));
  const catalog = read(new URL('../../bifang-skills-for-react/.agents/skills/bifang-react-foundation/references/registry-candidates.json', import.meta.url));
  const seed = read(new URL('../.agents/skills/bifang-react-web-app/assets/seed/package.json', import.meta.url));
  const declared = { ...seed.dependencies, ...seed.devDependencies };
  const candidates = { ...catalog.npm, ...catalog.templateOverrides };
  assert.ok(Object.keys(declared).length >= 15);
  for (const [name, version] of Object.entries(declared)) assert.equal(version, candidates[name]?.version, name);
  assert.equal(declared.typescript, catalog.templateOverrides.typescript.version);
  assert.equal(declared['typescript-eslint'], undefined);
  assert.deepEqual(seed.engines, catalog.constraints);
  assert.equal(seed.packageManager, seed.engines.pnpm.replace(/^>=/u, 'pnpm@'));
});
