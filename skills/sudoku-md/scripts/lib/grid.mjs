// Grid shapes. A shape is the size n and a region id for every cell.
// A topology adds the units (rows, columns, regions) and the peers of each cell.
// Digits are 1..n. In bit masks, digit d is bit d-1.

import { shuffle } from './rng.mjs';

/** Box layout for a size: 4 -> 2x2 boxes, 6 -> 2 rows by 3 columns, 9 -> 3x3. */
export function boxRegions(n) {
  const [bh, bw] = n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3];
  const regions = new Array(n * n);
  const perRow = n / bw;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) regions[r * n + c] = Math.floor(r / bh) * perRow + Math.floor(c / bw);
  return regions;
}

/** Sizes the engine supports. */
export const SIZES = [4, 6, 9];

const cache = new Map();

/** Units and peers for a shape. Units 0..n-1 are rows, n..2n-1 columns, 2n..3n-1 regions. */
export function topology(n, regions) {
  const key = `${n}:${regions.join('')}`;
  if (cache.has(key)) return cache.get(key);
  const N = n * n;
  const units = Array.from({ length: 3 * n }, () => []);
  const cellUnits = new Array(N);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      const us = [r, n + c, 2 * n + regions[i]];
      cellUnits[i] = us;
      for (const u of us) units[u].push(i);
    }
  }
  const peers = cellUnits.map((us, i) => {
    const set = new Set();
    for (const u of us) for (const j of units[u]) if (j !== i) set.add(j);
    return [...set];
  });
  const topo = { n, N, regions, units, cellUnits, peers, full: (1 << n) - 1 };
  if (cache.size > 64) cache.clear();
  cache.set(key, topo);
  return topo;
}

/** Number of set bits. */
const POP = new Uint8Array(1 << 9);
for (let i = 1; i < POP.length; i++) POP[i] = POP[i >> 1] + (i & 1);
export const pop = (mask) => POP[mask];

/** The digits (1..n) in a mask, lowest first. */
export function digitsOf(mask) {
  const out = [];
  for (let d = 1; mask; d++, mask >>= 1) if (mask & 1) out.push(d);
  return out;
}

/** True when every region is one connected block of n cells. */
export function regionsValid(n, regions) {
  if (regions.length !== n * n) return false;
  for (let k = 0; k < n; k++) {
    const cells = [];
    regions.forEach((v, i) => v === k && cells.push(i));
    if (cells.length !== n) return false;
    const seen = new Set([cells[0]]);
    const stack = [cells[0]];
    while (stack.length) {
      const i = stack.pop();
      const r = Math.floor(i / n);
      const c = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const j = rr * n + cc;
        if (regions[j] === k && !seen.has(j)) {
          seen.add(j);
          stack.push(j);
        }
      }
    }
    if (seen.size !== n) return false;
  }
  return true;
}

const NEIGHBOURS = (n, i) => {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
};
export const neighbours = NEIGHBOURS;

/** True when the cells stay one connected block (cells is a Set of indexes). */
function connected(n, cells) {
  const first = cells.values().next().value;
  if (first === undefined) return true;
  const seen = new Set([first]);
  const stack = [first];
  while (stack.length) {
    const i = stack.pop();
    for (const j of NEIGHBOURS(n, i)) if (cells.has(j) && !seen.has(j)) (seen.add(j), stack.push(j));
  }
  return seen.size === cells.size;
}

/**
 * A random jigsaw layout: start from the 3x3 boxes, then trade border cells between
 * neighbouring regions. Every trade keeps both regions connected and at n cells.
 */
export function jigsawRegions(n, rng, trades = 1400) {
  const regions = boxRegions(n);
  const sets = Array.from({ length: n }, (_, k) => new Set(regions.flatMap((v, i) => (v === k ? [i] : []))));
  for (let t = 0; t < trades; t++) {
    const a = Math.floor(rng() * n * n);
    const A = regions[a];
    const touching = NEIGHBOURS(n, a).map((j) => regions[j]).filter((B) => B !== A);
    if (!touching.length) continue;
    const B = touching[Math.floor(rng() * touching.length)];
    // Move cell a from A to B, then move a different border cell b from B to A.
    sets[A].delete(a);
    sets[B].add(a);
    const back = [...sets[B]].filter((b) => b !== a && NEIGHBOURS(n, b).some((j) => sets[A].has(j)));
    let done = false;
    if (connected(n, sets[A]) && back.length) {
      const order = shuffle(rng, back);
      for (const b of order) {
        sets[B].delete(b);
        sets[A].add(b);
        if (connected(n, sets[B]) && connected(n, sets[A])) {
          regions[a] = B;
          regions[b] = A;
          done = true;
          break;
        }
        sets[A].delete(b);
        sets[B].add(b);
      }
    }
    if (!done) {
      sets[B].delete(a);
      sets[A].add(a);
    }
  }
  return regions;
}
