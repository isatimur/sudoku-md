// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/sudoku-md/scripts/sudoku-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'sudoku-md.mjs');
const ENGINE = path.join(root, 'skills', 'sudoku-md', 'scripts', 'sudoku-md.mjs');
const example = path.join(root, 'examples', 'corner-cafe.yaml');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sudoku-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const PUZZLE = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(4 puzzles asked for\)/);
  const bad = run(['validate', write('bad.yaml', 'title: ""\ntheme: neon\nextra: 1\n')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.yaml', 'title: "open')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid YAML/);
  const json = run(['validate', write('book.json', { title: 'T', counts: { easy: 1 } })]);
  assert.equal(json.status, 0, json.stderr);
  assert.match(run(['validate', write('broken.json', '{ "title": ')]).stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.yaml']).stderr, /no such file/);
  const bom = run(['validate', write('bom.yaml', String.fromCharCode(0xfeff) + 'title: T\n')]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate: a hand-entered puzzle needs exactly one solution', () => {
  const ok = run(['validate', '--puzzle', PUZZLE]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /exactly one solution \(9 by 9, 30 clues, level easy\)/);
  const many = run(['validate', '--puzzle', '.'.repeat(81)]);
  assert.equal(many.status, 1);
  assert.match(many.stderr, /the puzzle has more than one solution/);
  const clash = run(['validate', '--puzzle', '55' + PUZZLE.slice(2)]);
  assert.equal(clash.status, 1);
  assert.match(clash.stderr, /repeats the digit 5 in row 1/);
  assert.equal(run(['validate', '--puzzle']).status, 2);
  const file = run(['validate', write('hand.yaml', `title: Hand\ncustom:\n  - "${PUZZLE}"\n`)]);
  assert.equal(file.status, 0, file.stderr);
  const bad = run(['validate', write('hand2.yaml', `title: Hand\ncustom:\n  - "${'.'.repeat(81)}"\n`)]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /custom puzzle 1 has more than one solution/);
});

test('render writes the HTML file; theme, paper and seed flags apply', () => {
  const out = path.join(tmp, 'out', 'cafe.html');
  const r = run(['render', example, '--theme', 'zen', '--paper', 'letter', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /4 puzzles on 2 pages, theme zen, paper US Letter/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="book theme-zen"/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
  // The same seed gives the same file; another seed gives other puzzles.
  const a = path.join(tmp, 'a.html');
  const b = path.join(tmp, 'b.html');
  const c = path.join(tmp, 'c.html');
  run(['render', example, '--seed', '9', '--out', a]);
  run(['render', example, '--seed', '9', '--out', b]);
  run(['render', example, '--seed', '10', '--out', c]);
  assert.equal(fs.readFileSync(a, 'utf8'), fs.readFileSync(b, 'utf8'));
  assert.notEqual(fs.readFileSync(a, 'utf8'), fs.readFileSync(c, 'utf8'));
});

test('render defaults the output next to the input file', () => {
  const input = write('note.yaml', 'title: T\ncounts:\n  kids4: 1\n');
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('every example renders through the CLI', () => {
  for (const f of fs.readdirSync(path.join(root, 'examples')).filter((x) => x.endsWith('.yaml'))) {
    const out = path.join(tmp, `${f}.html`);
    const r = run(['render', path.join(root, 'examples', f), '--out', out]);
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
  }
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'gazette,zen,arcade', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 theme previews \(gazette, zen, arcade\)/);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure class="preview"/g) || []).length, 3);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--seed']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'gazette,neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
