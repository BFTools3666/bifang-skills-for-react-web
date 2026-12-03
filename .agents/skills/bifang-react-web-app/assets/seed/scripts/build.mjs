import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createAppConfig } from '../src/config/environment.schema.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const stage = process.env.BIFANG_STAGE ?? 'release';
if (!['test', 'beta', 'release'].includes(stage)) throw new Error('Web 构建的 BIFANG_STAGE 应为 test、beta 或 release');
const profile = '.env.' + stage;
const settings = parseEnv(readFileSync(new URL('../' + profile, import.meta.url), 'utf8'));
if (settings.VITE_APP_ENV !== stage) throw new Error(profile + ' 的 VITE_APP_ENV 应为 ' + stage);
const config = createAppConfig({ appEnv: settings.VITE_APP_ENV, apiBaseUrl: settings.VITE_API_BASE_URL,
  logLevel: settings.VITE_LOG_LEVEL, requestTimeoutMs: settings.VITE_REQUEST_TIMEOUT_MS });
const publicSettings = Object.fromEntries(Object.entries(settings).filter(([key]) => key.startsWith('VITE_')));
const packagedConfig = encodeURIComponent(JSON.stringify({
  appEnv: config.environment, apiBaseUrl: config.apiBaseUrl,
  logLevel: config.logLevel, requestTimeoutMs: String(config.requestTimeoutMs),
}));

const time = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: '2-digit', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).formatToParts(new Date());
const fields = Object.fromEntries(time.map(part => [part.type, part.value]));
const version = ['year', 'month', 'day', 'hour', 'minute', 'second'].map(key => fields[key]).join('');
console.log('Web build version ' + version);
const args = ['exec', 'vite', 'build', '--mode', stage];
const windows = process.platform === 'win32';
// The stage is validated above. Windows needs a shell for pnpm.cmd.
const command = windows ? ['pnpm', ...args].join(' ') : 'pnpm';
const result = spawnSync(command, windows ? [] : args, {
  cwd: root, stdio: 'inherit', shell: windows,
  env: { ...process.env, ...publicSettings, BIFANG_STAGE: stage,
    BIFANG_WEB_CONFIG: packagedConfig, VITE_BUILD_VERSION: version },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
