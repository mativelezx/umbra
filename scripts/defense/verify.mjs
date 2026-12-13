import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = async name => JSON.parse(await readFile(new URL(name, import.meta.url), 'utf8'));
const experiment = await read('../../artifacts/audits/persontext-retraining-2026-09-08/results.json');
const data = await read('results.json');
const example = await read('example.json');
const chapters = await read('chapters.json');
const traits = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'];
const methods = ['training_mean', 'new_tfidf', 'new_distilbert', 'historical_distilbert'];
assert.equal(data.length, traits.length);
for (const [i, trait] of traits.entries()) {
  const row = data[i];
  const actual = experiment.metrics.new_distilbert[trait];
  const diff = experiment.paired_mae_new_minus_reference.training_mean[trait];
  assert.equal(actual.n, 30);
  assert.equal(actual.numerical_gate_reached, false);
  assert.deepEqual(row.mae, methods.map(key => experiment.metrics[key][trait].mae_points));
  assert.ok(row.mae[0] < row.mae[2] && row.mae[2] < row.mae[3]);
  assert.equal(row.r, actual.pearson);
  assert.equal(row.r2, actual.r2);
  assert.equal(row.auc, actual.auc);
  assert.equal(row.delta, diff.delta_new_minus_reference_points);
  assert.deepEqual(row.interval, diff.ci95);
}
assert.equal(example.distilbert.vectors.length, 2);
for (const v of example.distilbert.vectors) {
  assert.equal(v.length, 768);
  assert.ok(v.every(Number.isFinite));
}
assert.equal(example.tfidf.x.length, 4);
assert.equal(example.tfidf.vocabulary.length, 5);
for (const vector of example.tfidf.x) assert.ok(Math.abs(Math.hypot(...vector) - 1) < 1e-6);
assert.equal(example.ridge.intercept + .75 * example.ridge.coef, 55);
assert.equal(chapters.length, 38);
let time = '00:00';
for (const [i, chapter] of chapters.slice(0, 30).entries()) {
  const [start, end] = chapter.t.split(' a ');
  assert.equal(chapter.n, i + 1);
  assert.equal(start, time);
  assert.ok(start < end);
  time = end;
}
assert.equal(time, '35:00');
const translation = await read('../../artifacts/audits/translation-transfer-2026-09-08/results.json');
const table = await read('translations.json');
assert.equal(translation.n_pairs, 248);
for (const [i, trait] of traits.entries()) {
  const source = translation.metrics[trait];
  const translated = source.spanish_machine_translated;
  assert.deepEqual(table[i].slice(1), [source.english_original.auc, translated.auc, translated.balanced_accuracy]);
}
assert.equal(chapters[6].title, 'Modelo de ML propio');
assert.ok(chapters.every(c => c.pages.length > 0 && c.source.length > 0 && c.icon.length > 0));
