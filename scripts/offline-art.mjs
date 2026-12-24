import { readdir, readFile } from 'node:fs/promises';

/** Illustrations for the self-contained pages. Components ask for an image by
 * name, so the document carries one copy of each render and requests nothing. */
export async function offlineArt(photos = []) {
  const images = {};
  const pictures = {};
  for (const path of photos) pictures[path] = 'data:image/jpeg;base64,' + (await readFile('public' + path)).toString('base64');
  for (const file of (await readdir('public/umbra')).sort()) {
    if (!file.endsWith('.webp')) continue;
    images[file.slice(0, -5)] = 'data:image/webp;base64,' + (await readFile('public/umbra/' + file)).toString('base64');
  }
  return {
    external: ['/umbra/*'],
    plugin: {
      name: 'offline-art',
      setup(builder) {
        builder.onResolve({ filter: /^@\/lib\/artwork$/ }, ({ path }) => ({ path, namespace: 'offline-art' }));
        builder.onLoad({ filter: /.*/, namespace: 'offline-art' }, () => ({
          contents: 'export const artworkUrl = name => window.umbraArt[name];', loader: 'js',
        }));
        builder.onResolve({ filter: /^next\/image$/ }, ({ path }) => ({ path, namespace: 'offline-image' }));
        builder.onLoad({ filter: /.*/, namespace: 'offline-image' }, () => ({
          contents: 'export default function Image({ priority, unoptimized, src, ...props }) { return <img {...props} src={window.umbraPhotos[src] ?? src} />; }',
          loader: 'tsx', resolveDir: process.cwd(),
        }));
      },
    },
    script: `window.umbraArt=${JSON.stringify(images)};window.umbraPhotos=${JSON.stringify(pictures)};\n`,
    inline: styles => styles.replace(/\/umbra\/([\w-]+)\.webp/g, (_, name) => {
      if (!images[name]) throw new Error('Missing illustration ' + name);
      return images[name];
    }),
  };
}
