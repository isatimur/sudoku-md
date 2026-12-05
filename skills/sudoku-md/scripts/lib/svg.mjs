// Draw a puzzle as an inline SVG. One cell is 10 units, so strokes and type scale with the grid.
// Themes style the classes: .cell .thin .box .cage .g (a clue) .f (a filled-in digit) .sum.

import { esc } from './text.mjs';
import { num } from './numerals.mjs';

const U = 10;
const PAD = 1.2;
const INSET = 0.115; // killer cage outline, in cells, measured in from the cell edge

const f = (x) => String(Math.round(x * 100) / 100);

/** Thin lines between every pair of cells. */
function thinPath(n) {
  let d = '';
  for (let i = 1; i < n; i++) d += `M${i * U} 0V${n * U}M0 ${i * U}H${n * U}`;
  return d;
}

/** Heavy lines where two regions meet, and around the whole grid. */
function boxPath(n, regions) {
  const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? -1 : regions[r * n + c]);
  let d = '';
  for (let c = 0; c <= n; c++) {
    let start = -1;
    for (let r = 0; r <= n; r++) {
      const edge = r < n && at(r, c - 1) !== at(r, c);
      if (edge && start === -1) start = r;
      if (!edge && start !== -1) {
        d += `M${c * U} ${start * U}V${r * U}`;
        start = -1;
      }
    }
  }
  for (let r = 0; r <= n; r++) {
    let start = -1;
    for (let c = 0; c <= n; c++) {
      const edge = c < n && at(r - 1, c) !== at(r, c);
      if (edge && start === -1) start = c;
      if (!edge && start !== -1) {
        d += `M${start * U} ${r * U}H${c * U}`;
        start = -1;
      }
    }
  }
  return d;
}

/**
 * The dashed outline of a killer cage, pulled in from the cell edges.
 * Walk the boundary with the cage on the right-hand side, then move each corner
 * inward by the inset along both of its edges.
 */
function cagePath(cells, n) {
  const set = new Set(cells);
  const has = (r, c) => r >= 0 && c >= 0 && r < n && c < n && set.has(r * n + c);
  const out = new Map();
  const add = (x, y, dx, dy) => {
    const key = `${x},${y}`;
    if (!out.has(key)) out.set(key, []);
    out.get(key).push({ x: x + dx, y: y + dy, dx, dy, used: false });
  };
  for (const i of cells) {
    const r = Math.floor(i / n);
    const c = i % n;
    if (!has(r - 1, c)) add(c, r, 1, 0);
    if (!has(r, c + 1)) add(c + 1, r, 0, 1);
    if (!has(r + 1, c)) add(c + 1, r + 1, -1, 0);
    if (!has(r, c - 1)) add(c, r + 1, 0, -1);
  }
  let d = '';
  for (const list of out.values()) {
    for (const first of list) {
      if (first.used) continue;
      const loop = [];
      let edge = first;
      while (edge) {
        edge.used = true;
        loop.push(edge);
        edge = (out.get(`${edge.x},${edge.y}`) || []).find((e) => !e.used);
      }
      if (loop.length < 4) continue;
      const pts = [];
      for (let k = 0; k < loop.length; k++) {
        const a = loop[(k + loop.length - 1) % loop.length]; // edge arriving at this vertex
        const b = loop[k]; // edge leaving it
        const [sx, sy] = [b.x - b.dx, b.y - b.dy];
        const n1 = [-a.dy, a.dx];
        const n2 = [-b.dy, b.dx];
        const turn = a.dx !== b.dx || a.dy !== b.dy;
        const ox = turn ? n1[0] + n2[0] : n1[0];
        const oy = turn ? n1[1] + n2[1] : n1[1];
        if (turn || loop.length < 5) pts.push([(sx + ox * INSET) * U, (sy + oy * INSET) * U]);
      }
      d += `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
    }
  }
  return d;
}

/**
 * Build the SVG for one puzzle.
 *   mode 'puzzle'    clues only
 *   mode 'solution'  clues as .g, every other digit as .f
 *   mode 'art'       clues only, no caption role (used on covers)
 */
export function gridSvg(puzzle, { numerals = 'latin', mode = 'puzzle', label = '' } = {}) {
  const { n, regions, givens, solution, cages, kind } = puzzle;
  const size = n * U;
  const jig = kind === 'jigsaw';
  const killer = kind === 'killer';
  const parts = [];

  const cells = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const given = givens[i];
    if (!jig && !given) continue;
    const cls = ['cell', jig ? `rg rg${regions[i]}` : '', given ? `dv d${given}` : ''].filter(Boolean).join(' ');
    cells.push(`<rect class="${cls}" x="${c * U}" y="${r * U}" width="${U}" height="${U}"/>`);
  }
  if (cells.length) parts.push(`<g class="cells">${cells.join('')}</g>`);
  parts.push(`<path class="thin" d="${thinPath(n)}"/>`);
  if (cages) parts.push(`<g class="cages">${cages.map((cg) => `<path class="cage" d="${cagePath(cg.cells, n)}"/>`).join('')}</g>`);
  parts.push(`<path class="box" d="${boxPath(n, regions)}"/>`);

  const digits = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const given = givens[i];
    const d = mode === 'solution' ? solution[i] : given;
    if (!d) continue;
    // Killer cells keep their digit low and right, clear of the cage sum.
    const x = c * U + U / 2 + (killer ? 0.9 : 0);
    const y = r * U + U / 2 + (killer ? 1.1 : 0);
    digits.push(`<text class="${given ? 'g' : 'f'} d${d}" x="${f(x)}" y="${f(y)}" dy=".36em" text-anchor="middle">${num(d, numerals)}</text>`);
  }
  if (digits.length) parts.push(`<g class="digits">${digits.join('')}</g>`);

  if (cages) {
    const sums = cages.map((cg) => {
      const top = cg.cells[0];
      const r = Math.floor(top / n);
      const c = top % n;
      return `<text class="sum" x="${f(c * U + INSET * U + 0.55)}" y="${f(r * U + INSET * U + 0.55)}" dy=".8em">${num(cg.sum, numerals)}</text>`;
    });
    parts.push(`<g class="sums">${sums.join('')}</g>`);
  }

  const role = mode === 'art' ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label)}"`;
  const box = f(size + 2 * PAD);
  return `<svg class="grid n${n} k-${kind}" viewBox="${-PAD} ${-PAD} ${box} ${box}" preserveAspectRatio="${mode === 'art' ? 'xMidYMid' : 'xMidYMin'} meet" ${role} data-n="${n}">${parts.join('')}</svg>`;
}
