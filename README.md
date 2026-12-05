# sudoku-md

[![CI](https://github.com/isatimur/sudoku-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/sudoku-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/sudoku-md)](https://github.com/isatimur/sudoku-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-0b1533)](https://isatimur.github.io/sudoku-md/)

Print a book of sudoku and logic puzzles, with solutions, from one small file.

![One puzzle page in three themes, side by side: gazette, zen and folio](site/shots/preview.jpg)

sudoku-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/sudoku-md/

## What it does

- Makes puzzles from a seed. Every puzzle has exactly one solution.
- Grades classic 9×9 puzzles by the tricks a solver needs: easy, medium, hard and expert.
- Also makes kids' 4×4 and 6×6 grids, killer sudoku and jigsaw sudoku.
- Checks puzzles you type in by hand, and tells you which cell to fix.
- Prints puzzle pages (1, 2, 4 or 6 to a page), a solutions section and an optional cover, on A4, A5 or US Letter.
- Has five themes, and Latin, Arabic-Indic, Persian, Devanagari or kanji digits. Right-to-left pages work.
- Escapes all user text. Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/sudoku-md
/plugin install sudoku-md@sudoku-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/sudoku-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/sudoku-md render book.yaml --out book.html
```

## Ask your agent

> Make me a train booklet: four easy, four medium and two killer puzzles. A5, with a cover.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small YAML file next to your notes.
3. Validate it and fix every problem it finds.
4. Show your book in several themes, so you can pick one.
5. Render the book and open it for you to print.

## The file

```yaml
title: Marlow Street Café
theme: gazette
paper: a4
per_page: 4
mix: true
counts:
  easy: 1
  medium: 1
  hard: 1
  expert: 1
```

Every field is in [skills/sudoku-md/references/schema.md](skills/sudoku-md/references/schema.md) and [schema/sudoku-md.schema.json](schema/sudoku-md.schema.json). The examples in [examples/](examples/) are fictional.

## Themes

| | | |
| --- | --- | --- |
| ![gazette](site/shots/gazette.jpg) **gazette**: newspaper puzzle page | ![zen](site/shots/zen.jpg) **zen**: Japanese minimal | ![playground](site/shots/playground.jpg) **playground**: kids' colour book |
| ![folio](site/shots/folio.jpg) **folio**: coffee-table book | ![arcade](site/shots/arcade.jpg) **arcade**: retro arcade | |

More in [skills/sudoku-md/references/themes.md](skills/sudoku-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/sudoku-md.mjs <command>`. Without a clone, use `npx github:isatimur/sudoku-md <command>`.

```text
sudoku-md validate <book.yaml>
sudoku-md validate --puzzle "<81 digits, . for blank>"
sudoku-md render   <book.yaml> [--theme gazette|zen|playground|folio|arcade] [--paper a4|a5|letter] [--seed 7] [--out book.html]
sudoku-md preview  <book.yaml> [--themes a,b,c] [--out previews.html]
sudoku-md pdf      <book.html> [--out book.pdf]    # only when Playwright is installed
sudoku-md themes
```

Open the HTML in a browser and print with margins "None" and "Background graphics" on.

## Develop

```bash
npm test             # engine, puzzle, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints to the exact page count (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
