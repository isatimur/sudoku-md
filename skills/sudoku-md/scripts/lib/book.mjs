// Turn a document into a book of puzzles: make them, number them, check hand-entered ones.

import { boxRegions, topology, SIZES } from './grid.mjs';
import { solve } from './solver.mjs';
import { logicSolve, LEVEL_NAMES } from './logic.mjs';
import { makePuzzle, KINDS } from './generate.mjs';

/** The fixed words on the pages. A document can replace any of them with `labels`. */
export const LABELS = {
  no: 'No.',
  puzzles: 'puzzles',
  solutions: 'Solutions',
  solutions_page: 'Solutions on page {n}',
  mixed: 'Puzzles',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
  kids4: 'Kids 4×4',
  kids6: 'Kids 6×6',
  killer: 'Killer',
  jigsaw: 'Jigsaw',
  custom: 'Your puzzles',
  rule_classic: 'Fill the grid so every row, column and 3×3 box holds the digits 1 to 9 once.',
  rule_kids4: 'Put the digits 1 to 4 in every row, column and 2×2 box. Use each one once.',
  rule_kids6: 'Put the digits 1 to 6 in every row, column and 2×3 box. Use each one once.',
  rule_killer: 'Fill the grid with 1 to 9. The digits in a dashed cage add up to its small number. A cage never repeats a digit.',
  rule_jigsaw: 'Fill the grid with 1 to 9. Every row, column and coloured region holds each digit once.',
};
export const LABEL_KEYS = Object.keys(LABELS);

/** Document labels laid over the defaults. */
export const labelsFor = (doc) => ({ ...LABELS, ...(doc.labels || {}) });

export const DEFAULT_COUNTS = { easy: 2, medium: 2, hard: 2, expert: 2 };

/** The counts a document asks for. With no counts and no custom puzzles, a small default book. */
export function countsFor(doc) {
  if (doc.counts && typeof doc.counts === 'object') return doc.counts;
  return customList(doc).length ? {} : DEFAULT_COUNTS;
}

/** Hand-entered puzzles as a list of cleaned strings. */
export function customList(doc) {
  const raw = doc.custom;
  if (raw === undefined || raw === null || raw === '') return [];
  const items = Array.isArray(raw) ? raw : String(raw).split(/\n[ \t]*\n/);
  return items.map((item) => (typeof item === 'string' ? item.replace(/[\s|+]/g, '') : item));
}

const EMPTY = /[.\-_*0]/;

/**
 * Read a hand-entered puzzle: 16, 36 or 81 characters, digits for clues, "." or "0" for blanks.
 * Returns { puzzle } or { error } with a message that says what to fix.
 */
export function inspectCustom(text, at = 1) {
  const who = `custom puzzle ${at}`;
  if (typeof text !== 'string') return { error: `${who} must be text; wrap it in quotes` };
  const chars = [...text];
  const n = Math.sqrt(chars.length);
  if (!SIZES.includes(n)) {
    return { error: `${who} has ${chars.length} characters; use 16 (4×4), 36 (6×6) or 81 (9×9), with "." for each blank` };
  }
  const givens = [];
  for (const ch of chars) {
    if (EMPTY.test(ch)) givens.push(0);
    else if (/[1-9]/.test(ch) && Number(ch) <= n) givens.push(Number(ch));
    else return { error: `${who} holds "${ch}"; use the digits 1 to ${n}, and "." for a blank` };
  }
  const regions = boxRegions(n);
  const topo = topology(n, regions);
  // Name a clash plainly before the solver says "no solution".
  for (let u = 0; u < topo.units.length; u++) {
    const seen = new Map();
    for (const c of topo.units[u]) {
      const d = givens[c];
      if (!d) continue;
      if (seen.has(d)) {
        const where = u < n ? `row ${u + 1}` : u < 2 * n ? `column ${u - n + 1}` : `box ${u - 2 * n + 1}`;
        return { error: `${who} repeats the digit ${d} in ${where}` };
      }
      seen.set(d, c);
    }
  }
  const r = solve(topo, givens, { limit: 2, maxNodes: 2_000_000 });
  if (r.aborted) return { error: `${who} is too hard to check; the search gave up` };
  if (r.count === 0) return { error: `${who} has no solution` };
  if (r.count > 1) {
    const [a, b] = r.solutions;
    const cell = a.findIndex((v, i) => v !== b[i]);
    return {
      error: `${who} has more than one solution; cell row ${Math.floor(cell / n) + 1}, column ${(cell % n) + 1} can be ${a[cell]} or ${b[cell]}. Add a clue there`,
    };
  }
  const graded = logicSolve(topo, givens, 3);
  const level = graded.solved ? graded.level : 4;
  return {
    puzzle: { kind: 'custom', n, regions, givens, solution: r.solutions[0], clues: givens.filter(Boolean).length, level: LEVEL_NAMES[level], techniques: graded.used },
  };
}

/** Make every puzzle a document asks for. Puzzle numbers run through the whole book. */
export function makeBook(doc) {
  const seed = doc.seed ?? doc.title;
  const counts = countsFor(doc);
  const sections = [];
  let no = 0;
  for (const kind of KINDS) {
    const count = Number(counts[kind] || 0);
    if (!count) continue;
    const puzzles = [];
    for (let i = 0; i < count; i++) puzzles.push({ ...makePuzzle(kind, seed, i), no: ++no });
    sections.push({ kind, puzzles });
  }
  const custom = customList(doc);
  if (custom.length) {
    const puzzles = custom.map((text, i) => {
      const r = inspectCustom(text, i + 1);
      if (r.error) throw new Error(r.error);
      return { ...r.puzzle, no: ++no };
    });
    sections.push({ kind: 'custom', puzzles });
  }
  return { seed, sections, total: no };
}
