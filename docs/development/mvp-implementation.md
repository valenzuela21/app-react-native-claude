# MVP Implementation Notes

Status of the mobile MVP: authentication, vehicle consultation, GPS tracking,
offline-first local persistence and batch synchronization.

This document records what was implemented, the technical decisions taken, and
the contract questions that remain open. It reflects the actual source code — if
the two ever disagree, the code wins and this file must be corrected.

## 1. Feature status

| Requirement | Status | Notes |
|---|---|---|
| Login | COMPLETED | `POST /auth/login`, token in secure storage. |
| Session restore / logout | COMPLETED | Validated against `GET /auth/me`. |
| Access control on screens | COMPLETED | `Stack.Protected` guards. |
| Vehicle list | COMPLETED | `GET /vehicles`, plate + status filters, pagination. |
| Vehicle detail | COMPLETED | `GET /vehicles/:vehicleId`. |
| Vehicle creation | COMPLETED | `POST /vehicles`, form at `/vehicle/new`. Online only. |
| Company creation | COMPLETED | `POST /companies`, form at `/company/new`, `platform_admin` only. |
| GPS capture (foreground) | COMPLETED | Validated, stored before any transmission. |
| Local persistence | COMPLETED | SQLite on native, in-memory on web. |
| Trip metrics | COMPLETED | Derived on-device from stored records. |
| Batch synchronization | BLOCKED | Pipeline complete; **ingestion endpoint undocumented**. |
| Password recovery | PENDING | No endpoint documented. |
| Company list / update | PENDING | `GET`/`PATCH /companies` not implemented in the app. |
| Vehicle update / delete | PENDING | `PATCH`/`DELETE /vehicles/:id` not implemented in the app. |
| Driver management | PENDING | Out of MVP scope. |
| Alerts, geofencing, reports | PENDING | No endpoints documented. |
| Background tracking | PENDING | Needs a dev build + store review. |
| Automated tests | PENDING | No test runner configured in this repo. |

## 2. Architecture

Feature-based Clean Architecture, as defined in `coding-standards.md` §3.

```text
src/
├── app/                      # Expo Router routes only
│   ├── _layout.tsx           # composition root + protected routes
│   ├── login.tsx
│   ├── (tabs)/               # index (fleet) | tracking | account
│   ├── company/new.tsx       # company registration (platform_admin)
│   └── vehicle/
│       ├── [vehicleId].tsx
│       └── new.tsx           # vehicle registration
├── components/ui/            # shared design-system pieces (kebab-case)
├── core/
│   ├── api/                  # axios.ts, interceptors.ts, endpoints.ts, errors.ts, types.ts
│   ├── config/env.ts         # all configuration, no hardcoded URLs
│   ├── database/             # LocationStore port + SQLite/web implementations
│   ├── geolocation/          # permissions, service, types, utils
│   ├── network/              # connectivity observation
│   ├── query/                # TanStack Query client
│   ├── storage/              # token storage (platform split)
│   ├── store/slices/         # Zustand: auth, tracking
│   └── synchronization/      # queue, service, scheduler, types, utils
└── features/
    ├── auth/{data,domain,presentation}
    ├── companies/{data,domain,presentation}
    ├── tracking/{data,domain,presentation}
    └── vehicles/{data,domain,presentation}
```

`domain/` imports no React Native, Axios or UI library. Presentation reaches data
only through use cases, and every request goes through the single Axios instance
in `core/api/axios.ts`.

## 3. Key decisions

**Local database — `expo-sqlite`.** Chosen over WatermelonDB: it is the SDK 58
first-party option, needs no extra native dependency, works in Expo Go, and the
access pattern is an append-and-drain queue that does not need a reactive ORM.
Only one engine is introduced, per `system-architecture.md` §12.2.

