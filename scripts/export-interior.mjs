import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';

// Bundle the same components as /interior. No credentials, accounts,
// service workers, session files or remote URLs are needed for this visit.
const target = process.argv[2];
if (!target?.endsWith('.html')) throw new Error('Provide an output path ending in .html');
const bundled = await build({
  stdin: {
    contents: `import { createRoot } from 'react-dom/client';
    import { MotionProvider } from '@/components/motion/MotionProvider';
    import { ExampleWorkspace } from '@/components/demo/ExampleWorkspace';
    createRoot(document.getElementById('example')).render(<MotionProvider><ExampleWorkspace /></MotionProvider>);`,
    resolveDir: process.cwd(), loader: 'tsx',
  },
  bundle: true, write: false, outfile: 'example.js', platform: 'browser', jsx: 'automatic',
  external: ['/sierras/*', '/retrato/*'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_DEMO_MODE': '"true"', 'process.env': '{}' },
  minify: true, legalComments: 'inline',
  plugins: [{
    name: 'local-workspace',
    setup(builder) {
      builder.onResolve({ filter: /^(next\/(image|link|navigation)|@\/lib\/providers\/auth-context|@\/components\/ui\/ChapterPlate)$/ },
        ({ path }) => ({ path, namespace: 'local' }));
      builder.onLoad({ filter: /.*/, namespace: 'local' }, async ({ path }) => {
        const contents = {
          'next/link': 'export default function Link({ prefetch, ...props }) { return <a {...props} />; }',
          'next/image': 'export default function Image({ priority, unoptimized, ...props }) { return <img {...props} />; }',
          'next/navigation': "export function usePathname() { return '/'; } export function useRouter() { return { refresh() {} }; }",
          '@/lib/providers/auth-context': 'export function useAuth() { return { user:null, signOut:async()=>{} }; }',
          '@/components/ui/ChapterPlate': (await readFile('components/ui/ChapterPlate.ts', 'utf8'))
            .replace(/return .+\.webp.*/, 'return chapterImages[chapter % chapterImages.length];') +
            "\nconst chapterImages=chapterPlates.map(name => window.umbraArt['/sierras/' + name + '.webp']);",
        }[path];
        if (!contents) throw new Error('Missing offline module ' + path);
        return { contents, loader: 'tsx', resolveDir: process.cwd() };
      });
    },
  }],
});

const cssPaths = ['globals', 'art-motion', 'reading-experience', 'notebook', 'workspace', 'writing', 'conversation',
  '(workspace)/export/print', '(workspace)/settings/settings'];
const base = (await Promise.all(cssPaths.map(name => readFile(`app/${name}.css`, 'utf8')))).join('\n');
const globalStyles = await postcss([tailwindcss('./tailwind.config.ts')]).process(base, { from: 'app/globals.css' });
let styles = globalStyles.css + '\n' + bundled.outputFiles.find(file => file.path.endsWith('.css')).text;
let script = bundled.outputFiles.find(file => file.path.endsWith('.js')).text;
const font = await readFile(new URL('./assets/portrait/bricolage-grotesque-latin.woff2', import.meta.url));
const license = await readFile(new URL('./assets/portrait/OFL.txt', import.meta.url), 'utf8');
const data = async path => 'data:image/webp;base64,' + (await readFile(resolve('public' + path))).toString('base64');
// Shared CSS classes keep a single copy of each sheet. Avoid large
// inherited CSS variables, as html2canvas clones them for every element.
const paths = new Set(styles.match(/\/(?:sierras|retrato)\/[\w-]+\.webp/g));
for (const path of paths) styles = styles.replaceAll(path, await data(path));
const chapters = {};
for (const name of ['libro', 'laguna', 'lechuza', 'condor', 'salto']) {
  const path = '/sierras/' + name + '.webp';
  chapters[path] = await data(path);
}
script = script.replaceAll('"/sierras/libro.webp"', 'window.umbraArt["/sierras/libro.webp"]');
script = (`window.umbraArt=${JSON.stringify(chapters)};\n` + script).replace(/<\/script/gi, '<\\/script');
if (/url\(["']?\/(sierras|retrato)\//.test(styles)) throw new Error('An image was not bundled');

const html = `<!doctype html><html lang="es-AR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; script-src 'unsafe-inline'; connect-src 'none'; frame-src 'self' about:; base-uri 'none'; form-action 'none'">
<title>Umbra por dentro · Perfil ficticio</title>
<style>/* ${license} */
@font-face{font-family:"Bricolage Grotesque";font-style:normal;font-weight:200 800;font-display:swap;src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2")}
:root{--font-bricolage:"Bricolage Grotesque"}
${styles}</style></head><body><div id="example"></div>
<noscript>Activá JavaScript para recorrer el ejemplo de Umbra en tu dispositivo.</noscript>
<script>${script}</script></body></html>`;
await writeFile(resolve(target), html);
