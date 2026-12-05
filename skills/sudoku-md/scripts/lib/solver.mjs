// The solver. It counts solutions (so the engine can prove a puzzle has exactly one),
// fills empty grids at random, and understands killer cages.
// A search node picks the empty cell with the fewest candidates.

import { pop, digitsOf } from './grid.mjs';

// For a killer cage: every way to pick k different digits that add up to s, as bit masks.
// COMBOS[k][s] is a list of masks. Built once, for digits 1..9.
const COMBOS = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => []));
for (let mask = 1; mask < 512; mask++) {
  let k = 0;
  let s = 0;
  for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) (k++, (s += d));
  COMBOS[k][s].push(mask);
}

/** The digits a cage can still take: the union of the combos that avoid the used digits. */
function cageAllowed(left, sum, used) {
  if (left === 0) return 0;
  const list = COMBOS[left]?.[sum];
  if (!list) return 0;
  let out = 0;
  for (const m of list) if (!(m & used)) out |= m;
  return out;
}

/**
 * Search a puzzle.
 *  topo    from topology()
 *  givens  array of N numbers, 0 for an empty cell
 *  limit   stop after this many solutions (default 2: enough to prove uniqueness)
 *  cages   optional killer cages: [{ cells: [..], sum }]
 *  rng     optional: try digits in random order (used to fill an empty grid)
 *  maxNodes  give up after this many search nodes; the result says aborted
 * Returns { count, solutions, nodes, aborted }. solutions holds up to `limit` grids.
 */
export function solve(topo, givens, { limit = 2, cages = null, rng = null, maxNodes = Infinity } = {}) {
  const { N, units, cellUnits, full } = topo;
  const val = new Int8Array(N);
  const used = new Int32Array(units.length);
  const cageOf = new Int16Array(N).fill(-1);
  let cageUsed = null;
  let cageSum = null;
  let cageLeft = null;
  if (cages) {
    cageUsed = new Int32Array(cages.length);
    cageSum = new Int32Array(cages.length);
    cageLeft = new Int32Array(cages.length);
    cages.forEach((cg, k) => {
      cageSum[k] = cg.sum;
      cageLeft[k] = cg.cells.length;
      for (const c of cg.cells) cageOf[c] = k;
    });
  }
  const result = { count: 0, solutions: [], nodes: 0, aborted: false };

  const mask = (c) => {
    const us = cellUnits[c];
    let m = full & ~(used[us[0]] | used[us[1]] | used[us[2]]);
    if (cages && cageOf[c] !== -1) {
      const k = cageOf[c];
      m &= cageAllowed(cageLeft[k], cageSum[k], cageUsed[k]);
    }
    return m;
  };
  const put = (c, d) => {
    const bit = 1 << (d - 1);
    const us = cellUnits[c];
    val[c] = d;
    used[us[0]] |= bit;
    used[us[1]] |= bit;
    used[us[2]] |= bit;
    const k = cageOf[c];
    if (k !== -1) {
      cageUsed[k] |= bit;
      cageSum[k] -= d;
      cageLeft[k]--;
    }
  };
  const take = (c) => {
    const d = val[c];
    const bit = 1 << (d - 1);
    const us = cellUnits[c];
    val[c] = 0;
    used[us[0]] &= ~bit;
    used[us[1]] &= ~bit;
    used[us[2]] &= ~bit;
    const k = cageOf[c];
    if (k !== -1) {
      cageUsed[k] &= ~bit;
      cageSum[k] += d;
      cageLeft[k]++;
    }
  };

  // Place the givens. A clash means no solution.
  for (let c = 0; c < N; c++) {
    const d = givens[c];
    if (!d) continue;
    if (!(mask(c) & (1 << (d - 1)))) return result;
    put(c, d);
  }

  const search = () => {
    if (++result.nodes > maxNodes) {
      result.aborted = true;
      return;
    }
    let best = -1;
    let bestMask = 0;
    let bestCount = 99;
    for (let c = 0; c < N; c++) {
      if (val[c]) continue;
      const m = mask(c);
      const k = pop(m);
      if (k === 0) return;
      if (k < bestCount) {
        best = c;
        bestMask = m;
        bestCount = k;
        if (k === 1) break;
      }
    }
    if (best === -1) {
      result.count++;
      if (result.solutions.length < limit) result.solutions.push(Array.from(val));
      return;
    }
    let digits = digitsOf(bestMask);
    if (rng) {
      for (let i = digits.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [digits[i], digits[j]] = [digits[j], digits[i]];
      }
    }
    for (const d of digits) {
      put(best, d);
      search();
      take(best);
      if (result.count >= limit || result.aborted) return;
    }
  };
  search();
  return result;
}

/** A random full grid for the shape, or null when the search gives up. */
export function fillGrid(topo, rng, maxNodes = 200000) {
  const r = solve(topo, new Array(topo.N).fill(0), { limit: 1, rng, maxNodes });
  return r.solutions[0] || null;
}
