// Make puzzles. Every puzzle comes from a seed, so the same file always gives the same book.
//
// Classic, kids and jigsaw puzzles: fill a grid, then take clues away in mirrored pairs.
// After each removal the grading solver must still finish the puzzle at the target level.
// A puzzle that the solver finishes has exactly one solution, so no separate check is needed
// below "expert". For expert puzzles the search solver proves uniqueness instead, and the
// grading solver must get stuck.
//
// Killer puzzles: fill a grid, cut it into cages, then add the fewest bonus clues that
// leave one solution.

import { boxRegions, topology, jigsawRegions, regionsValid, neighbours } from './grid.mjs';
import { solve, fillGrid } from './solver.mjs';
import { logicSolve, LEVEL_NAMES } from './logic.mjs';
import { makeRng, hashSeed, shuffle } from './rng.mjs';

export const LEVELS = ['easy', 'medium', 'hard', 'expert'];
export const KINDS = ['easy', 'medium', 'hard', 'expert', 'kids4', 'kids6', 'killer', 'jigsaw'];

// For each kind: grid size, target level, the most clues a finished puzzle may hold.
const SPEC = {
  easy: { n: 9, level: 1, cap: 40 },
  medium: { n: 9, level: 2, cap: 34 },
  hard: { n: 9, level: 3, cap: 30 },
  expert: { n: 9, level: 4, cap: 0 },
  kids4: { n: 4, level: 1, cap: 9 },
  kids6: { n: 6, level: 1, cap: 20 },
  jigsaw: { n: 9, level: 1, cap: 36 },
};

/** Remove clues in mirrored pairs while the grading solver still finishes the puzzle. */
function carve(topo, solution, spec, rng) {
  const { N } = topo;
  const givens = solution.slice();
  const order = shuffle(rng, Array.from({ length: Math.ceil(N / 2) }, (_, i) => i));
  let clues = N;
  let level = 0;
  const gate = Math.min(spec.level, 3);
  for (const i of order) {
    if (spec.level !== 4 && level === spec.level && clues <= spec.cap) break;
    const pair = i === N - 1 - i ? [i] : [i, N - 1 - i];
    const saved = pair.map((c) => givens[c]);
    for (const c of pair) givens[c] = 0;
    let ok;
    let lv = 0;
    if (spec.level === 4) {
      ok = solve(topo, givens, { limit: 2, maxNodes: 20000 }).count === 1;
    } else {
      const r = logicSolve(topo, givens, gate);
      ok = r.solved;
      lv = r.level;
    }
    if (ok) {
      clues -= pair.length;
      level = lv;
    } else {
      pair.forEach((c, k) => (givens[c] = saved[k]));
    }
  }
  return { givens, clues };
}

/**
 * Hard puzzles sit in a narrow band: too hard for levels 1 and 2, but finished by level 3.
 * Carving at level 3 rarely lands there. So carve to the minimum, then give clues back
 * in mirrored pairs until the level 3 solver can finish.
 */
function carveHard(topo, solution, spec, rng) {
  const { N } = topo;
  const { givens } = carve(topo, solution, { ...spec, level: 4 }, rng);
  const empty = shuffle(rng, Array.from({ length: Math.ceil(N / 2) }, (_, i) => i).filter((i) => !givens[i] || !givens[N - 1 - i]));
  for (const i of empty) {
    const pair = i === N - 1 - i ? [i] : [i, N - 1 - i];
    const before = pair.map((c) => givens[c]);
    for (const c of pair) givens[c] = solution[c];
    const r = logicSolve(topo, givens, 3);
    if (!r.solved) continue;
    if (r.level === 3) break;
    // Solved too easily: leave this clue out and try another.
    pair.forEach((c, k) => (givens[c] = before[k]));
  }
  return { givens, clues: givens.filter(Boolean).length };
}

