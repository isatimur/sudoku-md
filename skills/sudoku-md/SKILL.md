---
name: sudoku-md
description: Make a printable book of sudoku and logic puzzles with a solutions section, as one HTML file the user prints or saves as PDF. Use when the user wants sudoku puzzles, a puzzle booklet, a puzzle page for a café, a newsletter, a class or a trip, kids' sudoku, killer or jigsaw sudoku, an expert challenge, or wants to check that a sudoku they typed in has exactly one solution. Four levels, A4, A5 and US Letter, five themes.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/sudoku-md/
  repository: https://github.com/isatimur/sudoku-md
---

# sudoku-md

Turn the user's request into a book of puzzles: how many of each kind, the look, and the paper. The engine makes the puzzles from a seed, proves that each has exactly one solution, grades the level by the techniques a solver needs, lays out the pages, and prints the solutions at the back. The output is one HTML file. The user opens it and prints it, or saves it as PDF.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/sudoku-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/sudoku-md.mjs" help`. Keep the quotes. In a clone of the repository, `node cli/sudoku-md.mjs` runs the same engine. Without a clone, `npx github:isatimur/sudoku-md help` works too.

Below, `ENGINE` stands for the full path to `scripts/sudoku-md.mjs`.

## Rules

- **Never invent puzzles by hand.** The engine makes every puzzle. Do not type a grid yourself, because a hand-made grid may have two solutions.
- **Keep the user's puzzles.** When the user gives a puzzle, put it in `custom` as they wrote it. Run `validate`. If it has no solution or more than one, tell the user which cell to fix. Do not change a clue yourself.
- **Keep the user's files.** Do not overwrite or delete their notes or YAML.
- Write the labels in the user's language. Set `lang`. For a language other than English, also write `labels` (see [references/schema.md](references/schema.md)).
- Do not claim a level the engine did not make. `easy` needs singles only. `expert` needs more than the hard techniques.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet: the title, how many puzzles of each kind (easy, medium, hard, expert, kids4, kids6, killer, jigsaw), and who the book is for. Offer, do not demand: a cover, the paper (A4, A5 or US Letter), puzzles per page (1, 2, 4 or 6), a name-and-date footer, other digits (Arabic-Indic, Persian, Devanagari or kanji), and puzzles they typed in.

If the user says "no questions", take the defaults: theme chosen from the audience, paper `a4`, `per_page: 2`, no cover, solutions at the back, a seed from the title. With no counts, ask for none and use two of each level. Say which defaults you took.

### 2. Write the YAML

Write `book.yaml` next to the user's notes. Every field is in [references/schema.md](references/schema.md).

```yaml
title: Pocket Puzzles for the Long Train
subtitle: Thirty-one stops, one booklet
theme: folio
paper: a5
per_page: 2
cover: true
counts:
  easy: 2
  medium: 2
  killer: 1
  jigsaw: 1
```

Use `mix: true` to fill each page with puzzles of all kinds. For kids, use `kids4` and `kids6` with the `playground` theme. Quote any text that holds a colon or starts with a symbol.

### 3. Validate

```bash
node "ENGINE" validate book.yaml
```

Fix every error and run it again. To check one puzzle on its own: `node "ENGINE" validate --puzzle "53..7....6..195..."` (81 characters, `.` for a blank).

### 4. Show the themes

Skip this step when the user named a theme. Otherwise choose three themes that fit the audience and render the first page of each side by side. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview book.yaml --themes gazette,zen,folio --out book-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows. Ask the user to pick one.

### 5. Render and open

```bash
node "ENGINE" render book.yaml --theme folio --paper a5 --out book.html
```

Open `book.html`. The pages run in this order: cover (if set), puzzles, solutions. To print: margins "None", "Background graphics" on, scale 100%. To print the puzzles without the solutions, print only the first pages. `solutions: false` leaves them out.

For different puzzles from the same file, add `--seed 2` (any number or word). The same seed always gives the same puzzles.

`node "ENGINE" pdf book.html --out book.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser.

## Report back

Tell the user the output path, how many puzzles and pages, the theme, the paper, and any warnings. Say where the solutions start. Keep it short.

## Troubleshooting

- **A puzzle seems too easy or too hard.** The level comes from the techniques the grader needs. Try another `--seed`, or move puzzles to the next level.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts.
- **The arcade theme prints dark.** It uses a lot of ink. Offer `gazette` for many copies.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.
- **A hand-entered puzzle is rejected.** Read the message. It names the repeated digit, or the cell that has two possible answers. Add a clue there.
