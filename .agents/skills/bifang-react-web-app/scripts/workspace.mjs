import { appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPackagedWebConfig, verifyWebArtifacts } from './web-artifact-config.mjs';

const assets = fileURLToPath(new URL('../assets/', import.meta.url));
const markers = ['package.json', 'index.html', 'vite.config.ts', 'src/main.tsx'];
const entities = new Map([['&', '&amp;'], ['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ["'", '&#39;']]);
const escapeHtml = value => value.replace(/[&<>"']/gu, symbol => entities.get(symbol));

async function sharedFrontend(skillResource) {
  return import(skillResource('react.foundation', 'scripts/frontend.mjs').href);
}

export async function validateOptions(context) {
  const { validateFrontendOptions } = await sharedFrontend(context.skillResource);
  return validateFrontendOptions(context);
}

export async function inspectBackend({ root, skillResource }) {
  const { inspectFrontendBackend } = await sharedFrontend(skillResource);
  return inspectFrontendBackend(root, 'web', 'VITE', markers);
}

export async function renderBackend({ root, baseUrls, skillResource }) {
  const { renderFrontendBackend } = await sharedFrontend(skillResource);
  return renderFrontendBackend(root, 'web', 'VITE', markers, baseUrls);
}

export async function initialize(context) {
  const { initializeFrontend, writeJson } = await sharedFrontend(context.skillResource);
  const { serverMode, adapterId } = context.backend;
  // The shared create overlay also installs the legacy Go HTTP contract.
  const seedContext = serverMode === 'create' && adapterId !== undefined && adapterId !== 'go-server.adapter'
    ? { ...context, backend: { ...context.backend, serverMode: 'existing' } }
    : context;
  const { member, id, brand, manifest } = initializeFrontend(seedContext, 'web', 'VITE', assets);
  if (serverMode === 'create') appendFileSync(path.join(member, '.env.dev'), 'VITE_WORKSPACE_API_PROXY=1\n');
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

export async function check({ root, skillResource }) {
  const { locateMember, readJson } = await sharedFrontend(skillResource);
  const member = locateMember(root, 'web', markers);
  const manifest = readJson(member, 'package.json');
  if (!manifest.devDependencies?.vite || !manifest.dependencies?.react || manifest.manifest) {
    throw new Error('需要 React/Vite Web 成员');
  }
  const cwd = path.relative(root, member).split(path.sep).join('/') || '.';
  return { member: cwd, host: 'vite', packageManager: 'pnpm',
    ...(typeof manifest.scripts?.dev === 'string' && manifest.scripts.dev.trim() ? { workspace: { technologies: ['React', 'TypeScript', 'Vite', 'Mantine'],
      development: [{ id: 'web', cwd, command: 'pnpm', args: ['run', 'dev'] }],
    } } : {}),
    unit: { cwd, command: 'pnpm', args: ['run', 'test', '--reporter=json'], reporter: 'vitest-json' },
    ...(typeof manifest.scripts?.build === 'string' && manifest.scripts.build.trim() ? {} : { ready: { package: false } }),
  };
}

export async function renderVersion({ root, skillResource, expectedVersion, editJsonVersion }) {
  const { locateMember, validateManifestVersion } = await sharedFrontend(skillResource);
  validateManifestVersion(expectedVersion, false);
  const member = locateMember(root, 'web', markers);
  editJsonVersion(path.relative(root, path.join(member, 'package.json')));
}

export async function version({ root, skillResource }) {
  const { locateMember, manifestVersion } = await sharedFrontend(skillResource);
  return manifestVersion(locateMember(root, 'web', markers));
}

export async function ship({ root, target, stage = 'release', source, skillResource }) {
  if (target !== 'web') throw new Error('Web 交付目标为 web');
  const { locateMember } = await sharedFrontend(skillResource);
  const cwd = locateMember(root, 'web', markers);
  if (stage === 'test' && !existsSync(path.join(cwd, '.env.test'))) throw new Error('Web test 构建需要 .env.test');
  const out = stage === 'test' ? 'dist-test' : stage === 'beta' && existsSync(path.join(cwd, '.env.beta')) ? 'dist-beta' : 'dist';
  return {
    cwd, command: 'pnpm', args: ['run', 'build'],
    ...(source === 'commit' ? { prepare: { cwd, command: 'pnpm', args: ['install', '--frozen-lockfile'] } } : {}),
    ...(hasPackagedWebConfig(cwd) ? { buildOutputEnv: 'BIFANG_WEB_OUTPUT' } : { artifact: path.join(cwd, out) }),
  };
}

export function collectArtifacts({ route, buildOutput }) {
  const directory = buildOutput ?? route.artifact;
  if (!directory || !lstatSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('Web 构建缺少静态目录' + (directory ? '：' + directory : ''));
  }
  const index = path.join(directory, 'index.html');
  const entry = lstatSync(index, { throwIfNoEntry: false });
  if (!entry?.isFile() || !entry.size) throw new Error('Web 构建缺少有效的入口：' + index);
  return [directory];
}

export function verifyArtifacts({ route, identity, artifacts }) {
  return verifyWebArtifacts({ member: route.cwd, stage: identity.stage, artifacts });
}
