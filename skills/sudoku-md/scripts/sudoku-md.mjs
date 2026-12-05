#!/usr/bin/env node
// sudoku-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderBook, renderPreview, layout } from './lib/render.mjs';
import { makeBook, inspectCustom, customList } from './lib/book.mjs';
import { parseYaml } from './lib/yaml.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `sudoku-md ${VERSION}: a book of sudoku and logic puzzles, with solutions, from one small file

Usage:
  sudoku-md validate <book.yaml|json>
  sudoku-md validate --puzzle <81 digits>     check one hand-entered puzzle (use "." for blanks)
  sudoku-md render   <book.yaml|json> [--theme <id>] [--paper a4|a5|letter] [--seed <n>] [--out book.html]
  sudoku-md preview  <book.yaml|json> [--themes a,b,c] [--paper a4|a5|letter] [--seed <n>] [--out previews.html]
  sudoku-md pdf      <book.html> [--out book.pdf]      (needs Playwright)
  sudoku-md themes
  sudoku-md help | --version

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Paper:  ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER})
Options:
  --seed <n>      Make a different book from the same file. The same seed always gives the same puzzles.
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Read a book file. .json is JSON, .yaml and .yml are YAML; anything else is tried as JSON, then YAML. */
function readDoc(file) {
  if (!file) throw new UsageError('Missing the book file (a .yaml or .json file).');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const ext = path.extname(file).toLowerCase();
  const asJson = () => {
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(`${file} is not valid JSON: ${e.message}`);
    }
  };
  const asYaml = () => {
    try {
      return parseYaml(text);
    } catch (e) {
      throw new Error(`${file} is not valid YAML: ${e.message}`);
    }
  };
  if (ext === '.json') return asJson();
  if (ext === '.yaml' || ext === '.yml') return asYaml();
  return /^\s*[{[]/.test(text) ? asJson() : asYaml();
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: cafe.yaml -> cafe.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.(json|ya?ml)$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

/** A --seed flag replaces the seed in the file. */
function withSeed(doc, seed) {
  if (seed === undefined) return doc;
  if (seed === true || String(seed).trim() === '') throw new UsageError('--seed needs a number or a word');
  return { ...doc, seed: /^-?\d+$/.test(String(seed)) && String(seed).length < 10 ? Number(seed) : String(seed) };
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      if (args.puzzle !== undefined) {
        if (args.puzzle === true) throw new UsageError('--puzzle needs the puzzle text, for example --puzzle "53..7...."');
        const r = inspectCustom(String(args.puzzle).replace(/[\s|+]/g, ''));
        if (r.error) throw new Error(r.error.replace(/^custom puzzle 1/, 'the puzzle'));
        process.stdout.write(`ok: the puzzle has exactly one solution (${r.puzzle.n} by ${r.puzzle.n}, ${r.puzzle.clues} clues, level ${r.puzzle.level})\n`);
        return;
      }
      const doc = checked(file);
      const n = Object.values(doc.counts || {}).reduce((a, b) => a + b, 0) + customList(doc).length;
      process.stdout.write(`ok: ${file} is valid${n ? ` (${n} puzzle${n === 1 ? '' : 's'} asked for)` : ''}\n`);
      return;
    }
    case 'render': {
      const doc = withSeed(checked(file), args.seed);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const paper = option(args.paper, PAPER_IDS, 'paper') || doc.paper || DEFAULT_PAPER;
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      const book = makeBook(doc);
      write(out, renderBook(doc, { theme, paper, webfonts, book }));
      const pages = layout(doc, book, paper).length;
      process.stdout.write(`wrote ${out}: ${book.total} puzzle${book.total === 1 ? '' : 's'} on ${pages} page${pages === 1 ? '' : 's'}, theme ${theme}, paper ${PAPERS[paper].label}\n`);
      return;
    }
    case 'preview': {
      const doc = withSeed(checked(file), args.seed);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS;
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, paper, webfonts, book: makeBook(doc) }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(11)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
