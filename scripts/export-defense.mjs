import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The presentation that went with the thesis when it was submitted. The one in use lives in
// public/defensa and is built outside this repository. This file is kept so the submitted one
// can be rebuilt.
const root = fileURLToPath(new URL('../', import.meta.url));
const folder = join(root, 'scripts/defense');
const destination = resolve(process.argv[2] ?? join(root, 'artifacts/defensa-anterior.html'));
if (!destination.endsWith('.html')) throw new Error('Expected an HTML destination');
const read = name => readFile(join(folder, name), 'utf8');
const encode = async path => (await readFile(join(folder, path))).toString('base64');
const svg = async name => (await read('art/' + name))
  .replace(/ (?:color|width|height)="[^"]+"/g, '')
  .replace('<svg ', '<svg aria-hidden="true" ');
const json = value => JSON.stringify(value).replaceAll('</', '<\\/');
const art = ['tapa', 'viaje', 'esquina', 'zorro'];
const temp = await mkdtemp(join(tmpdir(), 'umbra-defense-'));
try {
  // Inline the same synthetic React workspace as /interior. Never include a session,
  // a saved conversation, API credentials, presenter notes or any private files.
  const workspace = join(temp, 'workspace.html');
  execFileSync(process.execPath, [join(root, 'scripts/export-interior.mjs'), workspace], {
    cwd: root, stdio: 'inherit',
  });
  const images = {};
  for (const name of art) {
    const ext = 'webp';
    images[name] = `data:image/${ext};base64,${await encode('art/' + name + '.' + ext)}`;
  }
  const { third, eighth, answers } = JSON.parse(await readFile(join(root, 'lib/demo/ana.json'), 'utf8'));
  const fields = {
    rehearsal: json({ first: third, second: eighth, answers }).replaceAll('<', '\\u003c'),
    demo: json(await readFile(workspace, 'utf8')).replaceAll('<', '\\u003c'),
    publicData: json(JSON.parse(await read('chapters.json'))),
    example: (await read('example.json')).trim(),
    results: (await read('results.json')).trim(),
    translations: json(JSON.parse(await read('translations.json'))),
    wordmark: json(await svg('marca-negro.svg')),
    sign: json(await svg('simbolo-negro.svg')),
    favicon: 'data:image/svg+xml;base64,' + await encode('art/simbolo-negro.svg'),
    license: await read('../assets/portrait/OFL.txt') + '\n' + await read('ICON-LICENSE'),
    font: await encode('../assets/portrait/bricolage-grotesque-latin.woff2'),
    icons: await read('icons.json'),
    pictures: json(images),
    style: await read('style.css'),
    panels: await read('scenes.js'),
    logic: await read('controls.js'),
  };
  const html = (await read('template.html')).replace(/@@(\w+)/g, (_, key) => {
    if (!Object.hasOwn(fields, key)) throw new Error('Missing template field ' + key);
    return fields[key];
  });
  if (html.includes('/Users/') || html.includes('SUPABASE_SERVICE_ROLE_KEY') ||
      html.includes('ANTHROPIC_API_KEY') || html.includes('Acceso-guiado.txt')) {
    throw new Error('Unexpected private material in defense');
  }
  await writeFile(destination, html);
} finally {
  await rm(temp, { recursive: true, force: true });
}
