// The puzzle engine: the solver, the logic grader, every kind of puzzle, and hand-entered puzzles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxRegions, topology, regionsValid, jigsawRegions } from '../skills/sudoku-md/scripts/lib/grid.mjs';
import { solve, fillGrid } from '../skills/sudoku-md/scripts/lib/solver.mjs';
import { logicSolve, gradePuzzle } from '../skills/sudoku-md/scripts/lib/logic.mjs';
import { makePuzzle, KINDS } from '../skills/sudoku-md/scripts/lib/generate.mjs';
import { inspectCustom, makeBook, customList } from '../skills/sudoku-md/scripts/lib/book.mjs';
import { makeRng } from '../skills/sudoku-md/scripts/lib/rng.mjs';
import { num, roman } from '../skills/sudoku-md/scripts/lib/numerals.mjs';

const PUZZLE = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const SOLVED = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const cells = (s) => [...s].map((c) => (/[1-9]/.test(c) ? Number(c) : 0));
const std = topology(9, boxRegions(9));

/** True when every row, column and region of a full grid holds each digit once. */
function validGrid(topo, grid) {
  return topo.units.every((u) => new Set(u.map((c) => grid[c])).size === topo.n && u.every((c) => grid[c] >= 1 && grid[c] <= topo.n));
}

test('the solver finds the one solution of a known puzzle', () => {
  const r = solve(std, cells(PUZZLE), { limit: 2 });
  assert.equal(r.count, 1);
  assert.equal(r.solutions[0].join(''), SOLVED);
});

test('the solver counts more than one solution, and none', () => {
  const empty = new Array(81).fill(0);
  assert.equal(solve(std, empty, { limit: 2 }).count, 2);
  const clash = cells(PUZZLE);
  clash[2] = 5; // a second 5 in the first row
  assert.equal(solve(std, clash, { limit: 2 }).count, 0);
});