**Web persistence — in-memory adapter.** `expo-sqlite` runs on web only through a
WebAssembly build that requires `assetExts` changes plus `Cross-Origin-Embedder-Policy`
and `Cross-Origin-Opener-Policy` headers for `SharedArrayBuffer`. This app renders
web with `web.output: "server"`, so that would impose cross-origin isolation on
every server-rendered route for a surface that is not the product target. The web
build therefore uses a null-object adapter implementing the same `LocationStore`
port. **Durable offline capture is an Android/iOS capability in this MVP**; web
records do not survive a reload.

**Web token storage — in memory.** `expo-secure-store` has no web
implementation, and `security.md` §4 rules out plain-text storage for JWTs.
`localStorage`/`sessionStorage` are both readable by any script on the origin, so
neither is used. The web session ends on reload. Making web sessions durable
requires an HttpOnly + Secure + SameSite cookie issued by the backend; that
cannot be done from client code.

**No token refresh.** `backend-architecture.md` §6 and `security.md` §3 both
forbid assuming one. A 401 clears the session exactly once, centrally, in the
response interceptor.

**Role handling.** An unknown or missing role falls back to `operator`
(least privilege). Roles only shape the UI; the backend remains the authority.

**Company isolation.** No company id is ever sent as a query or body parameter.
The token determines the tenant. Signing out clears the token, stops tracking and
calls `queryClient.clear()` so no cached company data survives into another
session.

**Identity key.** Offline records are scoped by `user.identityKey`: the backend
user id when the response provides one, otherwise the normalized login email.
This exists because the user DTO is unconfirmed, and guarantees queued locations
can never be attributed to another account.

**Resource creation is online-only.** The offline-first pipeline (§4) covers GPS
capture, which is data the device is the sole source of. Creating a vehicle or a
company is a server-authoritative operation whose outcome depends on backend
uniqueness checks (409) and roles (403), so it is never queued: a request that
cannot reach the backend fails visibly in the form.

**An unparseable 201 is still a success.** The response DTOs for
`POST /vehicles` and `POST /companies` are unconfirmed (§11 of
`backend-architecture.md`). Both repositories therefore resolve with `null`
instead of throwing when the created resource cannot be parsed: the status code
already proved the resource exists, so the UI confirms the creation and
refetches rather than reporting a failure the user cannot act on.

**Creation payloads carry only documented fields.** `status` is never sent when
creating a vehicle (§5.2 forbids it), `is_active` is never sent when creating a
company (§4.4 reserves it for `platform_admin` updates), and no company
identifier is ever sent at all — the token defines the tenant (§7).

**Role gating is presentation only.** The "Crear empresa" entry appears in the
account screen for `platform_admin`, and the company form warns other roles
before they submit. Neither is a security boundary: the backend decides, and a
403 is surfaced with the documented explanation.

**Design system in `components/ui`.** Cards, banners, metric tiles, skeletons,
plate badges, the segmented filter and the screen header live there as
kebab-case modules, so screens compose shared pieces instead of re-declaring
padding, radius and shadow. Colors, radii and elevation come from
`constants/theme.ts`; no screen hardcodes a color. No icon library was added —
the few glyphs used are text, which keeps the web bundle and the native builds
unchanged.

## 4. Offline-first guarantees

Implemented against `system-architecture.md` §12:

- Capture validates and writes to local storage **before** any network call, and
  never depends on connectivity (`features/tracking/domain/usecases/captureLocation.ts`).
- Record ids are client-generated V4 UUIDs, created once and preserved across
  retries — the idempotency key for duplicate detection.
- `recordedAt` holds the original GPS instant in UTC and is never rewritten.
- Batches are **claimed** (`pending` → `syncing`) in an exclusive transaction, so
  two passes cannot transmit the same records.
- A record becomes `synced` only when the backend confirmed *that record*.
  Unacknowledged records return to `pending` with an incremented attempt counter.
  A partially acknowledged batch is never marked wholly synchronized.
- Permanent rejections are parked as `failed`, not retried forever, and are still
  never deleted. A manual retry can revive them.
- A 401 releases the batch **without** consuming retry budget: the records are
  valid, the session is not.
- Backoff is 5s / 15s / 30s / 60s then exponential to a 15-minute ceiling, with
  25% jitter. The deadline is persisted (`next_attempt_at`), so the schedule
  survives a restart.
