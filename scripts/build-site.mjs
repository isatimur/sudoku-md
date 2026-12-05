// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html          every example, in its own theme (print-ready)
//   site/shots/<theme>.jpg                 a puzzle page of that theme's own example, on A4
//   site/shots/<theme>-cover.jpg           its cover
//   site/shots/ex-<example>.jpg            a thumbnail of every example (its cover, or its first puzzle page)
//   site/shots/grid-<name>.jpg             one grid each of the kinds and numerals the site shows
//   site/shots/solutions.jpg               a solutions page
//   site/shots/preview.jpg                 the preview command: one book in three themes
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderBook, renderPreview } from '../skills/sudoku-md/scripts/lib/render.mjs';
import { makeBook } from '../skills/sudoku-md/scripts/lib/book.mjs';
import { validate } from '../skills/sudoku-md/scripts/lib/validate.mjs';
import { parseYaml } from '../skills/sudoku-md/scripts/lib/yaml.mjs';
import { langDir } from '../skills/sudoku-md/scripts/lib/text.mjs';
import { THEME_IDS } from '../skills/sudoku-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/sudoku-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(path.join(root, 'examples')).filter((f) => /\.ya?ml$/.test(f)).sort();
const docs = new Map();
const books = new Map();
const pages = [];
for (const file of files) {
  const name = file.replace(/\.ya?ml$/, '');
  const doc = parseYaml(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  docs.set(name, doc);
  books.set(name, makeBook(doc));
  const out = path.join(exDir, `${name}.html`);
  writeFileSync(out, renderBook(doc, { book: books.get(name) }));
  pages.push({ out, name });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 1200 }, deviceScaleFactor: 1.4 });
  const jpg = (name) => ({ path: path.join(shotDir, name), type: 'jpeg', quality: 84 });
  const tmpFile = path.join(exDir, '.shot.html');
  const open = async (doc, book, theme) => {
    writeFileSync(tmpFile, renderBook(doc, { theme, book }));
    await openCard(page, tmpFile);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${doc.title} in ${theme}: the page does not fit`);
  };

  // A thumbnail of every example: its cover, or its first puzzle page.
  for (const [name, doc] of docs) {
    await open(doc, books.get(name), doc.theme);
    const target = (await page.$('.page.cover')) || (await page.$('.page.puzzles'));
    await target.screenshot(jpg(`ex-${name}.jpg`));
    console.log(`shot site/shots/ex-${name}.jpg`);
  }

  // The real `preview` output: the same book in three themes side by side.
  {
    const name = 'corner-cafe';
    writeFileSync(tmpFile, renderPreview({ ...docs.get(name), cover: false }, { themes: ['gazette', 'zen', 'folio'], book: books.get(name) }));
    const wide = await browser.newPage({ viewport: { width: 1420, height: 640 }, deviceScaleFactor: 1.2 });
    await openCard(wide, tmpFile);
    await wide.screenshot(jpg('preview.jpg'));
    await wide.close();
    console.log('shot site/shots/preview.jpg');
  }

  // Each theme, on its own example, on A4: a cover and a puzzle page.
  for (const theme of THEME_IDS) {
    const name = [...docs.keys()].find((n) => docs.get(n).theme === theme && langDir(docs.get(n).lang) === 'ltr' && !docs.get(n).numerals && !docs.get(n).custom);
    const doc = { ...docs.get(name), paper: 'a4', cover: true };
    await open(doc, books.get(name), theme);
    await (await page.$('.page.cover')).screenshot(jpg(`${theme}-cover.jpg`));
    const wanted = theme === 'zen' ? await page.$('.page.s-jigsaw') : null;
    await (wanted || (await page.$('.page.puzzles'))).screenshot(jpg(`${theme}.jpg`));
    if (theme === 'gazette') {
      await (await page.$('.page.solutions')).screenshot(jpg('solutions.jpg'));
      console.log('shot site/shots/solutions.jpg');
    }
    console.log(`shot site/shots/${theme}.jpg and ${theme}-cover.jpg (${name})`);
  }

  // One grid each: killer, jigsaw, kids, expert, and the two numeral styles.
  const GRIDS = [
    ['killer', 'variety-night', '.slot.k-killer'],
    ['jigsaw', 'variety-night', '.slot.k-jigsaw'],
    ['kids', 'kids-pack', '.slot.k-kids6'],
    ['expert', 'expert-challenge', '.slot.k-expert'],
    ['arabic', 'arabic-page', '.slot.k-easy'],
    ['devanagari', 'devanagari-page', '.slot.k-easy'],
  ];
  for (const [shot, name, selector] of GRIDS) {
    const doc = docs.get(name);
    await open({ ...doc, per_page: 1, paper: 'a4' }, books.get(name), doc.theme);
    const el = await page.$(`.page.puzzles ${selector} .grid`);
    if (!el) throw new Error(`${name}: no ${selector}`);
    // The grid is the largest square inside the SVG box, at the top or in the middle.
    const clip = await el.evaluate((svg) => {
      const r = svg.getBoundingClientRect();
      const m = Math.min(r.width, r.height);
      const top = svg.getAttribute('preserveAspectRatio').includes('YMin') ? 0 : (r.height - m) / 2;
      return { x: r.left + scrollX + (r.width - m) / 2, y: r.top + scrollY + top, width: m, height: m };
    });
    await page.screenshot({ ...jpg(`grid-${shot}.jpg`), clip, fullPage: true });
    console.log(`shot site/shots/grid-${shot}.jpg`);
  }
  rmSync(tmpFile);
  await browser.close();
}
