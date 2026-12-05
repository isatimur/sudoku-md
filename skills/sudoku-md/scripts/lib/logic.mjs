// A human-style solver. It grades a puzzle by the hardest technique the solver needs.
//
//   level 1  easy    naked single, hidden single
//   level 2  medium  locked candidates (pointing and claiming), naked pair, hidden pair
//   level 3  hard    naked and hidden triples and quads, X-Wing, Swordfish, XY-Wing
//   level 4  expert  the puzzle needs more than level 3
//
// The solver always tries the simplest technique first, and starts again from the top
// after every step. A puzzle that this solver finishes has exactly one solution.

import { pop } from './grid.mjs';

export const LEVEL_NAMES = ['', 'easy', 'medium', 'hard', 'expert'];

/** The techniques, with the level that each one belongs to. */
export const TECHNIQUES = [
  { id: 'naked-single', level: 1, label: 'naked single' },
  { id: 'hidden-single', level: 1, label: 'hidden single' },
  { id: 'locked-candidates', level: 2, label: 'locked candidates' },
  { id: 'naked-pair', level: 2, label: 'naked pair' },
  { id: 'hidden-pair', level: 2, label: 'hidden pair' },
  { id: 'naked-triple', level: 3, label: 'naked triple' },
  { id: 'hidden-triple', level: 3, label: 'hidden triple' },
  { id: 'naked-quad', level: 3, label: 'naked quad' },
  { id: 'hidden-quad', level: 3, label: 'hidden quad' },
  { id: 'x-wing', level: 3, label: 'X-Wing' },
  { id: 'swordfish', level: 3, label: 'Swordfish' },
  { id: 'xy-wing', level: 3, label: 'XY-Wing' },
];

/** All k-sized picks from a list. */
function* combos(list, k, start = 0, pick = []) {
  if (pick.length === k) {
    yield pick.slice();
    return;
  }
  for (let i = start; i < list.length; i++) {
    pick.push(list[i]);
    yield* combos(list, k, i + 1, pick);
    pick.pop();
  }
}

/**
 * Solve with logic only.
 *   topo      from topology()
 *   givens    array of N numbers, 0 for an empty cell
 *   maxLevel  the hardest level the solver may use (1 to 3)
 * Returns { solved, level, used, grid } where level is the hardest level used (4 when the
 * solver is stuck below the full solution), used lists the technique ids, and grid is the result.
 */
