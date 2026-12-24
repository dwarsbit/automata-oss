# Notes for agents

- Every piece of user-facing text (interface strings, errors, docs, README, changelog) follows [CONTENT.md](CONTENT.md). It is Polemic's content style; where it says Polemic, read Automata.
- The interface follows the Polemic UI kit, as the other apps do: the editor package's tokens (mauve grays), with violet `#6C5BB3` as Automata's one tint (`src/index.css`), 28px rows, sentence case. The tint marks where you are; drawings stay ink, and dashed ink is what a step adds.
- Automata runs in the browser only and has no server: documents stay in local storage, and a link holds the whole document after its `#`. Don't mention accounts in its texts.
- The engine is the workspace package `packages/automata` (`@scholarkit/automata`): no interface and no text in it. What it finds comes back as data, and `src/lib` puts it into words.
- Every change, feature or bug fix adds its line to the `## X.Y.Z (unreleased)` section at the top of [CHANGELOG.md](CHANGELOG.md), in the same pull request. Start that section with the next version if there is none: a minor bump for new features, a patch bump for fixes only. Changes the reader doesn't see (CI, refactors, tests) get no line.
- Releases are cut from that section by the Automata release workflow in Scholarkit; see [docs/releasing.md](docs/releasing.md). A release tags the version and publishes its notes; the browser app itself goes live with Promote.
- Automata is developed in the Scholarkit monorepo, in `apps/automata`, and mirrored to the public `dwarsbit/automata-oss` repository (GPL-3.0) on every change. Change it in Scholarkit: the next mirror overwrites changes made in the public repository. Keep it buildable on its own there: it may use the workspace's shared packages, nothing from other apps.
- The workflows in `.github/` run in the public repository, not in Scholarkit: CI and the release.
- Before you push: `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` for `@scholarkit/automata-app` and `@scholarkit/automata`.
