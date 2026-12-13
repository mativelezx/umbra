import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// A self-contained version of /recorrido for offline presentations.
// Includes the rule-based interview and the separate scripted case.
const target = process.argv[2];
if (!target || !target.endsWith('.html')) throw new Error('Provide a destination ending in .html');
const output = await build({
  stdin: {
    contents: `import {createRoot} from 'react-dom/client';
    import {PortraitStudy} from '@/components/portrait/PortraitStudy';
    createRoot(document.getElementById('example')).render(<PortraitStudy/>);`,
    resolveDir: process.cwd(), loader: 'tsx',
  },
  bundle: true, write: false, outfile: 'example.js', platform: 'browser', jsx: 'automatic', external: ['/retrato/*'],
  plugins: [{
    name: 'local-links',
    setup(ctx) {
      ctx.onResolve({ filter: /^next\/link$/ }, () => ({ path: 'link', namespace: 'local' }));
      ctx.onLoad({ filter: /.*/, namespace: 'local' }, () => ({
        contents: 'export default function Link({ prefetch, ...props }) { return <a {...props} />; }',
        loader: 'tsx', resolveDir: process.cwd(),
      }));
    },
  }],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' }, minify: true, legalComments: 'inline',
});
const script = output.outputFiles.find(file => file.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
// Same Latin variable font as the application. Keep the license with the
// embedded binary and do not request fonts from an external service.
const font = await readFile(new URL('./assets/portrait/bricolage-grotesque-latin.woff2', import.meta.url));
const license = await readFile(new URL('./assets/portrait/OFL.txt', import.meta.url), 'utf8');
let styles = output.outputFiles.find(file => file.path.endsWith('.css')).text;
for (const name of ['laminas-1', 'laminas-2']) {
  const url = '/retrato/' + name + '.webp';
  const data = await readFile(resolve('public' + url));
  if (!styles.includes(url)) throw new Error('missing illustration');
  styles = styles.replaceAll(url, 'data:image/webp;base64,' + data.toString('base64'));
}
const html = `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'"/>
<title>Umbra · Tu recorrido</title>
<style>/* ${license} */
@font-face{font-family:"Bricolage Grotesque";font-style:normal;font-weight:200 800;font-display:swap;src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2")}
:root{--font-bricolage:"Bricolage Grotesque"}
body{margin:0}h1,h2,h3,p,ol{margin:0}button,input{font:inherit}button{padding:0;border:0;background:transparent}${styles}</style></head>
<body><div id="example"></div><noscript>Este ejemplo necesita JavaScript para recorrer las elecciones sin conexión.</noscript><script>${script}</script></body></html>`;
await writeFile(resolve(target), html);