/** One classic-style puzzle: a size, a layout and a target level. */
function plain(kind, spec, seed, index) {
  const attempts = 200;
  let fallback = null;
  for (let a = 0; a < attempts; a++) {
    const rng = makeRng(hashSeed(`${seed}|${kind}|${index}|${a}`));
    const regions = kind === 'jigsaw' ? jigsawRegions(spec.n, rng) : boxRegions(spec.n);
    if (kind === 'jigsaw' && !regionsValid(spec.n, regions)) continue;
    const topo = topology(spec.n, regions);
    const solution = fillGrid(topo, rng);
    if (!solution) continue;
    const { givens, clues } = (spec.level === 3 ? carveHard : carve)(topo, solution, spec, rng);
    const graded = logicSolve(topo, givens, 3);
    const level = spec.level === 4 ? (graded.solved ? graded.level : 4) : graded.level;
    const tooFull = spec.level === 3 && clues > spec.cap + 4;
    if (!tooFull && (spec.level === 4 ? level === 4 : level === spec.level)) {
      return { kind, n: spec.n, regions, givens, solution, clues, level: LEVEL_NAMES[level], techniques: graded.used };
    }
    fallback = fallback || { kind, n: spec.n, regions, givens, solution, clues, level: LEVEL_NAMES[level], techniques: graded.used };
  }
  // Rare. The kind still holds a valid, unique puzzle; its label names the level it really has.
  if (fallback) return fallback;
  throw new Error(`could not make a ${kind} puzzle from seed "${seed}"; try another seed`);
}

/** Cut a solved grid into cages of 2 to 5 cells with no repeated digit. */
function cutCages(solution, rng) {
  const n = 9;
  const N = n * n;
  const cageOf = new Array(N).fill(-1);
  const cages = [];
  const SIZES = [2, 2, 2, 3, 3, 3, 3, 4, 4, 5];
  for (const c of shuffle(rng, Array.from({ length: N }, (_, i) => i))) {
    if (cageOf[c] !== -1) continue;
    const want = SIZES[Math.floor(rng() * SIZES.length)];
    const cells = [c];
    const digits = new Set([solution[c]]);
    while (cells.length < want) {
      const open = [];
      for (const x of cells) {
        for (const y of neighbours(n, x)) if (cageOf[y] === -1 && !cells.includes(y) && !digits.has(solution[y])) open.push(y);
      }
      if (!open.length) break;
      const y = open[Math.floor(rng() * open.length)];
      cells.push(y);
      digits.add(solution[y]);
    }
    if (cells.length === 1) {
      // Join a neighbouring cage when the digit allows it.
      const hosts = neighbours(n, c)
        .map((y) => cageOf[y])
        .filter((k) => k !== -1 && cages[k].cells.length < 5 && !cages[k].cells.some((x) => solution[x] === solution[c]));
      if (hosts.length) {
        const k = hosts[Math.floor(rng() * hosts.length)];
        cages[k].cells.push(c);
        cageOf[c] = k;
        continue;
      }
    }
    const k = cages.length;
    cages.push({ cells });
    for (const x of cells) cageOf[x] = k;
  }
  for (const cg of cages) {
    cg.cells.sort((a, b) => a - b);
    cg.sum = cg.cells.reduce((s, x) => s + solution[x], 0);
  }
  return cages;
}

function killer(seed, index) {
  const topo = topology(9, boxRegions(9));
  const MAX_BONUS = 8;
  for (let a = 0; a < 60; a++) {
    const rng = makeRng(hashSeed(`${seed}|killer|${index}|${a}`));
    const solution = fillGrid(topo, rng);
    if (!solution) continue;
    const cages = cutCages(solution, rng);
    const givens = new Array(81).fill(0);
    let unique = false;
    for (let bonus = 0; bonus <= MAX_BONUS; bonus++) {
      const r = solve(topo, givens, { limit: 2, cages, maxNodes: 60000 });
      if (r.aborted) break;
      if (r.count === 1) {
        unique = true;
        break;
      }
      // Two solutions differ somewhere. Reveal one differing cell from the true grid.
      const [x, y] = r.solutions;
      const diff = [];
      for (let c = 0; c < 81; c++) if (x[c] !== y[c] && !givens[c]) diff.push(c);
      const c = diff[Math.floor(rng() * diff.length)];
      givens[c] = solution[c];
    }
    if (!unique) continue;
    return { kind: 'killer', n: 9, regions: boxRegions(9), givens, solution, cages, clues: givens.filter(Boolean).length, level: 'killer', techniques: [] };
  }
  throw new Error(`could not make a killer puzzle from seed "${seed}"; try another seed`);
}

/** Make one puzzle. kind is one of KINDS; index keeps puzzles of one kind apart. */
export function makePuzzle(kind, seed, index = 0) {
  if (kind === 'killer') return killer(seed, index);
  const spec = SPEC[kind];
  if (!spec) throw new Error(`unknown puzzle kind "${kind}"; use one of: ${KINDS.join(', ')}`);
  return plain(kind, spec, seed, index);
}
