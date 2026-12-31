import path from 'node:path';

export function detect({ directory, dependencies, files }) {
  if (!dependencies?.has('react') || !dependencies?.has('vite') || dependencies?.has('plasmo')) return null;
  // 桌面宿主内嵌的 React 页面不能当成独立站点接入。
  if ([...dependencies].some(name => name.startsWith('@tauri-apps/')) ||
      ['tauri.conf.json', 'tauri.conf.json5', 'Tauri.toml'].some(file =>
        files.mark(path.posix.join(directory, file)) || files.mark(path.posix.join(directory, 'src-tauri', file)))) return null;
  for (const file of ['index.html', 'vite.config.ts', 'src/main.tsx']) {
    files.mark(path.posix.join(directory, file));
  }
  return { selection: ['react-web.adapter'], targets: ['web'] };
}