export function logicSolve(topo, givens, maxLevel = 3) {
  const { n, N, units, cellUnits, peers, full } = topo;
  const val = new Int8Array(N);
  const cand = new Int32Array(N).fill(full);
  const used = new Set();
  let level = 0;
  let broken = false;

  const place = (c, d) => {
    const bit = 1 << (d - 1);
    val[c] = d;
    cand[c] = 0;
    for (const p of peers[c]) cand[p] &= ~bit;
  };
  for (let c = 0; c < N; c++) {
    const d = givens[c];
    if (!d) continue;
    if (val[c] || !(cand[c] & (1 << (d - 1)))) broken = true;
    else place(c, d);
  }
  if (broken) return { solved: false, level: 4, used: [], grid: Array.from(val) };

  const note = (id, lv) => {
    used.add(id);
    if (lv > level) level = lv;
    return true;
  };

  const nakedSingle = () => {
    let any = false;
    for (let c = 0; c < N; c++) {
      if (val[c] || pop(cand[c]) !== 1) continue;
      place(c, 32 - Math.clz32(cand[c]));
      any = true;
    }
    return any && note('naked-single', 1);
  };

  const hiddenSingle = () => {
    let any = false;
    for (const cells of units) {
      let placed = 0;
      for (const c of cells) if (val[c]) placed |= 1 << (val[c] - 1);
      for (let d = 1; d <= n; d++) {
        const bit = 1 << (d - 1);
        if (placed & bit) continue;
        let spot = -1;
        let count = 0;
        for (const c of cells) {
          if (!val[c] && cand[c] & bit) (count++, (spot = c));
        }
        if (count === 1) {
          place(spot, d);
          placed |= bit;
          any = true;
        }
      }
    }
    return any && note('hidden-single', 1);
  };

  const lockedCandidates = () => {
    let any = false;
    for (let a = 0; a < units.length; a++) {
      const cells = units[a];
      for (let d = 1; d <= n; d++) {
        const bit = 1 << (d - 1);
        const spots = cells.filter((c) => !val[c] && cand[c] & bit);
        if (spots.length < 2) continue;
        for (const b of cellUnits[spots[0]]) {
          if (b === a) continue;
          if (!spots.every((c) => cellUnits[c].includes(b))) continue;
          for (const c of units[b]) {
            if (!val[c] && cand[c] & bit && !cells.includes(c)) {
              cand[c] &= ~bit;
              any = true;
            }
          }
        }
      }
    }
    return any && note('locked-candidates', 2);
  };

  const nakedSubset = (k, id, lv) => () => {
    let any = false;
    for (const cells of units) {
      const open = cells.filter((c) => !val[c] && pop(cand[c]) >= 2 && pop(cand[c]) <= k);
      if (open.length < k) continue;
      for (const pick of combos(open, k)) {
        let union = 0;
        for (const c of pick) union |= cand[c];
        if (pop(union) !== k) continue;
        for (const c of cells) {
          if (!val[c] && !pick.includes(c) && cand[c] & union) {
            cand[c] &= ~union;
            any = true;
          }
        }
      }
    }
    return any && note(id, lv);
  };

  const hiddenSubset = (k, id, lv) => () => {
    let any = false;
    for (const cells of units) {
      let placed = 0;
      for (const c of cells) if (val[c]) placed |= 1 << (val[c] - 1);
      const spots = [];
      for (let d = 1; d <= n; d++) {
        if (placed & (1 << (d - 1))) continue;
        let m = 0;
        cells.forEach((c, i) => {
          if (!val[c] && cand[c] & (1 << (d - 1))) m |= 1 << i;
        });
        if (pop(m) >= 2 && pop(m) <= k) spots.push({ d, m });
      }
      if (spots.length < k) continue;
      for (const pick of combos(spots, k)) {
        let where = 0;
        let digits = 0;
        for (const s of pick) {
          where |= s.m;
          digits |= 1 << (s.d - 1);
        }
        if (pop(where) !== k) continue;
        cells.forEach((c, i) => {
          if (where & (1 << i) && cand[c] & ~digits) {
            cand[c] &= digits;
            any = true;
          }
        });
      }
    }
    return any && note(id, lv);
  };

  // A fish of size k (2 = X-Wing, 3 = Swordfish) on rows and columns. The units 0..n-1
  // are rows and n..2n-1 are columns. k lines hold the digit only in the same k crossing lines.
  const fish = (k, id) => () => {
    let any = false;
    for (let d = 1; d <= n; d++) {
      const bit = 1 << (d - 1);
      for (const [base, cross] of [[0, n], [n, 0]]) {
        const lines = [];
        for (let i = 0; i < n; i++) {
          let where = 0;
          units[base + i].forEach((c, j) => {
            if (!val[c] && cand[c] & bit) where |= 1 << j;
          });
          if (pop(where) >= 2 && pop(where) <= k) lines.push({ i, where });
        }
        for (const pick of combos(lines, k)) {
          let union = 0;
          for (const l of pick) union |= l.where;
          if (pop(union) !== k) continue;
          for (let j = 0; j < n; j++) {
            if (!(union & (1 << j))) continue;
            for (const c of units[cross + j]) {
              if (val[c] || !(cand[c] & bit)) continue;
              if (pick.some((l) => units[base + l.i].includes(c))) continue;
              cand[c] &= ~bit;
              any = true;
            }
          }
        }
      }
    }
    return any && note(id, 3);
  };

  // XY-Wing: a pivot with two candidates {a,b}, and two pincers that it sees, with {a,c} and {b,c}.
  // Any cell that sees both pincers cannot hold c.
  const xyWing = () => {
    let any = false;
    for (let p = 0; p < N; p++) {
      if (val[p] || pop(cand[p]) !== 2) continue;
      const pins = peers[p].filter((q) => !val[q] && pop(cand[q]) === 2 && pop(cand[q] & cand[p]) === 1);
      for (const [x, y] of combos(pins, 2)) {
        if (cand[x] === cand[y]) continue;
        const shared = cand[x] & cand[y];
        if (pop(shared) !== 1 || shared & cand[p]) continue;
        if (pop(cand[p] | cand[x] | cand[y]) !== 3) continue;
        for (const c of peers[x]) {
          if (c === y || c === p || val[c] || !(cand[c] & shared) || !peers[y].includes(c)) continue;
          cand[c] &= ~shared;
          any = true;
        }
      }
    }
    return any && note('xy-wing', 3);
  };

  const steps = [
    [1, nakedSingle],
    [1, hiddenSingle],
    [2, lockedCandidates],
    [2, nakedSubset(2, 'naked-pair', 2)],
    [2, hiddenSubset(2, 'hidden-pair', 2)],
    [3, nakedSubset(3, 'naked-triple', 3)],
    [3, hiddenSubset(3, 'hidden-triple', 3)],
    [3, fish(2, 'x-wing')],
    [3, xyWing],
    [3, nakedSubset(4, 'naked-quad', 3)],
    [3, hiddenSubset(4, 'hidden-quad', 3)],
    [3, fish(3, 'swordfish')],
  ];

  for (;;) {
    if (val.every(Boolean)) break;
    // A cell with no candidates left means the puzzle has no solution.
    let dead = false;
    for (let c = 0; c < N; c++) if (!val[c] && cand[c] === 0) dead = true;
    if (dead) return { solved: false, level: 4, used: [...used], grid: Array.from(val) };
    let moved = false;
    for (const [lv, step] of steps) {
      if (lv > maxLevel) break;
      if (step()) {
        moved = true;
        break;
      }
    }
    if (!moved) break;
  }
  const solved = val.every(Boolean);
  return { solved, level: solved ? Math.max(level, 1) : 4, used: [...used], grid: Array.from(val) };
}

/** The level of a puzzle, 1 to 4, and the techniques that the grading solver used. */
export function gradePuzzle(topo, givens) {
  const r = logicSolve(topo, givens, 3);
  return { level: r.level, name: LEVEL_NAMES[r.level], techniques: r.used };
}
