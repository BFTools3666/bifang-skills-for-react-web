import { lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

const configName = 'bifang-web-config';

function readFile(file) {
  return lstatSync(file, { throwIfNoEntry: false })?.isFile() ? readFileSync(file, 'utf8') : undefined;
}

export function hasPackagedWebConfig(member) {
  return !!readFile(path.join(member, 'vite.config.ts'))?.includes('BIFANG_WEB_OUTPUT') &&
    !!readFile(path.join(member, 'src/config/environment.ts'))?.includes(configName);
}

function baseUrl(value, stage) {
  if (value === '' || value === undefined) return '';
  const url = typeof value === 'string' && URL.canParse(value) ? new URL(value) : undefined;
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Web ' + stage + ' 的 API 地址应为无凭据、查询参数或片段的 HTTP(S) 地址');
  }
  if (['beta', 'release'].includes(stage) && url.protocol !== 'https:' &&
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error('Web ' + stage + ' 的远端 API 地址须使用 HTTPS');
  }
  return url.href.replace(/\/+$/u, '');
}

function sourceConfig(member, stage) {
  const profile = '.env.' + stage;
  const active = readFile(path.join(member, profile));
  if (active !== undefined) return { ...parseEnv(active), file: profile };
  const legacy = stage === 'release' && readFile(path.join(member, '.env.production'));
  return legacy ? { ...parseEnv(legacy), file: '.env.production' } : {};
}

function hasDeclaredApi(member) {
  return ['.env', '.env.local', '.env.dev', '.env.development', '.env.test', '.env.beta', '.env.release', '.env.production']
    .some(file => parseEnv(readFile(path.join(member, file)) ?? '').VITE_API_BASE_URL);
}

function htmlAttribute(tag, name) {
  const pattern = new RegExp("\\s" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", 'iu');
  return pattern.exec(tag)?.slice(1).find(value => value !== undefined);
}

function assetPath(directory, source, importer) {
  const url = new URL(source, 'https://artifact.invalid/' + importer);
  const pathname = decodeURIComponent(url.pathname);
  const parts = pathname.split('/').filter(Boolean);
  if (parts.some(part => part === '.' || part === '..' || part.includes('\\') || part.includes('\0'))) {
    throw new Error('Web 静态制品脚本路径无效');
  }
  if (!/\.m?js$/iu.test(pathname)) return;
  // A Vite deployment base can prepend directories that are absent from the archive.
  for (let start = 0; start < parts.length; start++) {
    const file = parts.slice(start).join('/');
    if (lstatSync(path.join(directory, file), { throwIfNoEntry: false })?.isFile()) return file;
  }
  if (url.hostname === 'artifact.invalid') throw new Error('Web 静态制品缺少脚本：' + source);
}

function linkedScripts(directory, html) {
  const seen = new Set();
  const scripts = [];
  function add(source, importer) {
    const file = source && assetPath(directory, source, importer);
    if (!file || seen.has(file)) return;
    seen.add(file);
    const script = readFileSync(path.join(directory, file), 'utf8');
    scripts.push(script);
    for (const match of script.matchAll(/(?:\bimport\s*(?:\(\s*)?|\bfrom\s*)(["'])(\.\.?\/[^"']+\.m?js)\1/gu)) {
      add(match[2], file);
    }
  }
  for (const [tag] of html.matchAll(/<script\b[^>]*>/giu)) add(htmlAttribute(tag, 'src'), 'index.html');
  return scripts;
}

function bundledValues(scripts, key) {
  const pattern = new RegExp("(?:^|[,{])\\s*[\"']?(?:" + key + ")[\"']?\\s*:\\s*(?:\"([^\"]*)\"|'([^']*)')", 'gu');
  return scripts.flatMap(script => [...script.matchAll(pattern)].map(match => match[1] ?? match[2]));
}

export function verifyWebArtifacts({ member, stage, artifacts }) {
  if (artifacts.length !== 1) throw new Error('Web 打包需要一个静态站点目录');
  const directory = artifacts[0];
  const html = readFile(path.join(directory, 'index.html'));
  if (!html) throw new Error('Web 静态制品缺少有效的 index.html');
  const scripts = linkedScripts(directory, html);
  const source = sourceConfig(member, stage);
  const expected = baseUrl(source.VITE_API_BASE_URL, stage);
  const stageNames = [stage];
  if (stage === 'release' && (!source.file || source.file === '.env.production')) stageNames.push('production');
  if (source.VITE_APP_ENV && !stageNames.includes(source.VITE_APP_ENV)) {
    throw new Error('Web ' + source.file + ' 的运行阶段与本次所选阶段不一致');
  }
  const tags = [...html.matchAll(/<meta\b[^>]*>/giu)]
    .map(([tag]) => tag).filter(tag => htmlAttribute(tag, 'name') === configName);

  if (tags.length || hasPackagedWebConfig(member)) {
    if (tags.length !== 1 || !scripts.some(script => script.includes(configName))) {
      throw new Error('Web 静态制品缺少唯一且由入口脚本读取的阶段配置');
    }
    let packaged;
    try {
      packaged = JSON.parse(decodeURIComponent(htmlAttribute(tags[0], 'content')));
    } catch {
      throw new Error('Web 静态制品中的阶段配置无效');
    }
    if (packaged?.appEnv !== stage || typeof packaged.apiBaseUrl !== 'string' ||
        baseUrl(packaged.apiBaseUrl, stage) !== expected) {
      throw new Error('Web 静态制品的阶段或实际 API 地址与 ' + (source.file ?? stage) + ' 不一致');
    }
    return { method: 'packaged-runtime-config', stage, apiBaseUrl: expected, configurationFile: source.file };
  }

  // Older Vite apps may inline their public settings into the JavaScript instead.
  const apiBindings = bundledValues(scripts, 'apiBaseUrl|VITE_API_BASE_URL');
  const environmentBindings = bundledValues(scripts, 'appEnv|VITE_APP_ENV');
  if (environmentBindings.some(value => !stageNames.includes(value) ||
      (source.VITE_APP_ENV && value !== source.VITE_APP_ENV))) {
    throw new Error('Web 静态制品内嵌的运行阶段与本次所选阶段不一致');
  }
  if ((!apiBindings.length && (expected || hasDeclaredApi(member))) ||
      apiBindings.some(value => baseUrl(value, stage) !== expected)) {
    throw new Error('无法从 Web 静态制品的入口脚本验证 ' + (source.file ?? stage) +
      ' 的 API 地址，请接入 Web 阶段配置或在构建中保留可核验的 API 配置字段');
  }
  return {
    method: apiBindings.length ? 'legacy-runtime-binding' : 'legacy-no-api-binding',
    stage, configurationFile: source.file, ...(apiBindings.length ? { apiBaseUrl: expected } : {}),
    ...(environmentBindings.length ? { runtimeStage: environmentBindings[0] } : {}),
  };
}
