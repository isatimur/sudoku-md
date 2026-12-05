// Engine tests: validation, layout, rendering, direction, numerals, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, MAX_PER_KIND } from '../skills/sudoku-md/scripts/lib/validate.mjs';
import { renderBook, renderPreview, layout, PER_PAGE } from '../skills/sudoku-md/scripts/lib/render.mjs';
import { makeBook, LABELS } from '../skills/sudoku-md/scripts/lib/book.mjs';
import { KINDS } from '../skills/sudoku-md/scripts/lib/generate.mjs';
import { parseYaml } from '../skills/sudoku-md/scripts/lib/yaml.mjs';
import { textDir, langDir, esc } from '../skills/sudoku-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS } from '../skills/sudoku-md/scripts/lib/papers.mjs';
import { NUMERAL_IDS } from '../skills/sudoku-md/scripts/lib/numerals.mjs';
import { THEMES, THEME_IDS } from '../skills/sudoku-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.yaml'));
const load = (f) => parseYaml(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'Marlow Street Café', seed: 1, counts: { easy: 3, medium: 1, kids4: 2 } };
const book = makeBook(base);
const count = (html, re) => (html.match(re) || []).length;

test('there are examples, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
});

test('the examples cover every theme, paper and kind the product promises', () => {
  const docs = examples.map(load);
  for (const id of THEME_IDS) assert.ok(docs.some((d) => d.theme === id), `an example uses ${id}`);
  for (const k of ['kids4', 'kids6', 'killer', 'jigsaw', 'expert']) assert.ok(docs.some((d) => d.counts?.[k] > 0), `an example makes ${k}`);
  assert.ok(docs.some((d) => d.custom), 'an example holds hand-entered puzzles');
  assert.ok(docs.some((d) => d.numerals === 'arabic-indic') && docs.some((d) => d.numerals === 'devanagari'));
  assert.ok(docs.some((d) => d.paper === 'a5'));
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate({ title: 'T' }), { errors: [], warnings: [] });
  assert.match(validate({}).errors.join(), /"title" is required/);
  assert.match(validate({ title: '  ' }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x', colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ title: 'x'.repeat(121) }).errors.join(), /121 characters; the limit is 120/);
  assert.match(validate({ title: 'x', theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ title: 'x', paper: 'a3' }).errors.join(), /"paper" is "a3"/);
  assert.match(validate({ title: 'x', numerals: 'roman' }).errors.join(), /"numerals" is "roman"/);
  assert.match(validate({ title: 'x', per_page: 3 }).errors.join(), /"per_page" is 3; use one of: 1, 2, 4, 6/);
  assert.match(validate({ title: 'x', lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ title: 'x', footer: 5 }).errors.join(), /"footer" must be text/);
  assert.match(validate({ title: 'x', cover: 'yes' }).errors.join(), /"cover" must be true or false/);
  assert.match(validate({ title: 'x', seed: '' }).errors.join(), /"seed"/);
  assert.match(validate([]).errors.join(), /one object/);
  assert.match(validate(null).errors.join(), /one object/);
});

test('validate: counts', () => {
  assert.match(validate({ title: 'x', counts: { easy: -1 } }).errors.join(), /counts.easy is -1/);
  assert.match(validate({ title: 'x', counts: { easy: 1.5 } }).errors.join(), /counts.easy is 1.5/);
  assert.match(validate({ title: 'x', counts: { easy: MAX_PER_KIND + 1 } }).errors.join(), /counts.easy/);
  assert.match(validate({ title: 'x', counts: { huge: 1 } }).errors.join(), /unknown kind "huge"/);
  assert.match(validate({ title: 'x', counts: { easy: 40, medium: 40, hard: 40, expert: 1 } }).errors.join(), /holds 121 puzzles; the limit is 120/);
  assert.match(validate({ title: 'x', counts: { easy: 0 } }).errors.join(), /no puzzles/);
  assert.match(validate({ title: 'x', counts: [1] }).errors.join(), /"counts" must list/);
  assert.equal(validate({ title: 'x', counts: { easy: 31, medium: 31 } }).warnings.length, 1);
});

test('validate: custom puzzles must have exactly one solution', () => {
  const ok = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
  assert.deepEqual(validate({ title: 'x', counts: {}, custom: [ok] }).errors, []);
  assert.deepEqual(validate({ title: 'x', custom: ok }).errors, []);
  assert.match(validate({ title: 'x', custom: ['.'.repeat(81)] }).errors.join(), /custom puzzle 1 has more than one solution/);
  assert.match(validate({ title: 'x', custom: [ok, ok.slice(1)] }).errors.join(), /custom puzzle 2 has 80 characters/);
  assert.match(validate({ title: 'x', custom: [5] }).errors.join(), /custom puzzle 1 must be text/);
  assert.match(validate({ title: 'x', custom: 5 }).errors.join(), /"custom" must be/);
});

test('validate: labels', () => {
  assert.deepEqual(validate({ title: 'x', labels: { easy: 'Facile' } }).errors, []);
  assert.match(validate({ title: 'x', labels: { nope: 'a' } }).errors.join(), /unknown name "nope"/);
  assert.match(validate({ title: 'x', labels: { easy: 5 } }).errors.join(), /labels.easy must be text/);
  assert.match(validate({ title: 'x', labels: { easy: 'x'.repeat(161) } }).errors.join(), /labels.easy has 161/);
  assert.match(validate({ title: 'x', labels: 'easy' }).errors.join(), /"labels" must be/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ title: '🌱'.repeat(120) }).errors, []);
  assert.equal(validate({ title: '🌱'.repeat(121) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/sudoku-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/sudoku-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/sudoku-md.schema.json to skills/sudoku-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.numerals.enum, NUMERAL_IDS);
  assert.deepEqual(schema.properties.per_page.enum, PER_PAGE);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties.counts.properties), KINDS);
  for (const k of KINDS) assert.equal(schema.properties.counts.properties[k].maximum, MAX_PER_KIND, k);
  assert.deepEqual(Object.keys(schema.properties.labels.properties), Object.keys(LABELS));
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('layout: each kind starts a page; mix fills pages; cover and solutions are added', () => {
  const kinds = (pages) => pages.map((p) => p.type + (p.kinds ? `:${p.kinds.join('+')}` : ''));
  assert.deepEqual(kinds(layout({ ...base, per_page: 4 }, book, 'a4')), ['puzzles:easy', 'puzzles:medium', 'puzzles:kids4', 'solutions']);
  assert.deepEqual(kinds(layout({ ...base, per_page: 2 }, book, 'a4')), ['puzzles:easy', 'puzzles:easy', 'puzzles:medium', 'puzzles:kids4', 'solutions']);
  assert.deepEqual(kinds(layout({ ...base, per_page: 4, mix: true }, book, 'a4')), ['puzzles:easy+medium', 'puzzles:kids4', 'solutions']);
  assert.deepEqual(kinds(layout({ ...base, per_page: 6, mix: true, cover: true, solutions: false }, book, 'a4')), ['cover', 'puzzles:easy+medium+kids4']);
  assert.equal(layout({ ...base, per_page: 1 }, book, 'a4').filter((p) => p.type === 'puzzles').length, 6);
  // Solutions per page: 12 on A4 and Letter, 6 on A5.
  const big = makeBook({ title: 'b', counts: { kids4: 13 } });
  assert.equal(layout({ title: 'b' }, big, 'a4').filter((p) => p.type === 'solutions').length, 2);
  assert.equal(layout({ title: 'b' }, big, 'a5').filter((p) => p.type === 'solutions').length, 3);
});

test('render: the right page size, page count, theme CSS and fit script', () => {
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const doc = { ...base, per_page: 2, cover: true };
      const html = renderBook(doc, { theme, paper, book });
      const p = PAPERS[paper];
      assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;margin:0\\}`));
      assert.equal(count(html, /<section class="page /g), layout(doc, book, paper).length);
      assert.equal(count(html, /<section class="page cover"/g), 1);
      assert.match(html, new RegExp(`class="book theme-${theme}"`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>Marlow Street Café<\/title>/);
    }
  }
});

test('render: every puzzle has a grid, every solution page has digits, numbers run through the book', () => {
  const html = renderBook({ ...base, per_page: 4 }, { book });
  assert.equal(count(html, /<svg class="grid /g), book.total * 2);
  assert.equal(count(html, /<figure class="slot /g), book.total * 2);
  for (let n = 1; n <= book.total; n++) assert.match(html, new RegExp(`<b>${n}</b>`));
  assert.equal(count(html, /<text class="f /g) > 40, true, 'solutions show the filled digits');
  assert.match(html, /class="g d\d"/);
});

test('render: options override the document; unknown theme throws', () => {
  assert.match(renderBook({ ...base, theme: 'zen' }, { book }), /class="book theme-zen"/);
  assert.match(renderBook({ ...base, theme: 'zen' }, { theme: 'arcade', book }), /class="book theme-arcade"/);
  assert.throws(() => renderBook(base, { theme: 'neon', book }), /unknown theme/);
  assert.throws(() => renderBook(base, { paper: 'a3', book }), /unknown paper/);
  assert.doesNotMatch(renderBook(base, { webfonts: false, book }), /fonts\.googleapis/);
  assert.match(renderBook(base, { book }), /fonts\.googleapis/);
});

test('render: solutions can be turned off, and the cover names the solutions page', () => {
  const none = renderBook({ ...base, solutions: false }, { book });
  assert.doesNotMatch(none, /class="page solutions"/);
  const withCover = renderBook({ ...base, cover: true, per_page: 4 }, { book });
  assert.match(withCover, /Solutions on page 5/);
  assert.match(withCover, /6 puzzles · Easy · Medium · Kids 4×4/);
});

test('preview: one cover and one puzzle page per theme, with labels', () => {
  const html = renderPreview({ ...base, cover: true }, { book });
  assert.equal(count(html, /<figure class="preview">/g), THEME_IDS.length);
  assert.equal(count(html, /<section class="page /g), THEME_IDS.length * 2);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal(count(renderPreview(base, { themes: ['zen'], book }), /<figure class="preview"/g), 1);
});

test('right-to-left, non-Latin text and numerals', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { title: 'صفحة الألغاز', subtitle: 'مع فنجان قهوة', lang: 'ar', numerals: 'arabic-indic', seed: 4, counts: { easy: 1 }, labels: { easy: 'سهل', solutions: 'الحلول' } };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderBook(doc, { book: makeBook(doc) });
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<span class="run-book" dir="auto">صفحة الألغاز<\/span>/);
  assert.match(html, /سهل/);
  assert.match(html, /<text class="g d\d" [^>]*>[١٢٣٤٥٦٧٨٩]<\/text>/);
  assert.match(html, /<span class="pn">[١٢]<\/span>/);
  assert.match(html, /Noto\+Naskh\+Arabic/);
  assert.match(html, /letter-spacing:0/);
  const hindi = { title: 'सुडोकू पहेलियाँ', lang: 'hi', numerals: 'devanagari', counts: { kids4: 1 } };
  const hi = renderBook(hindi, { book: makeBook(hindi) });
  assert.match(hi, /Noto\+Sans\+Devanagari/);
  assert.match(hi, /<text class="g d\d" [^>]*>[१२३४]<\/text>/);
  const jp = { title: '数独の本', counts: { kids4: 1 }, numerals: 'kanji' };
  const j = renderBook(jp, { book: makeBook(jp) });
  assert.match(j, /数独の本/);
  assert.match(j, /<html lang="en" dir="ltr"/);
  assert.match(j, />[一二三四]<\/text>/);
  assert.match(j, /Noto\+Sans\+JP/);
  const cyr = { title: 'Судоку на лето', counts: { easy: 1 } };
  assert.match(renderBook(cyr, { book: makeBook(cyr) }), /Судоку на лето/);
});

test('labels replace the English words, and digits in rules follow the numerals', () => {
  const doc = { title: 'T', counts: { easy: 1 }, numerals: 'devanagari', labels: { easy: 'Facile', no: 'N°', rule_classic: 'Remplis 1 à 9.' } };
  const html = renderBook(doc, { book: makeBook(doc) });
  assert.match(html, /Facile/);
  assert.match(html, /N°/);
  assert.match(html, /Remplis १ à ९\./);
});

test('killer puzzles draw cages with sums; jigsaw puzzles tint regions', () => {
  const doc = { title: 'T', counts: { killer: 1, jigsaw: 1 } };
  const html = renderBook(doc, { book: makeBook(doc), theme: 'zen' });
  assert.ok(count(html, /<path class="cage"/g) >= 20);
  assert.ok(count(html, /<text class="sum"/g) >= 20);
  assert.ok(count(html, /class="cell rg rg\d/g) >= 162);
});

test('every theme has an id, label, mood, fonts and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
