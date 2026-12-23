# Next.js App Router: rendering, components, routing

Written against Next.js 16 (React 19.2, Node.js 20.9+). Next.js changes its caching and file
conventions between majors, so read the project's `package.json` first, and for exact current
signatures query Context7 for `/vercel/next.js` with the project's version. This file holds the
decisions and the mistakes that do not change.

## Contents

- When Next.js is the right stack
- Server and Client Components
- File conventions
- Request data is asynchronous
- Streaming and the three states
- Metadata and SEO
- `proxy.ts`
- Environment variables
- Project structure
- Starting a project
- Debugging checklist

## When Next.js is the right stack

| Need | Stack |
|---|---|
| Content that search engines or link previews must read (marketing, catalogue, blog, docs) | Next.js |
| First paint must show real content on a slow device or connection | Next.js |
| Pages differ per user but the shell is the same for everyone | Next.js (static shell, streamed holes) |
| The app sits behind a login and nobody indexes it (dashboard, back office, editor) | Vite SPA |
| The team already runs a separate API and wants static hosting | Vite SPA |
| Heavy client interactivity on one screen (canvas, node editor) | Either; the screen is a Client Component in Next.js |

A project that already has a stack keeps it. Moving an existing project between the two is a
stack change: put the trade-off to the owner and do not start it inside a feature task.

## Server and Client Components

Every component under `app/` is a Server Component unless its file starts with `'use client'`.

| | Server Component | Client Component |
|---|---|---|
| Runs | on the server only; its code is not sent to the browser | on the server for the first HTML, then in the browser |
| Can | `await` data, read the database through the data layer, use secrets | use state, effects, event handlers, browser APIs, context |
| Cannot | use hooks, event handlers, `window` | be `async`, import `server-only` code, read secrets |

Rules that prevent most problems:

1. **Put `'use client'` as low as possible.** The directive marks a boundary: every module the
   file imports joins the browser bundle. Mark the button, not the page.
2. **Pass Server Components through as `children`.** A Client Component cannot import a Server
   Component, but it can render one it receives as a prop. A client-side provider or layout shell
   wraps server content that way without pulling it into the bundle.

   ```tsx
   // app/layout.tsx (server)
   export default function RootLayout({ children }: { children: React.ReactNode }) {
     return (
       <html lang="en">
         <body>
           <Providers>{children}</Providers> {/* Providers is 'use client' */}
         </body>
       </html>
     )
   }
   ```
3. **Props that cross the boundary must be serializable.** Plain objects, arrays, strings, numbers,
   dates, promises and Server Functions cross. Class instances and ordinary functions do not.
4. **Never pass a whole record to a Client Component.** Everything passed is visible in the page
   source. Select the fields the component shows.
5. **Guard server code.** A module that reads the database or a secret starts with
   `import 'server-only'`, so importing it from a Client Component fails the build and does not
   leak.

A hydration mismatch means the server HTML and the first client render differ. The usual causes:
`Date.now()`, `Math.random()`, `window` or `localStorage` read during render, locale-dependent
formatting, and invalid HTML nesting (`<div>` inside `<p>`). Move the browser-only value into an
effect, or render that part only on the client.

## File conventions

| File | Role |
|---|---|
| `layout.tsx` | Shared UI that keeps its state across navigation. The root layout owns `<html>` and `<body>`. |
| `page.tsx` | The route's own UI. A folder is only a route when it has one. |
| `loading.tsx` | The fallback shown while the page streams (a Suspense boundary around the page). |
| `error.tsx` | The error boundary for the segment. Must be a Client Component. |
| `not-found.tsx` | Shown when `notFound()` is called in the segment. |
| `route.ts` | An HTTP endpoint. Cannot sit in the same folder as `page.tsx`. |
| `default.tsx` | The fallback of a parallel route slot. |
| `proxy.ts` | Runs before a request is routed (project root or `src/`). Named `middleware.ts` before version 16. |

Folder names: `[id]` is a dynamic segment, `[...slug]` catches the rest, `(group)` groups routes
without adding to the URL, `_folder` is private, `@slot` is a parallel route.

Navigate with `<Link>` and `useRouter` from `next/navigation`, not from `next/router`, which is
the Pages Router. Use `redirect()` and `notFound()` on the server.

## Request data is asynchronous

`params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` are promises. Synchronous
access was removed in version 16.

```tsx
export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { id } = await params
  const { tab = 'details' } = await searchParams
  // ...
}
```

