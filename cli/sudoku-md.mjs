#!/usr/bin/env node
// Entry point for `npx sudoku-md`. A thin wrapper: the engine lives inside the
// skill folder, so a skill installed on its own carries the same CLI.
import { main } from '../skills/sudoku-md/scripts/sudoku-md.mjs';

main();
