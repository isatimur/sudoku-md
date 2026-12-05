// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every text field, theme and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
// The test compares the tag sequence of a page that holds hostile text with the same page
// that holds plain text. Hostile text must never add, drop or change a tag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderBook, renderPreview } from '../skills/sudoku-md/scripts/lib/render.mjs';
import { makeBook, LABELS } from '../skills/sudoku-md/scripts/lib/book.mjs';
import { THEME_IDS } from '../skills/sudoku-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/sudoku-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><script>alert(1)</script>',
  '- <b onmouseover=alert(1)>list item</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const TEXT_FIELDS = ['title', 'subtitle', 'footer'];
const LABEL_KEYS = Object.keys(LABELS);
const COUNTS = { easy: 1, kids4: 1, killer: 1 };
const books = new Map();
const bookFor = (doc) => {
  // Puzzles do not depend on the hostile text when the seed is fixed.
  const key = JSON.stringify(doc.counts);
  if (!books.has(key)) books.set(key, makeBook({ title: 'x', seed: 'fixed', counts: doc.counts }));
  return books.get(key);
};

/** The opening tags of a page, by name and attribute names, with the script body removed. */
function shape(html) {
  const body = html.replace(/<script>[\s\S]*?<\/script>/, '<script></script>').replace(/<style>[\s\S]*?<\/style>/, '<style></style>');
  return [...body.matchAll(/<([a-z][a-z0-9]*)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*\/?>/gi)].map((m) => m[1] + ':' + [...m[2].replace(/"[^"]*"/g, '""').matchAll(/\s([a-z-]+)=?/gi)].map((a) => a[1]).join(','));
}

function assertSafe(html, plain, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    // Look at attribute names only: drop quoted values, which hold escaped text.
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in a tag`);
  }
  assert.deepEqual(shape(html), shape(plain), `${label}: the tags changed`);
}

test('attack strings in every text field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of TEXT_FIELDS) {
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) {
          const doc = { title: 'T', cover: true, counts: COUNTS, [field]: attack };
          const plain = { ...doc, [field]: 'plain text' };
          const options = { theme, paper, book: bookFor(doc) };
          assertSafe(renderBook(doc, options), renderBook(plain, options), `${field}/${theme}/${paper}: ${attack}`);
        }
      }
    }
  }
});

test('attack strings in every label are escaped', () => {
  for (const attack of ATTACKS) {
    const labels = Object.fromEntries(LABEL_KEYS.map((k) => [k, attack]));
    const plainLabels = Object.fromEntries(LABEL_KEYS.map((k) => [k, 'plain text']));
    for (const theme of THEME_IDS) {
      const doc = { title: 'T', cover: true, counts: { ...COUNTS, jigsaw: 1 }, labels };
      const options = { theme, book: bookFor(doc) };
      assertSafe(renderBook(doc, options), renderBook({ ...doc, labels: plainLabels }, options), `labels/${theme}: ${attack}`);
    }
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const doc = { title: 'T', counts: { easy: 1 }, lang: 'en" onload="alert(1)' };
  const html = renderBook(doc, { book: bookFor(doc) });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assert.equal((html.match(/<script\b/gi) || []).length, 1);
});

test('preview escapes too', () => {
  const doc = { title: ATTACKS[0], subtitle: ATTACKS[1], footer: ATTACKS[2], cover: true, counts: COUNTS, labels: { easy: ATTACKS[3], mixed: ATTACKS[4] } };
  const plain = { title: 'x', subtitle: 'x', footer: 'x', cover: true, counts: COUNTS, labels: { easy: 'x', mixed: 'x' } };
  const options = { book: bookFor(doc) };
  assertSafe(renderPreview(doc, options), renderPreview(plain, options), 'preview');
});

test('the puzzle text of a hand-entered puzzle cannot carry markup', () => {
  // Custom puzzles hold digits and dots only; anything else is rejected before rendering.
  assert.throws(() => makeBook({ title: 'T', custom: ['<' + '.'.repeat(80)] }), /holds "<"/);
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '{n}', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261204;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  const plain = { title: 'x', subtitle: 'x', footer: 'x', cover: true, counts: COUNTS, labels: { easy: 'x', killer: 'x', solutions: 'x', no: 'x', rule_classic: 'x', puzzles: 'x' } };
  const options = { book: bookFor(plain) };
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(10),
      subtitle: text(10),
      footer: text(10),
      cover: true,
      counts: COUNTS,
      labels: { easy: text(6), killer: text(6), solutions: text(6), no: text(3), rule_classic: text(12), puzzles: text(4) },
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderBook(doc, { ...options, theme }), renderBook(plain, { ...options, theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
