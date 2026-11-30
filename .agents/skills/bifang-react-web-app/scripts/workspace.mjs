import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { initializeFrontend, locateMember, manifestVersion, readJson, writeJson } from './frontend.mjs';

const markers = ['package.json', 'index.html', 'vite.config.ts', 'src/main.tsx'];
const entities = new Map([['&', '&amp;'], ['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ["'", '&#39;']]);
const escapeHtml = value => value.replace(/[&<>"']/gu, symbol => entities.get(symbol));

export function initialize(context) {
  const { member, id, brand, manifest, serverMode } = initializeFrontend(context, 'web', 'VITE');
  const publicDirectory = path.join(member, 'public');
  mkdirSync(publicDirectory, { recursive: true });
  for (const name of ['logo.png', 'favicon.png']) {
    writeFileSync(path.join(publicDirectory, name), context.scaffoldIcon(name), { flag: 'wx' });
  }
  writeJson(member, 'package.json', { ...manifest, name: id, description: brand.description });
  const file = path.join(member, 'index.html');
  const identity = new Map([
    ['Bifang Seed Description', brand.description],
    ['Bifang Seed Name', brand.name],
    ['#5B5BD6', brand.primaryColor],
  ]);
  const html = readFileSync(file, 'utf8').replace(/Bifang Seed Description|Bifang Seed Name|#5B5BD6/gu,
    token => escapeHtml(identity.get(token)));
  writeFileSync(file, html);
  return { member: id, serverMode };
}

export function check({ root }) {
  const member = locateMember(root, 'web', markers);
  const manifest = readJson(member, 'package.json');
  if (!manifest.devDependencies?.vite || !manifest.dependencies?.react || manifest.manifest) {
    throw new Error('需要 React/Vite Web 成员');
  }
  const cwd = path.relative(root, member).split(path.sep).join('/') || '.';
  return { member: cwd, host: 'vite',
    ...(typeof manifest.scripts?.dev === 'string' && manifest.scripts.dev.trim() ? { workspace: { technologies: ['React', 'TypeScript', 'Vite', 'Mantine'],
      development: [{ id: 'web', cwd, command: 'pnpm', args: ['run', 'dev'] }],
    } } : {}),
    unit: { cwd, command: 'pnpm', args: ['run', 'test', '--reporter=json'], reporter: 'vitest-json' },
  };
}

export function version({ root }) {
  return manifestVersion(locateMember(root, 'web', markers));
}

export function ship({ root, target, stage = 'release' }) {
  if (target !== 'web') throw new Error('Web 交付目标为 web');
  const cwd = locateMember(root, 'web', markers);
  const out = stage === 'beta' && existsSync(path.join(cwd, '.env.beta')) ? 'dist-beta' : 'dist';
  return { cwd, command: 'pnpm', args: ['run', 'build'], artifact: path.join(cwd, out) };
}
