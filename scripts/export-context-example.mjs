import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// A self-contained version of /recorrido for offline presentations.
// Only the two fixed stories and the production comparison rules enter it.
const target = process.argv[2];
if (!target || !target.endsWith('.html')) throw new Error('Provide a destination ending in .html');
const output = await build({
  stdin: {
    contents: `import {createRoot} from 'react-dom/client';
    import {CaseStudy} from '@/components/context/CaseStudy';
    createRoot(document.getElementById('example')).render(<CaseStudy/>);`,
    resolveDir: process.cwd(), loader: 'tsx',
  },
  bundle: true, write: false, outfile: 'example.js', platform: 'browser', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, minify: true, legalComments: 'inline',
});
const script = output.outputFiles.find(file => file.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
const styles = output.outputFiles.find(file => file.path.endsWith('.css')).text;
const html = `<!doctype html><html lang="es-AR"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'"/>
<title>Umbra · De la entrevista al chat</title>
<style>body{margin:0}h1,h2,h3,p,ol{margin:0}button,input{font:inherit}button{padding:0;border:0;background:transparent}${styles}</style></head>
<body><div id="example"></div><noscript>Este ejemplo necesita JavaScript para recorrer las elecciones sin conexión.</noscript><script>${script}</script></body></html>`;
await writeFile(resolve(target), html);
