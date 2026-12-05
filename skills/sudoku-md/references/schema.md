# Book file

One book is one YAML or JSON object. The JSON Schema is in [../schema.json](../schema.json). YAML files may use plain text, quoted text, `[a, b]` lists, `- item` lists, a `|` block, and one level of nesting (`counts`, `labels`). Nothing else. A run of ten or more digits, or a number with a leading zero, stays text.

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 120 characters | The title of the book. It runs at the top of every page. |
| `subtitle` | no | text | 120 characters | A line under the title on the cover. |
| `footer` | no | text | 120 characters | One line on the cover and on every solutions page, such as `Name: ______`. |
| `counts` | no | object | 0 to 40 each, 120 in all | How many puzzles of each kind. See below. Default when `counts` and `custom` are both missing: `easy`, `medium`, `hard` and `expert`, 2 each. |
| `custom` | no | list of text, or one block | 60 puzzles | Hand-entered puzzles. See below. |
| `seed` | no | number or text | 80 characters | Repeats the same puzzles. Change it for another book. Default: the title. |
| `mix` | no | true or false | | `true` fills every page with puzzles from all kinds. Default `false`: each kind starts a new page. |
| `per_page` | no | `1`, `2`, `4` or `6` | | Puzzles on each page. Default `2`. |
| `cover` | no | true or false | | Add a cover page. Default `false`. |
| `solutions` | no | true or false | | Add the solutions pages at the back. Default `true`. |
| `numerals` | no | `latin`, `arabic-indic`, `persian`, `devanagari`, `kanji` | | The digit style on the page. Default `latin`. |
| `theme` | no | `gazette`, `zen`, `playground`, `folio`, `arcade` | | Default `gazette`. See [themes.md](themes.md). |
| `paper` | no | `a4`, `a5` or `letter` | | Default `a4`. Portrait. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `labels` | no | object | 160 characters each | The fixed words on the pages, for a language other than English. See below. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error.

## counts

| Kind | What you get |
| --- | --- |
| `easy` | Classic 9×9. A solver needs only naked and hidden singles. |
| `medium` | Classic 9×9. Needs locked candidates, naked pairs or hidden pairs. |
| `hard` | Classic 9×9. Needs naked or hidden triples or quads, X-Wing, Swordfish or XY-Wing. |
| `expert` | Classic 9×9. Needs more than all of that. |
| `kids4` | A 4×4 grid with 2×2 boxes. Singles only. |
| `kids6` | A 6×6 grid with 2×3 boxes. Singles only. |
| `killer` | Classic boxes, plus cages with sums and no repeated digit. A few bonus clues, only when needed for one solution. |
| `jigsaw` | A 9×9 grid with nine irregular, connected regions of nine cells, tinted. |

Every puzzle has exactly one solution. The same `seed` always gives the same puzzles, and adding puzzles of one kind does not change the earlier ones.

## custom

A hand-entered puzzle has 16 (4×4), 36 (6×6) or 81 (9×9) characters. Use the digits for clues and `.` or `0` for blanks. Spaces and `|` are ignored. `validate` proves each one has exactly one solution. When it does not, the error names what to fix: a repeated digit in a row, column or box, or a cell with two possible answers. Hand-entered puzzles use the standard boxes. Jigsaw and killer puzzles come from `counts` only.

As a list:

```yaml
custom:
  - "53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79"
```

As a block, one row to a line and a blank line between puzzles:

```yaml
custom: |
  53..7....
  6..195...
  .98....6.
  8...6...3
  4..8.3..1
  7...2...6
  .6....28.
  ...419..5
  ....8..79
```

## labels

The names you can replace: `no`, `puzzles`, `solutions`, `solutions_page` (may hold `{n}`, the page number), `mixed`, `easy`, `medium`, `hard`, `expert`, `kids4`, `kids6`, `killer`, `jigsaw`, `custom`, and the rule lines `rule_classic`, `rule_kids4`, `rule_kids6`, `rule_killer`, `rule_jigsaw`. For a language other than English, write at least `solutions`, the level names and `rule_classic`. Digits in a label follow `numerals`.

## Pages

- A4 and US Letter hold 12 solutions to a page. A5 holds 6.
- Puzzle pages hold 1, 2, 4 or 6 grids. The smallest grid cell prints at 6 mm or more. Solutions print at 4.5 mm or more.
- Page numbers count the cover as page 1.

## Example

```yaml
title: Pocket Puzzles for the Long Train
subtitle: Thirty-one stops, one booklet
seed: night-train
theme: folio
paper: a5
per_page: 2
cover: true
counts:
  easy: 2
  medium: 2
  hard: 2
  killer: 1
  jigsaw: 1
```
