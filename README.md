<p align="center">
  <img src="assets/app-icon.svg" alt="Automata app icon" height="80">
</p>

<h1 align="center">Automata</h1>

<p align="center">
  <strong>Build, step, repeat</strong><br>
  Build and test automata, parse with grammars and draw L-systems, step by step.
</p>

<p align="center">
  <a href="https://github.com/dwarsbit/automata-oss/actions/workflows/ci.yml"><img src="https://github.com/dwarsbit/automata-oss/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/dwarsbit/automata-oss?color=6C5BB3" alt="License"></a>
  <a href="https://automata.scholarkit.app"><img src="https://img.shields.io/badge/platform-browser-6C5BB3" alt="Platform: the browser"></a>
</p>

<p align="center">
  <a href="https://scholarkit.app/automata">Website</a> ·
  <a href="https://scholarkit.app/docs/automata/getting-started/">Getting started</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/dwarsbit/polemic-oss">Polemic</a> ·
  <a href="https://github.com/dwarsbit/cursive-oss">Cursive</a>
</p>

<p align="center">
  <img src="assets/readme/editor.png" alt="An automaton with three states in Automata, halfway through reading the word 10101, with the words to test above it" width="800">
</p>

Automata is an app for courses on formal languages and compilers. Draw an
automaton or write a grammar, try words on it and follow every step. Then
take the drawing to your paper or slides.

It runs in the browser, at
[automata.scholarkit.app](https://automata.scholarkit.app), and is one of
[the Scholarkit apps](#the-scholarkit-apps).

## Features

- **Automata**: finite automata, pushdown automata and Turing machines with
  one to five tapes. A list of words shows which are accepted as you draw.
- **Grammars**: LL(1), SLR(1), CYK and brute force, with the table, the stack
  and the parse tree of every step.
- **Convert**: between automata, regular expressions and grammars, and
  grammars into Chomsky normal form, without left recursion or left
  factored. Every step is explained.
- **Try it yourself**: do a conversion yourself and have it checked.
- **Compare**: find a word that two automata, grammars or expressions
  disagree on.
- **L-systems**: grow plants and curves from a few rules.
- **Export**: LaTeX code, SVG, PNG, PDF and JFLAP's `.jff` files, which
  open here too.
- **Save to a project**: with a Scholarkit account, put your work in Cursive,
  Polemic or Binder, and open it from there again.
- **Links**: a link holds a copy of the whole document.

## The Scholarkit apps

Automata is one of eleven open-source apps for students and academics.

| App                                         | What it's for                                                   | Source code                                              |
| ------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------- |
| [Binder](https://scholarkit.app/binder)     | Collect, read and understand your sources                       | [binder-oss](https://github.com/dwarsbit/binder-oss)     |
| [Polemic](https://scholarkit.app/polemic)   | Write, compile and revise your paper in LaTeX                   | [polemic-oss](https://github.com/dwarsbit/polemic-oss)   |
| [Cursive](https://scholarkit.app/cursive)   | Turn your notes into talks, tutorials and sites                 | [cursive-oss](https://github.com/dwarsbit/cursive-oss)   |
| [Waypoint](https://scholarkit.app/waypoint) | Plan your courses, keep up and know what to review              | [waypoint-oss](https://github.com/dwarsbit/waypoint-oss) |
| [Primer](https://scholarkit.app/primer)     | Practice for your exams and keep what you learn on cards        | [primer-oss](https://github.com/dwarsbit/primer-oss)     |
| [Rapport](https://scholarkit.app/rapport)   | Turn an interview recording into a checked transcript           | [rapport-oss](https://github.com/dwarsbit/rapport-oss)   |
| [Automata](https://scholarkit.app/automata) | Build and test automata, parse with grammars and draw L-systems | [automata-oss](https://github.com/dwarsbit/automata-oss) |
| [Figure](https://scholarkit.app/figure)     | Draw diagrams for your paper, slides and notes                  | [figure-oss](https://github.com/dwarsbit/figure-oss)     |
| [Logic](https://scholarkit.app/logic)       | Make truth tables and write proofs that are checked as you go   | [logic-oss](https://github.com/dwarsbit/logic-oss)       |
| [Formula](https://scholarkit.app/formula)   | Solve equations, plot functions and check your own steps        | [formula-oss](https://github.com/dwarsbit/formula-oss)   |
| [Chart](https://scholarkit.app/chart)       | Make charts from your data, with the numbers behind them        | [chart-oss](https://github.com/dwarsbit/chart-oss)       |

## Develop

Automata is a React app in `src/`, on the engine in `packages/automata`.
Documents stay in the browser's local storage. Signing in and saving to a
project go through Scholarkit's server, with the dialogs in
`packages/project-files`. Everything else works without it.

This repository mirrors Automata's folder in the Scholarkit monorepo, where
it is developed, and is updated with every change there. Pull requests are
welcome here: an accepted one is applied in Scholarkit and comes back with
the next update. [CONTRIBUTING.md](CONTRIBUTING.md) says how.

### Requirements

- Node.js 26 or later and pnpm

### Run

```bash
pnpm install
pnpm dev          # at http://localhost:1490
```

### Check

CI runs the same checks on every change.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

### Build

```bash
pnpm build        # the browser app, into dist-web
```

### More

- `packages/automata`: the engine: automata, grammars, parsers, L-systems
  and their drawings ([README](packages/automata/README.md))
- `packages/automata-editor`: the screens, which Cursive shows too: drawing,
  words, parsing, conversions and L-systems
  ([README](packages/automata-editor/README.md))
- `src/App.tsx`: the header around the open document
- `src/components`: the start page, and the dialogs to export and save
- `src/lib/shelf.ts`: the open documents, undo and what is kept
- `packages/project-files`: saving to a project, for every small app
  ([README](packages/project-files/README.md))
- `packages/small-app`: what our small apps share, such as the kept documents
  and links ([README](packages/small-app/README.md))
- `docker/web`: the image of the browser build, which Scholarkit's
  **Automata web image** workflow pushes to
  `ghcr.io/dwarsbit/scholarkit-automata-web`
- [Releasing](docs/releasing.md): how a version is tagged and published
- [Content style](CONTENT.md): the rules for all public text, from the
  Polemic design system. Change them there first.
- [Interface languages](packages/i18n/README.md): every message goes
  through `t()`; `pnpm i18n` updates the catalogs in `src/locales`

`.jff` support follows the format of the files. None of it is JFLAP's code.

## License

[GPL-3.0](LICENSE)
