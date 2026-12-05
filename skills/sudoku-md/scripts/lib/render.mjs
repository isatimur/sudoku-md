// Render a book of puzzles to one self-contained HTML file.
// Pages are fixed in size, so print is exact: @page matches the paper, every grid scales to the
// room its slot leaves, and a small inline script checks that nothing spills out
// (data-fit="ok" on <html>) and that no cell prints too small (data-cell, in millimetres).

import { esc, langDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { gridSvg } from './svg.mjs';
import { num, roman, DEFAULT_NUMERALS } from './numerals.mjs';
import { labelsFor } from './book.mjs';

/** The smallest cell, in millimetres, that still reads well on paper: for a puzzle, and for a solution. */
export const MIN_CELL_MM = 6;
export const MIN_SOLUTION_CELL_MM = 4.5;
export const PER_PAGE = [1, 2, 4, 6];
export const DEFAULT_PER_PAGE = 2;

// Slots on a puzzle page: columns by rows.
const SHAPES = { 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3] };
/** Solutions per page: three columns of four on a full page, two of three on A5. */
const SOLUTION_SHAPES = { a4: [3, 4], letter: [3, 4], a5: [2, 3] };

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d8d3;min-height:100vh;display:flex;flex-direction:column;align-items:center;gap:28px;padding:32px 16px}
.book{display:contents}
.page{position:relative;flex:none;width:var(--w);height:var(--h);overflow:hidden;display:flex;flex-direction:column;
  font-size:calc(var(--k) * 10pt);overflow-wrap:anywhere;box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.18);
  padding:calc(var(--k) * var(--pt,16mm)) calc(var(--k) * var(--px,16mm)) calc(var(--k) * var(--pb,14mm))}
