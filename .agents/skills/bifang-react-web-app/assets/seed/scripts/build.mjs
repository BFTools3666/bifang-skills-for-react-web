import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createAppConfig } from '../src/config/environment.schema.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const settings = parseEnv(readFileSync(new URL('../.env.production', import.meta.url), 'utf8'));
if (settings.VITE_APP_ENV !== 'release') throw new Error('.env.production 须使用 release 环境');
createAppConfig({ appEnv: settings.VITE_APP_ENV, apiBaseUrl: settings.VITE_API_BASE_URL,
  logLevel: settings.VITE_LOG_LEVEL, requestTimeoutMs: settings.VITE_REQUEST_TIMEOUT_MS });
const publicSettings = Object.fromEntries(Object.entries(settings).filter(([key]) => key.startsWith('VITE_')));

const time = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: '2-digit', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).formatToParts(new Date());
const fields = Object.fromEntries(time.map(part => [part.type, part.value]));
const version = ['year', 'month', 'day', 'hour', 'minute', 'second'].map(key => fields[key]).join('');
console.log('Web build version ' + version);
const result = spawnSync('pnpm', ['exec', 'vite', 'build', '--mode', 'production'], {
  cwd: root, stdio: 'inherit', env: { ...process.env, ...publicSettings, VITE_BUILD_VERSION: version },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
