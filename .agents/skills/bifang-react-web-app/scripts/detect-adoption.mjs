import path from 'node:path';

export function detect({ directory, manifest, dependencies, files }) {
  if (!dependencies?.has('react') || !dependencies?.has('vite') || dependencies?.has('plasmo')) return null;
  for (const file of ['index.html', 'vite.config.ts', 'src/main.tsx']) {
    files.mark(path.posix.join(directory, file));
  }
  return { selection: ['react-web.adapter'], targets: ['web'] };
}
