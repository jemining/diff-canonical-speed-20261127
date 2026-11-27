# Line Wavefront Diff

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/jemining/diff-canonical-speed-20261127/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/jemining/diff-canonical-speed-20261127/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

A dependency-free Node.js 22 solver for the [make.fun text diff challenge](https://make.fun/bounty/diff-speed-01-run-20261126). It implements the published makefun-diff patch format, including deletion-first search ties and the marker for an unterminated line.

The solver interns lines to integers and stores Myers search coordinates in a typed array. Paths retain matching runs, which are enough to reconstruct the change ranges and their context. The solver has the usual quadratic dependence on edit distance.

The harness reads `/input/cases.json` and writes `/output/answers.json`. To run locally with the official development kit:

```sh
mkdir -p output
MAKEFUN_INPUT_DIR=/path/to/kit/practice/input MAKEFUN_OUTPUT_DIR="$PWD/output" node main.ts
```

The public development examples exercise patch compatibility. The contest measures placement on a separately drawn final instance.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)</sub>
