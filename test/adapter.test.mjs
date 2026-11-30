import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { check, ship, validateOptions, version } from '../.agents/skills/bifang-react-web-app/scripts/workspace.mjs';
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
  await assert.rejects(validateOptions({ options: { serverMode: 'existing' }, plan, identity, skillResource }), /需要 devBaseUrl/u);
  const ok = await validateOptions({ options: { serverMode: 'none', primaryColor: '#112233' }, plan, identity, skillResource });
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

  const betaShip = await ship({ root: dir, target: 'web', stage: 'beta', skillResource });
  assert.equal(path.basename(betaShip.artifact), 'dist-beta');
  const releaseShip = await ship({ root: dir, target: 'web', stage: 'release', skillResource });
  assert.equal(path.basename(releaseShip.artifact), 'dist');
});
