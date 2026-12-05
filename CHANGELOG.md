# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-05

First release.

### Added

- Agent skill `sudoku-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a YAML file, validates it, shows theme previews and renders the book.
- Seeded puzzle generator and solver, zero dependencies. Classic 9×9 puzzles in four levels, graded by the solving techniques they need. Kids' 4×4 and 6×6 grids, killer sudoku and jigsaw sudoku. Every puzzle has exactly one solution.
- Hand-entered puzzles in a `custom` list. `validate` checks that each has exactly one solution, and `validate --puzzle` checks a single one.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- Print-ready HTML: puzzle pages (1, 2, 4 or 6 per page), a solutions section and an optional cover, on A4, A5 and US Letter.
- Five themes: `gazette`, `zen`, `playground`, `folio` and `arcade`.
- Latin, Arabic-Indic, Persian, Devanagari and kanji digits. Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/sudoku-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/sudoku-md/releases/tag/v0.1.0