test('fillGrid makes a valid full grid, the same for the same seed', () => {
  const a = fillGrid(std, makeRng(5));
  const b = fillGrid(std, makeRng(5));
  const c = fillGrid(std, makeRng(6));
  assert.ok(validGrid(std, a));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('the logic solver grades by the hardest technique it needs', () => {
  const easy = logicSolve(std, cells(PUZZLE), 3);
  assert.equal(easy.solved, true);
  assert.equal(easy.level, 1);
  assert.equal(easy.grid.join(''), SOLVED);
  assert.deepEqual(gradePuzzle(std, cells(PUZZLE)).name, 'easy');
  // An empty grid is not solvable by logic: the grader reports expert.
  assert.equal(gradePuzzle(std, new Array(81).fill(0)).level, 4);
});

test('every kind of puzzle has exactly one solution and the right shape', () => {
  for (const kind of KINDS) {
    for (let i = 0; i < 3; i++) {
      const p = makePuzzle(kind, 'unit', i);
      const topo = topology(p.n, p.regions);
      const r = solve(topo, p.givens, { limit: 2, cages: p.cages || null, maxNodes: 2_000_000 });
      assert.equal(r.count, 1, `${kind} #${i} must have one solution`);
      assert.deepEqual(r.solutions[0], p.solution, `${kind} #${i} solution`);
      assert.ok(validGrid(topo, p.solution), `${kind} #${i} grid is valid`);
      assert.equal(p.clues, p.givens.filter(Boolean).length);
      for (let c = 0; c < p.givens.length; c++) assert.ok(!p.givens[c] || p.givens[c] === p.solution[c]);
    }
  }
});

test('puzzles are graded as asked', () => {
  const want = { easy: 1, medium: 2, hard: 3, expert: 4 };
  for (const [kind, level] of Object.entries(want)) {
    for (let i = 0; i < 3; i++) {
      const p = makePuzzle(kind, 'grade', i);
      const topo = topology(9, boxRegions(9));
      const r = logicSolve(topo, p.givens, 3);
      assert.equal(p.level, kind, `${kind} #${i} label`);
      assert.equal(level === 4 ? r.solved : r.level, level === 4 ? false : level, `${kind} #${i} needs level ${level}`);
    }
  }
  const kids4 = makePuzzle('kids4', 'grade', 0);
  assert.equal(kids4.n, 4);
  assert.ok(logicSolve(topology(4, kids4.regions), kids4.givens, 1).solved, 'kids puzzles need singles only');
  assert.equal(makePuzzle('kids6', 'grade', 0).n, 6);
});

test('the same seed gives the same puzzle; a new seed gives a new one', () => {
  for (const kind of KINDS) {
    const a = makePuzzle(kind, 'same', 1);
    const b = makePuzzle(kind, 'same', 1);
    const c = makePuzzle(kind, 'other', 1);
    assert.deepEqual(a.givens, b.givens, kind);
    assert.deepEqual(a.solution, b.solution, kind);
    assert.notDeepEqual(a.solution, c.solution, kind);
  }
});

test('jigsaw regions are n connected blocks of n cells, and not the 3 by 3 boxes', () => {
  for (let s = 0; s < 6; s++) {
    const regions = jigsawRegions(9, makeRng(s));
    assert.ok(regionsValid(9, regions), `seed ${s}`);
    assert.notDeepEqual(regions, boxRegions(9));
  }
  assert.ok(regionsValid(9, boxRegions(9)));
  assert.ok(!regionsValid(9, new Array(81).fill(0)));
});

test('killer cages cover the grid once, repeat no digit, and add up', () => {
  const p = makePuzzle('killer', 'cage', 0);
  const seen = new Set();
  for (const cg of p.cages) {
    assert.ok(cg.cells.length >= 1 && cg.cells.length <= 5);
    assert.equal(new Set(cg.cells.map((c) => p.solution[c])).size, cg.cells.length, 'no repeated digit in a cage');
    assert.equal(cg.cells.reduce((s, c) => s + p.solution[c], 0), cg.sum);
    for (const c of cg.cells) {
      assert.ok(!seen.has(c));
      seen.add(c);
    }
  }
  assert.equal(seen.size, 81);
});

test('hand-entered puzzles: one solution passes; every other case says what to fix', () => {
  const ok = inspectCustom(PUZZLE);
  assert.equal(ok.puzzle.n, 9);
  assert.equal(ok.puzzle.level, 'easy');
  assert.equal(ok.puzzle.solution.join(''), SOLVED);
  assert.match(inspectCustom(PUZZLE.slice(0, 80)).error, /80 characters; use 16 \(4×4\), 36 \(6×6\) or 81/);
  assert.match(inspectCustom(PUZZLE.replace('5', 'x')).error, /holds "x"/);
  assert.match(inspectCustom('5' + PUZZLE.slice(1).replace('3', '5')).error, /repeats the digit 5 in row 1/);
  const many = '.'.repeat(81);
  assert.match(inspectCustom(many).error, /more than one solution; cell row \d, column \d can be \d or \d/);
  // A valid-looking grid with no solution: two cells that need the same digit.
  const dead = inspectCustom('12341234' + '.'.repeat(8)).error;
  assert.match(dead, /repeats the digit|no solution/);
  assert.match(inspectCustom(12345).error, /must be text/);
  assert.match(inspectCustom('5'.repeat(16)).error, /holds "5"; use the digits 1 to 4/);
  assert.equal(inspectCustom('2.1.4.3..4.1.2.3').puzzle?.n, 4);
});

test('custom puzzles read from a list or a block of text', () => {
  assert.deepEqual(customList({ custom: ['53..7', ' 6 .. '] }), ['53..7', '6..']);
  assert.deepEqual(customList({ custom: '53..\n7...\n\n6...\n.1..' }), ['53..7...', '6....1..']);
  assert.deepEqual(customList({}), []);
  assert.deepEqual(customList({ custom: null }), []);
});

test('makeBook numbers the puzzles across sections, and custom puzzles come last', () => {
  const book = makeBook({ title: 'T', seed: 3, counts: { easy: 2, kids4: 1 }, custom: [PUZZLE] });
  assert.deepEqual(book.sections.map((s) => s.kind), ['easy', 'kids4', 'custom']);
  assert.deepEqual(book.sections.flatMap((s) => s.puzzles.map((p) => p.no)), [1, 2, 3, 4]);
  assert.equal(book.total, 4);
  // Adding a puzzle to one kind does not change the earlier ones.
  const more = makeBook({ title: 'T', seed: 3, counts: { easy: 3 } });
  assert.deepEqual(more.sections[0].puzzles[0].givens, book.sections[0].puzzles[0].givens);
  assert.throws(() => makeBook({ title: 'T', custom: ['1'.repeat(81)] }), /repeats the digit 1/);
  assert.ok(makeBook({ title: 'default book' }).total === 8);
});

test('numerals and roman numbers', () => {
  assert.equal(num(1234, 'arabic-indic'), '١٢٣٤');
  assert.equal(num(1234, 'devanagari'), '१२३४');
  assert.equal(num('3×3', 'persian'), '۳×۳');
  assert.equal(num('12', 'latin'), '12');
  assert.equal(num('12', 'nonsense'), '12');
  assert.equal(roman(1), 'I');
  assert.equal(roman(49), 'XLIX');
  assert.equal(roman(2026), 'MMXXVI');
  assert.equal(roman(0), '0');
});
