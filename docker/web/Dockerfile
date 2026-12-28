# syntax=docker/dockerfile:1

# Automata's browser build (pnpm build), served at the root of automata.<domain> by Caddy.
# CI pushes this image to ghcr.io; the services' Compose stack runs it behind its own Caddy, on
# the app's own host. Build from the repository root:
#   docker build -f apps/automata/docker/web/Dockerfile .

FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
# Node 25 and later ship without Corepack: install the pnpm that package.json names.
RUN --mount=type=bind,source=package.json,target=/tmp/package.json \
  npm install --global "$(node -p "require('/tmp/package.json').packageManager")" \
  && rm -rf /root/.npm
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
# Every workspace package Automata depends on, dev tools included, needs its manifest here.
COPY packages/tsconfig packages/tsconfig
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/editor/package.json packages/editor/
COPY packages/automata/package.json packages/automata/
COPY packages/automata-editor/package.json packages/automata-editor/
COPY packages/argdown/package.json packages/argdown/
COPY packages/diagrams/package.json packages/diagrams/
COPY packages/assistant/package.json packages/assistant/
COPY packages/passages/package.json packages/passages/
COPY packages/i18n/package.json packages/i18n/
COPY packages/words/package.json packages/words/
COPY packages/search/package.json packages/search/
COPY packages/updates/package.json packages/updates/
COPY packages/settings/package.json packages/settings/
COPY packages/small-app/package.json packages/small-app/
COPY packages/menu/package.json packages/menu/
COPY packages/features/package.json packages/features/
COPY packages/writing/package.json packages/writing/
COPY packages/illustrations/package.json packages/illustrations/
COPY packages/account-menu/package.json packages/account-menu/
COPY packages/collab/package.json packages/collab/
COPY packages/project-files/package.json packages/project-files/
COPY apps/automata/package.json apps/automata/
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @scholarkit/automata-app...
COPY packages/editor packages/editor
COPY packages/automata packages/automata
COPY packages/automata-editor packages/automata-editor
COPY packages/argdown packages/argdown
COPY packages/diagrams packages/diagrams
COPY packages/assistant packages/assistant
COPY packages/passages packages/passages
COPY packages/i18n packages/i18n
COPY packages/words packages/words
COPY packages/search packages/search
COPY packages/updates packages/updates
COPY packages/settings packages/settings
COPY packages/small-app packages/small-app
COPY packages/menu packages/menu
COPY packages/features packages/features
COPY packages/writing packages/writing
COPY packages/illustrations packages/illustrations
COPY packages/account-menu packages/account-menu
COPY packages/collab packages/collab
COPY packages/project-files packages/project-files
COPY apps/automata apps/automata
# The editor imports @scholarkit/words, @scholarkit/search, @scholarkit/argdown and
# @scholarkit/passages from their build output (dist/).
RUN pnpm --filter @scholarkit/words --filter @scholarkit/search --filter @scholarkit/argdown --filter @scholarkit/passages build
RUN pnpm --filter @scholarkit/automata-app build

FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
COPY apps/automata/docker/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/automata/dist-web /srv
EXPOSE 80
