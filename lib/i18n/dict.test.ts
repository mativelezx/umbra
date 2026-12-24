import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDict, t } from './dict';

const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return files(path);
  return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
});
const keys = (dict: ReturnType<typeof getDict>) =>
  Object.entries(dict).flatMap(([group, texts]) => Object.keys(texts).map((key) => `${group}.${key}`)).sort();

describe('dictionary', () => {
  const source = ['app', 'components', 'lib'].flatMap(files).map((path) => readFileSync(path, 'utf8')).join('\n');

  it('holds only the texts a screen shows', () => {
    expect(keys(getDict('es-AR')).filter((key) => !source.includes(`'${key}'`))).toEqual([]);
  });

  it('finds every text the screens ask for', () => {
    const asked = [...source.matchAll(/\bt\('([a-z_]+\.[a-z0-9_]+)'/g)].map((match) => match[1]);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.filter((key) => t(key) === key)).toEqual([]);
  });

  it('keeps both languages with the same keys', () => {
    expect(keys(getDict('en'))).toEqual(keys(getDict('es-AR')));
  });
});