.run,.run-foot{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:1em;position:relative;z-index:1}
.run-book,.rule{min-width:0}
.run-book{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.slots{flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-template-rows:repeat(var(--rows),minmax(0,1fr));
  gap:calc(var(--k) * var(--gap-y,6mm)) calc(var(--k) * var(--gap-x,8mm));position:relative;z-index:1}
.slot{display:flex;flex-direction:column;min-width:0;min-height:0}
.cap{flex:none;display:flex;align-items:baseline;gap:.7em;white-space:nowrap}
.cap .no b{font-weight:inherit}
.cap .rn{display:none}
.cap .dots{display:inline-flex;gap:.25em;align-items:center}
.cap .dots i{display:block;width:.55em;height:.55em;border-radius:50%;border:1px solid currentColor;opacity:.4}
.cap .dots i.on{background:currentColor;opacity:1}
.gridbox{flex:1 1 0;min-height:0;min-width:0;position:relative}
.gridbox .grid{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible;direction:ltr}
.page.solutions{padding:calc(var(--k) * 12mm) calc(var(--k) * 11mm) calc(var(--k) * 10mm)}
.page.solutions .run{margin-bottom:calc(var(--k) * 5mm)}
.page.solutions .run-foot{margin-top:calc(var(--k) * 3mm)}
.cover{justify-content:flex-start}
.cover-art{position:relative;z-index:1}
.cover-art .grid{display:block;width:100%;height:100%;direction:ltr}
.grid .cell{fill:none}
.grid .thin{fill:none;stroke:var(--thin,#999);stroke-width:var(--thin-w,.14);stroke-linecap:square}
.grid .box{fill:none;stroke:var(--box,#000);stroke-width:var(--box-w,.6);stroke-linecap:square;stroke-linejoin:miter}
.grid .cage{fill:none;stroke:var(--cage,var(--box,#000));stroke-width:var(--cage-w,.2);stroke-dasharray:var(--cage-dash,.9 .75);stroke-linecap:butt}
.grid text{font-family:var(--digit-font,inherit);font-variant-numeric:lining-nums tabular-nums}
.grid .g{fill:var(--given,#000);font-size:var(--given-size,6px);font-weight:var(--given-weight,600)}
.grid .f{fill:var(--fill,#666);font-size:var(--fill-size,5.6px);font-weight:var(--fill-weight,400)}
.grid .sum{fill:var(--sum,var(--given,#000));font-size:var(--sum-size,2.7px);font-weight:var(--sum-weight,600);font-family:var(--sum-font,var(--digit-font,inherit))}
.grid.k-killer .g,.grid.k-killer .f{font-size:calc(var(--given-size,6px) * .86)}
.grid .rg{fill:var(--rg-c);fill-opacity:var(--rg-a,.16)}
.grid .rg0{--rg-c:hsl(8 78% 58%)}.grid .rg1{--rg-c:hsl(38 90% 52%)}.grid .rg2{--rg-c:hsl(62 70% 46%)}
.grid .rg3{--rg-c:hsl(130 55% 42%)}.grid .rg4{--rg-c:hsl(172 66% 40%)}.grid .rg5{--rg-c:hsl(200 78% 50%)}
.grid .rg6{--rg-c:hsl(228 70% 60%)}.grid .rg7{--rg-c:hsl(280 52% 58%)}.grid .rg8{--rg-c:hsl(330 70% 58%)}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview .pages{display:flex;gap:16px;zoom:var(--zoom,.5)}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
body.previews{flex-direction:row;flex-wrap:wrap;align-items:flex-start;justify-content:center;gap:40px}
@media print{
  html,body{width:var(--page-w);margin:0}
  body{background:none;padding:0;display:block;min-height:0}
  .page{box-shadow:none;break-after:page;page-break-after:always}
  .page:last-of-type{break-after:auto;page-break-after:auto}
}`;

// After layout: read each grid's real cell size, and flag any page whose content spills out.
// It runs again after web fonts load and before printing.
const FIT_SCRIPT = `(function(){var MINP=${MIN_CELL_MM},MINS=${MIN_SOLUTION_CELL_MM};function fit(){var bad=0,small=99;document.querySelectorAll('.page').forEach(function(p){var pr=p.getBoundingClientRect();var over=p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1;p.querySelectorAll('.slot,.run,.run-foot,.cover>*').forEach(function(e){var r=e.getBoundingClientRect();if(r.width&&(r.bottom>pr.bottom+1||r.right>pr.right+1||r.left<pr.left-1||r.top<pr.top-1))over=true;});var cell=99;p.querySelectorAll('.slots .grid').forEach(function(g){var r=g.getBoundingClientRect();var n=Number(g.getAttribute('data-n'));var box=Math.min(r.width,r.height)*(n*10)/(n*10+2.4);cell=Math.min(cell,box/n*25.4/96);});if(cell<99)p.setAttribute('data-cell',cell.toFixed(2));if(cell<small)small=cell;if(over||cell<(p.classList.contains('solutions')?MINS:MINP))bad++;});document.documentElement.setAttribute('data-cell',small<99?small.toFixed(2):'0');document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

// Scripts beyond Latin need a font of their own, and letter spacing breaks Arabic joins and
// Devanagari conjuncts. When the user's text holds one of these scripts (or the page is right to
// left), the page text drops its letter spacing and capitals, and takes a Noto font for the script.
const SCRIPTS = [
  { re: /\p{Script=Arabic}/u, font: 'Noto+Naskh+Arabic:wght@500;700', css: '"Noto Naskh Arabic","Geeza Pro"' },
  { re: /\p{Script=Hebrew}/u, font: 'Noto+Sans+Hebrew:wght@500;700', css: '"Noto Sans Hebrew","Arial Hebrew"' },
  { re: /\p{Script=Devanagari}/u, font: 'Noto+Sans+Devanagari:wght@400;600;700', css: '"Noto Sans Devanagari","Kohinoor Devanagari","Devanagari Sangam MN"' },
  { re: /\p{Script=Thai}/u, font: 'Noto+Sans+Thai:wght@400;600;700', css: '"Noto Sans Thai","Thonburi"' },
  { re: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, font: 'Noto+Sans+JP:wght@400;500;700', css: '"Noto Sans JP","Hiragino Sans","Yu Gothic"' },
  { re: /\p{Script=Hangul}/u, font: 'Noto+Sans+KR:wght@400;500;700', css: '"Noto Sans KR","Apple SD Gothic Neo"' },
];

/** The scripts in the user's own text: the title, subtitle, footer and every label. */
function scriptsIn(doc) {
  const text = [doc.title, doc.subtitle, doc.footer, ...Object.values(doc.labels || {})].filter((t) => typeof t === 'string').join(' ');
  const found = SCRIPTS.filter((s) => s.re.test(text));
  if (langDir(doc.lang) === 'rtl' && !found.some((s) => /Arabic|Hebrew/.test(s.re.source))) found.push(SCRIPTS[0], SCRIPTS[1]);
  return found;
}

function intlCss(doc) {
  const found = scriptsIn(doc);
  if (!found.length) return '';
  const stack = [...found.map((s) => s.css), 'Arial', 'sans-serif'].join(',');
  return `
.book .page :is(.run,.run-book,.run-sec,.cap,.cap .lv,.cap .no-w,.rule,.cover-title,.cover-sub,.cover-meta,.cover-foot,.cover-note){font-family:${stack};letter-spacing:0;text-transform:none;font-style:normal;font-variant:normal;word-spacing:0}
.book .page :is(.cover-title){line-height:1.3}`;
}

// Other digit styles need fonts too.
const NUMERAL_FONTS = {
  'arabic-indic': ['Noto+Sans+Arabic:wght@400;600;700'],
  persian: ['Noto+Sans+Arabic:wght@400;600;700'],
  devanagari: ['Noto+Sans+Devanagari:wght@400;600;700'],
  kanji: ['Noto+Sans+JP:wght@400;500;700'],
};
const NUMERAL_CSS = {
  'arabic-indic': '"Noto Sans Arabic","Geeza Pro"',
  persian: '"Noto Sans Arabic","Geeza Pro"',
  devanagari: '"Noto Sans Devanagari","Kohinoor Devanagari","Devanagari Sangam MN"',
  kanji: '"Noto Sans JP","Hiragino Sans","Yu Gothic"',
};

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

function fontLink(themes, doc) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []).concat(scriptsIn(doc).map((s) => s.font), NUMERAL_FONTS[doc.numerals] || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** The rule line for a section. Digits follow the chosen numerals. */
function ruleFor(kind, labels, numerals) {
  const key = ['kids4', 'kids6', 'killer', 'jigsaw'].includes(kind) ? `rule_${kind}` : 'rule_classic';
  return num(labels[key], numerals);
}

/** The list of pages for a book, in order. Used by render and by the print check. */
export function layout(doc, book, paperId = doc.paper || DEFAULT_PAPER) {
  const perPage = Number(doc.per_page) || DEFAULT_PER_PAGE;
  const pages = [];
  if (doc.cover === true) pages.push({ type: 'cover' });
  // Each kind starts a new page, unless the document sets mix: true. A mixed book fills every page.
  const runs = doc.mix === true ? [book.sections.flatMap((s) => s.puzzles)] : book.sections.map((s) => s.puzzles);
  for (const run of runs) {
    for (let i = 0; i < run.length; i += perPage) {
      const items = run.slice(i, i + perPage);
      pages.push({ type: 'puzzles', kinds: [...new Set(items.map((p) => p.kind))], items });
    }
  }
  if (doc.solutions !== false) {
    const [c, r] = SOLUTION_SHAPES[paperId] || SOLUTION_SHAPES.a4;
    const all = book.sections.flatMap((s) => s.puzzles);
    for (let i = 0; i < all.length; i += c * r) pages.push({ type: 'solutions', items: all.slice(i, i + c * r) });
  }
  return pages;
}

function caption(puzzle, labels, numerals) {
  const classic = ['easy', 'medium', 'hard', 'expert'].includes(puzzle.kind) || puzzle.kind === 'custom';
  const name = classic ? labels[puzzle.level] : labels[puzzle.kind];
  const level = ['easy', 'medium', 'hard', 'expert'].indexOf(puzzle.level) + 1;
  const dots = classic ? `<span class="dots" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i${i <= level ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
  return `<figcaption class="cap"><span class="no"><span class="no-w">${esc(labels.no)}</span> <b>${num(puzzle.no, numerals)}</b></span><span class="rn" aria-hidden="true">${roman(puzzle.no)}</span><span class="lv" dir="auto">${esc(name)}</span>${dots}</figcaption>`;
}

function slot(puzzle, labels, numerals, mode) {
  const name = puzzle.kind === 'custom' || ['easy', 'medium', 'hard', 'expert'].includes(puzzle.kind) ? labels[puzzle.level] : labels[puzzle.kind];
  const aria = `${labels.no} ${puzzle.no}, ${name}`;
  return `<figure class="slot k-${puzzle.kind}">${caption(puzzle, labels, numerals)}<div class="gridbox">${gridSvg(puzzle, { numerals, mode, label: aria })}</div></figure>`;
}

function pageHtml(page, ctx, index) {
  const { doc, labels, numerals, paper, book } = ctx;
  const pn = `<span class="pn">${num(index + 1, numerals)}</span>`;
  const title = `<span class="run-book" dir="auto">${esc(doc.title)}</span>`;
  if (page.type === 'cover') {
    const first = book.sections[0]?.puzzles[0];
    const kinds = book.sections.map((s) => labels[s.kind]);
    const solIndex = ctx.pages.findIndex((p) => p.type === 'solutions');
    const meta = [`${num(book.total, numerals)} ${esc(labels.puzzles)}`, ...kinds.map(esc)].join(' · ');
    const sol = doc.solutions !== false && solIndex >= 0 ? labels.solutions_page.replace('{n}', num(solIndex + 1, numerals)) : '';
    return `<section class="page cover">
<div class="cover-art">${first ? gridSvg(first, { numerals, mode: 'art' }) : ''}</div>
<div class="cover-text"><h1 class="cover-title" dir="auto">${esc(doc.title)}</h1>${doc.subtitle ? `<p class="cover-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''}
<p class="cover-meta" dir="auto">${meta}</p>${sol ? `<p class="cover-note" dir="auto">${esc(sol)}</p>` : ''}</div>
${doc.footer ? `<p class="cover-foot" dir="auto">${esc(doc.footer)}</p>` : ''}
</section>`;
  }
  if (page.type === 'puzzles') {
    const perPage = Number(doc.per_page) || DEFAULT_PER_PAGE;
    const [cols, rows] = SHAPES[perPage];
    const heading = page.kinds.length === 1 ? labels[page.kinds[0]] : labels.mixed;
    const rules = [...new Set(page.kinds.map((k) => ruleFor(k, labels, numerals)))].join(' ');
    return `<section class="page puzzles pp-${perPage} s-${page.kinds[0]}">
<header class="run">${title}<span class="run-sec" dir="auto">${esc(heading)}</span></header>
<div class="slots" style="--cols:${cols};--rows:${rows}">${page.items.map((p) => slot(p, labels, numerals, 'puzzle')).join('')}</div>
<footer class="run-foot"><span class="rule" dir="auto">${esc(rules)}</span>${pn}</footer>
</section>`;
  }
  const [cols, rows] = SOLUTION_SHAPES[paper.id] || SOLUTION_SHAPES.a4;
  return `<section class="page solutions">
<header class="run">${title}<span class="run-sec" dir="auto">${esc(labels.solutions)}</span></header>
<div class="slots sol" style="--cols:${cols};--rows:${rows}">${page.items.map((p) => slot(p, labels, numerals, 'solution')).join('')}</div>
<footer class="run-foot"><span class="rule" dir="auto">${esc(doc.footer || '')}</span>${pn}</footer>
</section>`;
}

function document_({ doc, themes, paper, body, webfonts, previews = false }) {
  const lang = doc.lang || 'en';
  const numerals = doc.numerals || DEFAULT_NUMERALS;
  const digitFont = NUMERAL_CSS[numerals];
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes, doc) : ''}
<style>
@page{size:${paper.w}mm ${paper.h}mm;margin:0}
:root{--page-w:${paper.w}mm;--page-h:${paper.h}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
${intlCss(doc)}
${digitFont ? `.book .grid text{font-family:${digitFont},sans-serif}` : ''}
</style>
</head>
<body${previews ? ' class="previews"' : ''}>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

function bookHtml(doc, theme, paper, book) {
  const labels = labelsFor(doc);
  const numerals = doc.numerals || DEFAULT_NUMERALS;
  const pages = layout(doc, book, paper.id);
  const k = (paper.w / 210).toFixed(4);
  const ctx = { doc, labels, numerals, paper, book, pages };
  const html = pages.map((p, i) => pageHtml(p, ctx, i)).join('\n');
  return { html: `<div class="book theme-${theme.id}" style="--w:${paper.w}mm;--h:${paper.h}mm;--k:${k}">\n${html}\n</div>`, pages };
}

/** Render a whole book. `book` is the result of makeBook(); pass it in to avoid making puzzles twice. */
export function renderBook(doc, { theme, paper, webfonts = true, book } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const p = { ...pickPaper(paper || doc.paper || DEFAULT_PAPER), id: paper || doc.paper || DEFAULT_PAPER };
  return document_({ doc, themes: [t], paper: p, body: bookHtml(doc, t, p, book).html, webfonts });
}

/** The same book in several themes, showing the cover and the first puzzle page of each. */
export function renderPreview(doc, { themes = THEME_IDS, paper, webfonts = true, book } = {}) {
  const list = themes.map(pickTheme);
  const id = paper || doc.paper || DEFAULT_PAPER;
  const p = { ...pickPaper(id), id };
  const body = list
    .map((t) => {
      const all = bookHtml(doc, t, p, book).html;
      // Keep the cover (if any) and the first puzzle page.
      const pages = all.match(/<section class="page[\s\S]*?<\/section>/g) || [];
      const keep = pages.filter((s) => s.startsWith('<section class="page cover"')).concat(pages.filter((s) => s.startsWith('<section class="page puzzles"') || s.startsWith('<section class="page puzzles ')).slice(0, 1));
      const style = all.match(/^<div class="book[^>]*>/)[0];
      return `<figure class="preview"><div class="pages">${style}\n${keep.join('\n')}\n</div></div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
    })
    .join('\n');
  return document_({ doc, themes: list, paper: p, body, webfonts, previews: true });
}