- Records stuck in `syncing` after a process kill are recovered to `pending` at
  startup.
- Retention deletes only `synced` records older than the configured window.
- Only one synchronization pass runs at a time; passes are bounded to 20 batches.

Triggers: startup, offline→online transition, app foreground, periodic sweep, and
manual retry. **Foreground only** — a JavaScript timer cannot be assumed to run in
the background.

## 5. Open contract questions — BLOCKING synchronization

`backend-architecture.md` §11 lists the telemetry endpoints as undocumented, §12
names `postman_collection.json` as the source of truth, and **that file is not in
this repository**. No endpoint was invented.

Transmission is gated behind `EXPO_PUBLIC_TRACKING_SYNC_PATH`. While it is unset,
locations are captured, validated and stored, and simply stay `pending`; no
request is fired at a guessed URL and nothing is discarded. The app surfaces this
state in the tracking screen instead of appearing to work.

To finish synchronization the backend must confirm:

1. The ingestion path and HTTP method for a batch of locations.
2. The request body — field names, casing, and units for `speed`, `heading` and
   `accuracy`.
3. Whether client-generated record ids are accepted as the idempotency key.
4. The response body: whether per-record results are returned, and under which
   keys, so partial acknowledgement can be honoured.
5. Whether a vehicle id or a device id identifies the source.
6. The timestamp format expected for `recordedAt`.
7. Error DTO and pagination structure (still unconfirmed for all endpoints).
8. JWT expiry and whether a refresh mechanism exists.

Everything above is isolated in
`src/features/tracking/data/dto/location.dto.ts` and the env path — that one
module is the only place that must change.

### Open questions on resource creation — NOT blocking

These were implemented against the documented request bodies, but the following
still needs backend confirmation:

1. The 201 response body of `POST /vehicles` and `POST /companies`. Both are
   parsed defensively today (see §3) and only `id` + `plate` / `id` + `name` are
   required for the parse to succeed.
2. **Which company fields are mandatory.** §4.2 lists `name`, `tax_id`, `email`
   and `phone` without marking any as required. The app requires `name` and
   `tax_id` — consistent with `/auth/register` (§3.1) — and treats `email` and
   `phone` as optional. **This is an assumption**, isolated in
   `features/companies/domain/usecases/createCompany.ts`.
3. Whether a 409 from `POST /companies` refers to the tax id, the email, or
   both. The status code alone cannot distinguish them, so the message names
   both and highlights the tax id field.
4. Whether blank optional fields are accepted. The app omits empty optionals
   from the payload rather than sending empty strings.
5. Any format or length rule for `tax_id`, `phone` and `vin`, and any accepted
   range for `year`. None are documented; the app only trims and normalizes
   case, plus a local 1900–(current year + 1) typo guard on `year`.

## 6. Verification performed

```bash
npx tsc --noEmit        # passes
npx expo export --platform all   # iOS, Android and SSR web bundles build
npx expo-doctor         # 20/20 checks pass
```

The web export is the check that matters for hydration: `web.output` is
`"server"`, so every route — including the two creation forms — is rendered on
the server during the export and would fail there if any module touched
`window` or `document` at import time.

No automated tests were added: this repo has no test runner or `test` script, and
`npm run lint` is still unconfigured. `system-architecture.md` §12.12 rule 12
requires tests for offline capture, reconnection, retries, partial batches and
restarts — that remains the highest-value next step, and the synchronization
queue was deliberately written as pure, injectable functions to make it testable
without a device.

## 7. Configuration

See `.env.example`. All API configuration is environment-driven; no URL is
hardcoded in a feature. Every `EXPO_PUBLIC_*` value is inlined into the bundle and
must never hold a secret.

Native modules were added (`expo-location`, `expo-sqlite`, `expo-secure-store`,
NetInfo), so Expo Go is not sufficient: use `npx expo run:ios` / `run:android` or
a development build. Background location remains disabled in `app.json`.