In a Client Component, read them with `useParams()` and `useSearchParams()`, or unwrap a promise
prop with React's `use()`. A component that calls `useSearchParams()` needs a `<Suspense>`
boundary above it, or the build fails for prerendered routes.

## Streaming and the three states

The server sends the shell at once and streams each `<Suspense>` boundary when its data is ready.
The loading, error and empty states of the SPA apply here with different tools:

| State | Tool |
|---|---|
| Loading | `loading.tsx` for the page, `<Suspense fallback>` around each slow part. The skeleton matches the final layout. |
| Error | `error.tsx` for the segment, with a retry. Expected failures (validation, not found) are returned or routed, not thrown. |
| Empty | Rendered by the component from the data. |

Start independent requests together and let each part stream on its own. Awaiting them one after
another in the page makes the slowest request block everything:

```tsx
export default function Dashboard() {
  return (
    <>
      <Suspense fallback={<StatsSkeleton />}><Stats /></Suspense>
      <Suspense fallback={<OrdersSkeleton />}><RecentOrders /></Suspense>
    </>
  )
}
```

## Metadata and SEO

Export `metadata` for static values or `generateMetadata` when they depend on data. Use the file
conventions for the rest: `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, `icon.png`.
`generateMetadata` and the page can call the same cached data function; the request is made once.

Use `next/image` for images (set `sizes`, and `priority` on the image that is the largest paint)
and `next/font` for fonts. Both remove layout shift that otherwise has to be fixed by hand.

## `proxy.ts`

It runs on every matching request, before routing, on the Node.js runtime. Use it for redirects,
rewrites, locale detection, headers, and an optimistic "is there a session cookie" check that
sends a visitor to the login page.

It is not the authorization layer. A matcher that misses a path leaves that path open, and Server
Functions and route handlers are reached directly. Check the session again where the data is read
or changed (see `references/nextjs-data-mutations.md`). Keep it fast: no database query per
request.

## Environment variables

- Only a variable prefixed `NEXT_PUBLIC_` reaches the browser, and its value is fixed into the
  bundle at build time. One image promoted through several environments cannot change it.
- Everything else exists on the server only. Read it in server code and pass the result down.
- Validate the environment once at start-up with a Zod schema, and fail the build on a missing
  variable.

## Project structure

```
src/
  app/                      routes only: page, layout, loading, error, route handlers
    (marketing)/
    (app)/dashboard/
  features/<feature>/       components, actions.ts, queries.ts, schema.ts
  components/ui/            shared primitives (shadcn/ui)
  lib/                      db, auth, env, shared helpers
  proxy.ts
```

Keep `app/` thin: a page reads its params, calls the feature's query functions and composes
components. Logic that sits in `page.tsx` cannot be tested or reused.

## Starting a project

Run `scripts/scaffold-next.sh <app-name>`. It calls the official generator, so the configuration
is never hand-written, and adds Zod, `server-only`, a validated `src/lib/env.ts`, Vitest (with a
stand-in for `server-only` so server modules can be unit tested) and the folders above.

Then add shadcn/ui (`npx shadcn@latest init`) and Playwright. In an existing project do not generate
anything: read `next.config.*`, `package.json` and two existing routes, and follow them.

The Pages Router (`pages/`, `getServerSideProps`) is the older model. Work inside it when the
project uses it, with `references/nextjs-pages-router.md`, and do not mix its APIs into `app/`.
Migrating a project off it is a stack change for the owner to decide.

## Debugging checklist

- [ ] Does it reproduce in `next build && next start`? Dev renders everything on demand, so a
      caching or prerendering bug only shows in a production build.
- [ ] "You're importing a component that needs `useState`": the file, or the one that imports it,
      is missing `'use client'`.
- [ ] Hydration mismatch: a browser-only or time-dependent value is read during render.
- [ ] Data is stale after a mutation: the action did not invalidate the tag or path it changed.
- [ ] A value is `undefined` in the browser: the variable is not prefixed `NEXT_PUBLIC_`, or it
      was not set when the bundle was built.
- [ ] The build fails on a route that reads cookies or headers: with Cache Components on, that
      read has to sit under a `<Suspense>` boundary.
- [ ] A page that should be static renders on every request: something above it reads request
      data. The build output lists each route's rendering mode.
- [ ] The client bundle grew: a `'use client'` file imports a heavy module. Move the directive
      down, or load the module with `next/dynamic`.
