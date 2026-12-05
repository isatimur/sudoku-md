// The small YAML reader: the shapes a puzzle file uses, and clear errors for the rest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseYaml, YamlError } from '../skills/sudoku-md/scripts/lib/yaml.mjs';

test('scalars, quotes, numbers and booleans', () => {
  const doc = parseYaml('title: Space Words\nsubtitle: "Year 4: Unit 3"\nnote: \'it\'\'s fine\'\nsize: 12\nflag: true\nnone: null\nlang: pt-BR');
  assert.deepEqual(doc, { title: 'Space Words', subtitle: 'Year 4: Unit 3', note: "it's fine", size: 12, flag: true, none: null, lang: 'pt-BR' });
});

test('lists: block, indented, and on one line', () => {
  assert.deepEqual(parseYaml('words:\n  - a b\n  - "c, d"\n  - e').words, ['a b', 'c, d', 'e']);
  assert.deepEqual(parseYaml('words:\n- one\n- two\nnext: x'), { words: ['one', 'two'], next: 'x' });
  assert.deepEqual(parseYaml('directions: [across, down, "back, wards"]').directions, ['across', 'down', 'back, wards']);
  assert.deepEqual(parseYaml('words: []').words, []);
});

test('block text and one level of nesting', () => {
  assert.equal(parseYaml('words: |\n  alpha\n  beta\n\n  gamma\nx: 1').words, 'alpha\nbeta\n\ngamma');
  assert.deepEqual(parseYaml('labels:\n  words: Palabras\n  key: "Soluciones"').labels, { words: 'Palabras', key: 'Soluciones' });
});

test('comments and blank lines', () => {
  const doc = parseYaml('# header\ntitle: A # trailing\n\nurl: "a # not a comment"\nwords: [x, y] # list');
  assert.deepEqual(doc, { title: 'A', url: 'a # not a comment', words: ['x', 'y'] });
});

test('non-Latin text and a byte order mark', () => {
  assert.deepEqual(parseYaml('﻿title: Времена года\nwords: [весна, зима]'), { title: 'Времена года', words: ['весна', 'зима'] });
});

test('problems name the line', () => {
  assert.throws(() => parseYaml('title: a\ntitle: b'), (e) => e instanceof YamlError && /line 2: the key "title" appears twice/.test(e.message));
  assert.throws(() => parseYaml('title: "open'), /line 1: unclosed quote/);
  assert.throws(() => parseYaml('just some text'), /line 1: expected "key: value"/);
  assert.throws(() => parseYaml('words: [a, b'), /line 1: a list on one line must end with \]/);
  assert.throws(() => parseYaml('  title: a'), /line 1: unexpected indent/);
  assert.throws(() => parseYaml('a: {b: 1}'), /inline maps are not supported/);
  assert.throws(() => parseYaml('a: &x 1'), /anchors, aliases and tags/);
  assert.throws(() => parseYaml('items:\n  - a: 1'), /lists of maps are not supported/);
  assert.throws(() => parseYaml('labels:\n  words:\n    deep: 1'), /only one level of nesting/);
});

test('a long run of digits stays text, so a puzzle never turns into a number', () => {
  const p = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
  assert.equal(parseYaml(`custom: ${p}`).custom, p);
  assert.deepEqual(parseYaml(`custom:\n  - ${p}`).custom, [p]);
  assert.equal(parseYaml('code: 007').code, '007');
  assert.equal(parseYaml('seed: 42').seed, 42);
  assert.equal(parseYaml('seed: 0').seed, 0);
});
