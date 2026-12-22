# Spendify web

The Spendify web app: the marketing site, login and signup, and the product
under `/app`. It talks to the Spendify API (the NestJS `backend` repo) for
everything that needs data.

- Next.js 16 App Router with Cache Components and Partial Prefetching
- React 19, TypeScript, Tailwind CSS 4
- shadcn/ui (`base-nova` style on Base UI), every component in `components/ui`
- react-hook-form with the API's shared Zod contracts

## Getting started

You need Node 20.9 or newer (CI uses 26) and the API running locally. See the
backend README for the database and API setup.

```bash
npm install
cp .env.example .env.local   # optional: the defaults suit a local API
npm run dev                  # http://localhost:3000
```

`APP_ORIGIN` must match the API's `APP_ORIGIN`. The session check in
`proxy.ts` fetches the API's public key from `/api/auth/jwks` unless
`JWT_PUBLIC_KEY` is set.

| Variable | Purpose |
| --- | --- |
| `API_ORIGIN` | Where the API listens. `/api/*` is rewritten there and server code calls it directly. Default `http://localhost:3333`. |
| `APP_ORIGIN` | This app's public origin, sent as `Origin` on server-side refreshes. Default `http://localhost:3000`. |
| `JWT_PUBLIC_KEY` | Optional. The API's ES256 public key (its `JWT_PUBLIC_KEY`, one line with literal `\n`), so `proxy.ts` checks the access cookie without fetching `/api/auth/jwks`. |
| `NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN` | Optional. Analytics stays off without it. |

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (`eslint-config-next`) |
| `npm run typecheck` | `next typegen` then `tsc --noEmit` |
| `npm run contracts:sync` | Copy `../backend/src/contracts` into `lib/contracts`; add `-- --check` to only verify |

## How sessions work

The API owns sessions. It sets two HttpOnly cookies: `sp_at`, a 15-minute
ES256 access token on `/`, and `sp_rt`, a 30-day rotating refresh token that
the browser only sends to `/api/auth`.

- The browser calls the API through this origin (`/api/*` rewrite), so the
  cookies are first-party. `lib/api/client.ts` refreshes once on a 401 and
  retries.
- `proxy.ts` checks `sp_at` before rendering `/app/*`. When it's missing or
  expired, the request goes to `/api/auth/resume`, a route handler that can
  see `sp_rt` because of its path. It rotates the session and continues, or
  sends the visitor to `/login`.
- `lib/session.ts` reads the user with `'use cache: private'`. The `/app`
  layout passes the session promise to client components through
  `SessionProvider`, and consumers render behind `<Suspense>`.
- Logging in, signing up and logging out end with a full page load so no
  cached render from the previous session survives.

## Layout

```
app/
  (marketing)/   home, features, about, help, opensource, sponsor, brand-assets
  (auth)/        login, signup
  (product)/app/ dashboard (+ reports, budgets, schedules, invoices), settings
  api/auth/resume/route.ts
components/      app shell, marketing, auth forms, ui/ (shadcn)
lib/             api client, session, contracts (synced), site config
proxy.ts
```

