// Prove the print layout: render every example in every theme on every paper (A4, A5 and US Letter),
// print each to PDF in Chromium, and require the exact page count, no content spilling off a page,
// and cells large enough to read (puzzles 6 mm, solutions 4.5 mm).
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderBook, MIN_CELL_MM, MIN_SOLUTION_CELL_MM } from '../skills/sudoku-md/scripts/lib/render.mjs';
import { makeBook } from '../skills/sudoku-md/scripts/lib/book.mjs';
import { validate } from '../skills/sudoku-md/scripts/lib/validate.mjs';
import { parseYaml } from '../skills/sudoku-md/scripts/lib/yaml.mjs';
import { PAPER_IDS } from '../skills/sudoku-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/sudoku-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

/** The page count a book must print to, worked out from the document alone (not from the renderer). */
function expectedPages(doc, book, paper) {
  const per = doc.per_page || 2;
  const sizes = book.sections.map((s) => s.puzzles.length);
  const total = sizes.reduce((a, b) => a + b, 0);
  let pages = doc.cover === true ? 1 : 0;
  pages += doc.mix === true ? Math.ceil(total / per) : sizes.reduce((sum, n) => sum + Math.ceil(n / per), 0);
  if (doc.solutions !== false) pages += Math.ceil(total / (paper === 'a5' ? 6 : 12));
  return pages;
}

const examples = readdirSync(path.join(root, 'examples')).filter((f) => /\.ya?ml$/.test(f)).sort();
if (!examples.length) throw new Error('no examples/*.yaml to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const doc = parseYaml(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const book = makeBook(doc);
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const name = `${file.replace(/\.ya?ml$/, '')}-${theme}-${paper}`;
      const html = path.join(outDir, `${name}.html`);
      writeFileSync(html, renderBook(doc, { theme, paper, book }));
      await openCard(page, html);
      await page.emulateMedia({ media: 'print' });
      const info = await page.evaluate(() => ({
        fit: document.documentElement.dataset.fit,
        dom: document.querySelectorAll('.page').length,
        cells: [...document.querySelectorAll('.page')].map((p) => ({ cell: Number(p.dataset.cell || 99), solutions: p.classList.contains('solutions') })),
      }));
      const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
      await page.emulateMedia({ media: 'screen' });
      const pages = countPdfPages(pdf);
      const want = expectedPages(doc, book, paper);
      const small = Math.min(...info.cells.map((c) => c.cell - (c.solutions ? MIN_SOLUTION_CELL_MM : MIN_CELL_MM)));
      const ok = pages === want && info.dom === want && info.fit === 'ok' && small >= 0;
      total++;
      if (!ok) failures++;
      const smallest = Math.min(...info.cells.map((c) => c.cell));
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages}/${want} pages, fit=${info.fit}, smallest cell ${smallest}mm`);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print to the exact page count with readable cells (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
