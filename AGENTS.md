# AGENTS.md

Expo / React Native app (`bus-stations`) — the mobile client of a **Fleet Monitoring Platform**. Mobile-first, cross-platform (iOS, Android, **and web with SSR**).

## State of the repo — read this first

`src/` is still the **unmodified Expo tabs starter template** (home/explore demo screens). None of the fleet domain exists yet.

Everything described in `docs/` (feature layers, `src/core/api/axios.ts`, offline-first SQLite sync, auth) is **planned, not implemented**. Do not assume those paths or modules exist — grep before importing. Likewise, these are documented but **not installed**: Axios, a state library, secure storage, Jest/RNTL. Add them with `npx expo install` when a task actually needs them, not preemptively.

`scripts/reset-project.js` (`npm run reset-project`) moves `src/` + demo assets into `example/` for a blank start. Only run it if the user explicitly asks.

## Expo has changed — do not trust your training data

This project is on **Expo SDK 58 / React Native 0.88 / React 19.3 / TypeScript 6.0** — newer than most training data. APIs you remember may be renamed, moved, or removed.

1. Check the `expo` major in `package.json` (currently 58).
2. Read versioned docs: `https://docs.expo.dev/versions/v58.0.0/`
3. Otherwise fetch `https://docs.expo.dev/llms.txt` (index + corrections to common LLM misconceptions) and follow its links. Don't answer Expo questions from memory.

## Commands

```bash
npx expo install <pkg>   # ALWAYS use instead of npm/yarn/pnpm add — resolves SDK-58-compatible versions
npm start                # expo start
npm run ios | android | web
npx tsc --noEmit         # typecheck (the real verification gate)
npm run lint             # expo lint
npx expo-doctor          # diagnose dependency / config issues
npx expo install --fix   # fix incompatible versions
```

- **No test runner is configured** and there is no `test` script. Don't claim tests pass; say none exist.
- **`npm run lint` is not set up yet**: no ESLint config or dependency is present, so `expo lint` prompts to install `eslint` + `eslint-config-expo` and scaffold a config on first run. Don't run it non-interactively or treat its absence as a failure — use `npx tsc --noEmit` as the verification step and mention lint is unconfigured.
- Run `npx tsc --noEmit` before declaring any task done.

## Architecture / conventions

- **Routes:** Expo Router, routes in `src/app/` (not root `app/`). Every file there is a screen; `_layout.tsx` defines navigators. Keep components, hooks, and utils outside `src/app/`.
- **Tabs are native tabs:** the tab list lives in `src/components/app-tabs.tsx` using `NativeTabs` from `expo-router/native-tabs`, rendered by `src/app/_layout.tsx` — there is no `(tabs)/_layout.tsx`. Adding a tab means editing a component, not a layout route, and the `NativeTabs.Trigger name` must match the route filename.
- **Path aliases:** `@/*` → `./src/*` **and** `@/assets/*` → `./assets/*`. Use them instead of relative paths.
- **Platform splits:** `*.web.tsx` / `*.web.ts` siblings exist (`animated-icon`, `app-tabs`, `use-color-scheme`). Change both halves or the platforms drift.
- **Web is SSR** (`app.json` → `web.output: "server"`). Code reachable on web must be hydration-safe: no `window`/`document` at module scope. `src/hooks/use-color-scheme.web.ts` exists purely to match the server's `'light'` fallback during hydration — prefer `@/hooks/use-color-scheme` over `react-native`'s `useColorScheme` in anything web-rendered.
- **React Compiler is enabled** (`app.json` → `experiments.reactCompiler`). Don't add reflexive `useMemo`/`useCallback`/`memo`.
- **Typed routes are enabled**; generated types land in `.expo/types/` (gitignored, included by `tsconfig.json`). Route-name type errors usually mean regenerating via `npx expo start`, not editing types.
- **Theming:** `src/constants/theme.ts` exports `Colors.light`/`Colors.dark` + `Fonts`; read via `useTheme()` from `@/hooks/use-theme`. `src/global.css` (imported by `theme.ts`) only defines web font variables.
- **No native projects:** `/ios` and `/android` are gitignored and generated (Continuous Native Generation). Never create or hand-edit them — configure native behavior in `app.json` and config plugins.
- Expo Go only bundles its own native modules. After adding a library with native code, a dev build is required: `npx expo run:ios|android` or `eas build --profile development`.
- EAS CLI is not a dependency; invoke as `npx eas-cli@latest <command>` wherever docs say bare `eas`.

## `docs/` — the real content of this repo

`docs/` holds the detailed spec (~3.3k lines) and is the main design source. Consult it before implementing a feature, but note these traps:

- Directory names are **misspelled**: `docs/aquitecture/` and `docs/requeriments/`. The root `README.md` links to `architecture/`, `requirements/`, and `references/native-modules.md`, none of which exist. Trust the filesystem, not the README.
- `docs/aquitecture/system-architecture.md` starts at `## 12` — sections 1–11 were never written. Only offline-first sync (§12) and CI/CD (§13) are specified.
- `docs/aquitecture/backend-architecture.md` names `postman_collection.json` as the API source of truth, but **that file is not in this repo**. Ask for it rather than inferring contracts.
- `docs/requeriments/*` is written in Spanish; the rest is English.
- `README.md` is really a `docs/` index that lives at the repo root.

### Hard rules carried from the docs

- **Never invent API endpoints, request params, or response fields.** Much of the contract is explicitly unconfirmed (error DTOs, pagination, JWT expiry/refresh, tracking/GPS/alerts endpoints). Flag the gap instead of guessing.
- Backend is a Go REST API: dev base `http://localhost:8080`, prefix `/api/v1`, JWT bearer auth, multi-tenant (company derived from the token — never from a client-supplied company ID), roles `platform_admin` / `company_admin` / `operator`.
- API base URL comes from env config; no hardcoded URLs in features. One centralized HTTP client (`src/core/api/axios.ts`, `interceptors.ts`) — no per-feature Axios instances.
- **Never store JWTs in AsyncStorage**; use platform-backed secure storage. Don't log authorization headers. Treat anything bundled into the app as readable by an attacker.
- Planned layout is feature-based Clean Architecture: `features/<feature>/{data,domain,presentation}`; `domain/` must not import React Native, Axios, or UI libs.
- Offline-first GPS: persist locally **before** syncing, stable client-generated record IDs, idempotent batch sync, never delete local records before backend confirmation, never mark a whole batch synced on partial acknowledgement.
- Naming per `docs/development/coding-standards.md`: components/screens PascalCase (`VehicleCard.tsx`), hooks `useX.ts`, constants `UPPER_SNAKE_CASE`, directories lowercase. Existing `src/` files use kebab-case — follow the local pattern when editing them.
- Avoid `any`; `strict` is on.
- When docs and code disagree, trust the code and config, and report the discrepancy.
