import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { offlineArt } from './offline-art.mjs';

// A single file has one address. `__umbraPath` stands for the page on screen;
// only the export with several pages (export-app) ever changes it.
const local = {
  'next/link': 'export default function Link({ prefetch, ...props }) { return <a {...props} />; }',
  'next/navigation': `import { useSyncExternalStore } from 'react';
    const listen = notify => { addEventListener('umbra:page', notify); return () => removeEventListener('umbra:page', notify); };
    export function usePathname() { return useSyncExternalStore(listen, () => __umbraPath); }
    const router = { refresh() {}, prefetch() {}, push: href => window.umbraGo?.(href), replace: href => window.umbraGo?.(href, true) };
    export function useRouter() { return router; }
    const none = new URLSearchParams();
    export function useSearchParams() { return none; }`,
  '@/lib/providers/auth-context': 'export function useAuth() { return { user:null, signOut:async()=>{} }; }',
  // Nobody signs in from a file: the forms answer that there is no connection.
  '@/lib/supabase/client': `const offline = async () => ({ data:{ session:null, user:null }, error:{ name:'AuthRetryableFetchError', message:'Failed to fetch' } });
    export function createClient() {
      return { auth:{ signInWithPassword:offline, signUp:offline, resetPasswordForEmail:offline, updateUser:offline, getSession:offline, getUser:offline,
        signOut:offline, onAuthStateChange:() => ({ data:{ subscription:{ unsubscribe() {} } } }) } };
    }`,
};
const sheets = ['globals', 'art-motion', 'reading-experience', 'conversation', 'system', 'workspace'];

/** One HTML file with the components, styles, font and pictures of the
 * application. It needs no credentials, accounts, service workers or remote
 * addresses. `entry` is the module that renders into #example. */
export async function offlinePage({ target, title, entry, noscript, styles: extra = [], photos = [], allow = 'img-src data:' }) {
  if (!target?.endsWith('.html')) throw new Error('Provide an output path ending in .html');
  const art = await offlineArt(photos);
  const bundled = await build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'tsx' },
    bundle: true, write: false, outfile: 'example.js', platform: 'browser', jsx: 'automatic', external: art.external,
    define: {
      'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_DEMO_MODE': '"true"', 'process.env': '{}',
      'window.location.pathname': '__umbraPath',
    },
    minify: true, legalComments: 'inline',
    plugins: [art.plugin, {
      name: 'local-modules',
      setup(builder) {
        builder.onResolve({ filter: /^(next\/|@\/lib\/(providers|supabase)\/)/ }, ({ path }) => Object.hasOwn(local, path) ? { path, namespace: 'local' } : undefined);
        builder.onLoad({ filter: /.*/, namespace: 'local' }, ({ path }) => ({ contents: local[path], loader: 'tsx', resolveDir: process.cwd() }));
      },
    }],
  });
  const output = type => bundled.outputFiles.find(file => file.path.endsWith(type)).text;
  const base = (await Promise.all([...sheets, ...extra].map(name => readFile(`app/${name}.css`, 'utf8')))).join('\n');
  const global = await postcss([tailwindcss('./tailwind.config.ts')]).process(base, { from: 'app/globals.css' });
  // Shared CSS classes keep a single copy of each image. Avoid large
  // inherited CSS variables, as html2canvas clones them for every element.
  const styles = art.inline(global.css + '\n' + output('.css'));
  const script = ('var __umbraPath="/";' + art.script + output('.js')).replace(/<\/script/gi, '<\\/script');
  // Same Latin variable font as the application, with its license.
  const font = await readFile(new URL('./assets/portrait/bricolage-grotesque-latin.woff2', import.meta.url));
  const license = await readFile(new URL('./assets/portrait/OFL.txt', import.meta.url), 'utf8');
  await writeFile(resolve(target), `<!doctype html><html lang="es-AR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; ${allow}; font-src data:; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<style>/* ${license} */
@font-face{font-family:"Bricolage Grotesque";font-style:normal;font-weight:200 800;font-display:swap;src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2")}
:root{--font-bricolage:"Bricolage Grotesque"}
${styles}</style></head><body class="font-body bg-umbra-void text-text-1 antialiased"><div id="example"></div>
<noscript>${noscript}</noscript>
<script>${script}</script></body></html>`);
}
