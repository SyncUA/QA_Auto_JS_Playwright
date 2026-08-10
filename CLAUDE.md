# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a Playwright + TypeScript end-to-end test suite for **Hillel Qauto** (`https://qauto2.forstudy.space/`), a training web app for a QA automation course. Tests in `e2e/` are organized by course lesson number (e.g. `24-1-Locators...`, `25-1-POM in Playwright`, `28-1-Fixtures and Storage State`, `29-1-Network & API Request`), with each lesson folder generally superseding patterns from the previous one (raw locators → POM → env vars → fixtures/storage state → API requests). When editing tests, match the pattern already used in that lesson folder rather than "fixing" it to match a later lesson's style.

## Commands

```bash
npm run lint          # eslint .
npm run lint-fix       # eslint . --fix
npm run format         # prettier . (check)
npm run format-fix     # prettier . --write

npm run test:cli        # run all tests against prod (default CONFIG_FILE)
npm run test:headed     # same, headed
npm run test:ui         # Playwright UI mode

npm run test:dev:cli    # run against dev env (.env.dev)
npm run test:prod:cli   # run against prod env (.env.prod)

npm run test:dev:chrome:cli   # single browser project, dev env
npm run test:prod:chrome:cli  # single browser project, prod env
# ...:firefox:... / ...:safari:... variants exist but are commented out in playwright.config.ts (single chromium project is active)
```

Run a single test file or test by name directly with `npx playwright test`, e.g.:

```bash
npx playwright test "e2e/29-1-Network & API Request/3-APIActions.spec.ts"
npx playwright test -g "Add Porsche 911"
```

There is no separate `build`/`typecheck` script — `tsc` is used only implicitly via `ts-node`/Playwright's TS loader and `npm run lint` (typescript-eslint). `tsconfig.json` has `noEmit: true`.

## Architecture

### Two parallel Playwright configs

- **`playwright.config.ts`** — the main config used by `npm run test:*` scripts. `testMatch` only includes lesson folders `24-*` through `29-*`; `testIgnore` excludes `e2e/0-0-trash` and the fixture-based add-car spec (`.../use_fixture+use_state/7-addCarFIXTURE.spec.ts`, kept out because it depends on state from other specs).
- **`playwright.setup.config.ts`** — variant with a `globalSetup: "./playwright.setup.ts"` that logs a test user in/registers them and writes `test-data/states/storageState.json` before tests run. Its `testMatch` is scoped to just `7-addCarFIXTURE.spec.ts`. Use this config when running tests that depend on a pre-authenticated storage state seeded by global setup, instead of the fixture-driven login in `fixtures/userActions.ts`.

Both configs read `.env.dev` / `.env.prod` via a local `loadEnv()` helper (not `dotenv.config()`) and expose `baseURL`, `httpCredentials` (site-wide basic auth: `guest`/`welcome2qauto`), and a custom `testUser` (`email`/`password`) on `use`. When `VSCODE_PID` is set (i.e. running from the VS Code Playwright extension) both configs fall back to a multi-project mode (`chromium-prod` / `chromium-dev`) instead of the single `CONFIG_FILE`-selected project, since the extension doesn't set `CONFIG_FILE`.

`CONFIG_FILE` env var (`dev` or `prod`, default `prod`) selects which `.env.*` file and Playwright project (`chromium:dev` / `chromium:prod`) is used for CLI runs — set via `cross-env` in the npm scripts.

### Page Object Model (`pom/`)

- `pom/BasePage.ts` — base class all page objects extend; holds `page`, `header`, `footer`, `form` locators and shared nav/assertion helpers (`open`, `scrollToHeader/Footer`, `verifyHeaderAndFooterVisible`, `verifyFormsTextErrors`).
- `pom/pages/` — full pages (`HomePage`, `GaragePage`, `FuelExpensesPage`, `InstructionsPage`, `ProfilePage`, `SettingsPage`).
- `pom/forms/` — modal/form objects (`RegistrationForm`, `LogInForm`, `AddCarForm`).
- `pom/components/` — shared UI fragments (`Sidebar`, `RemoveAccountModal`).

### Fixtures (`fixtures/`)

Two independent fixture chains exist for different lesson patterns — don't mix them in the same spec:

- `fixtures/pages.ts` → `pages` fixture: instantiates every POM class keyed by name (`homePage`, `garagePage`, etc.) against the current `page`.
- `fixtures/userActions.ts` extends `pages.ts` → adds a `userActions` fixture with high-level flows (`register`, `login`, `logout`, `delete`) that drive the POM objects and persist `storageState` to `test-data/states/storageState.json` after auth state changes.
- `fixtures/userGaragePage.ts` — a separate, self-contained `test` extension (does **not** build on `pages.ts`/`userActions.ts`) providing `authPage` (a fresh browser context loaded from the saved storage state), `userGarage` (a ready, verified `GaragePage`), and `addCarForm`. Import `test`/`expect` from this file, not `@playwright/test`, when using it.

### Auth/state strategy

Tests progress through several ways of getting an authenticated session, matching the lesson progression in `e2e/`:
1. Manual UI login/registration per test (`24-*`, `25-*`, `26-*`).
2. `userActions` fixture flows that persist `storageState.json` (`28-*/use_fixture+use_state`).
3. Reusing a previously saved `storageState.json` directly, either via Playwright's `storageState` context option (`28-*/use_storage_state_only`, `fixtures/userGaragePage.ts`) or via `playwright.setup.ts` global setup which registers/logs in once before the whole run.
4. API-level auth reuse — `29-*` specs create an `APIRequestContext` with `storageState: "test-data/states/storageState.json"` to call `/api/cars` etc. directly instead of driving the UI (see `4-AddCarViaAPI.spec.ts`).

`test-data/states/storageState.json` is git-ignored and regenerated by whichever flow runs; it is shared state across specs in a run, so most specs are order-dependent (this is also why `fullyParallel: false` and `workers: 1`).

### Utils

`utils/formUtils.ts` — small helpers for generating/validating form data (e.g. random emails) used by registration/login tests.

## Linting/formatting notes

- ESLint config (`eslint.config.js`) uses flat config: `js.configs.recommended` + `eslint-plugin-prettier/recommended` + `typescript-eslint` recommended + `eslint-plugin-playwright`'s `playwright-test` rules (applied last, scoped to `**/*.spec.ts`, so it can override earlier rules like `no-empty-pattern` which Playwright fixtures legitimately trigger via `async ({}, testInfo) => ...`).
- Prettier: 4-space indent, double quotes, semicolons, trailing commas, `printWidth: 200`.
- Source files use `.ts` extensions in relative imports (e.g. `from "../pom/pages/HomePage.ts"`) — required by the `NodeNext` module resolution in `tsconfig.json` (`allowImportingTsExtensions: true`).

## CI/Docker

- `.github/workflows/playwright.yml` runs `npx playwright test` (default `playwright.config.ts`, prod env) inside the `mcr.microsoft.com/playwright:v1.56.1` container image on push/PR to `main`/`master`, uploading `playwright-report/` as an artifact.
- `dockerfile` builds an image from `mcr.microsoft.com/playwright:v1.56.1-noble` that runs `npx playwright test` as its default command.
