# TanStack Start

For projects whose `vite.config.ts` uses the `tanstackStart()` plugin. Start is TanStack Router
plus server rendering and server functions, built on Vite. Checked against the documentation of
the first stable release (`@tanstack/react-start` 1.169); the API changed during the release
candidates, so for exact names query Context7 for `/tanstack/router` with the project's version.

## Contents

- What it adds to a Vite SPA
- Setup
- Routes and loaders
- Server functions
- Middleware and auth
- Server routes
- Rendering modes
- Environment and server-only code
- Testing and deployment
- Debugging checklist

## What it adds to a Vite SPA

Everything in `references/routing.md` (file routes, typed search params, loaders, lazy routes)
and `references/data-fetching.md` (TanStack Query) still applies. Start adds:

- the first render happens on the server, then the app hydrates and behaves as an SPA;
- `createServerFn`: a function that runs only on the server and is called like a function;
- server routes: HTTP endpoints in the route tree;
- prerendering and per-route control of server rendering.

The main difference from Next.js: there are no Server Components by default. Every component is
isomorphic (runs on the server for the first HTML, then in the browser), and the server boundary
is the function, not the component.

## Setup

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    tanstackStart(),
    viteReact(), // must come after the Start plugin
  ],
})
```

Start a project with the official generator named in the Start documentation, not by hand.
Routes live in `src/routes/`, the root document in `src/routes/__root.tsx`, the router in
`src/router.tsx`.

## Routes and loaders

**A route `loader` is isomorphic.** It runs on the server for the first request and in the browser
on later navigations. It therefore cannot touch the database or a secret directly. It calls a
server function, which is the only place server-only work happens.

```tsx
// src/routes/projects.$id.tsx
import { createFileRoute, notFound } from '@tanstack/react-router'
import { getProject } from '@/features/projects/projects.functions'

export const Route = createFileRoute('/projects/$id')({
  loader: async ({ params }) => {
    const project = await getProject({ data: { id: params.id } })
    if (!project) throw notFound()
    return { project }
  },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData?.project.name }] }),
  component: ProjectPage,
})

function ProjectPage() {
  const { project } = Route.useLoaderData()
  return <h1>{project.name}</h1>
}
```

With TanStack Query, the loader calls `queryClient.ensureQueryData(options)` and the component
uses `useSuspenseQuery(options)`; the query function is the server function. Create the query
client per request in the router factory, never at module level.

## Server functions

```ts
// src/features/projects/projects.functions.ts
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const renameProject = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string(), name: z.string().min(1).max(80) }))
  .handler(async ({ data }) => {
    const user = await requireUser()                    // reads the session cookie on the server
    await projects.rename(data.id, data.name, user)     // checks ownership inside
    return { ok: true }
  })
```

- **A server function is a public HTTP endpoint.** Anyone can call it with any payload. Each one
  validates its input, gets the session itself, and checks ownership of what it touches.
- Use `method: 'GET'` for reads and `'POST'` for anything that changes data.
- The validator method was renamed during the release candidates (`validator`, `inputValidator`).
  Use the name the project's version has, and check before writing.
- Call it from a loader, an event handler, or `useMutation`. After a mutation, invalidate what
  changed: `router.invalidate()` for loader data, `queryClient.invalidateQueries()` for queries.
  Nothing revalidates by itself.
- Throw `redirect()` and `notFound()` from inside a handler; they travel to the client router.
- Return plain data, and only the fields the UI shows.

## Middleware and auth

`createMiddleware` composes around server functions (and requests): put the session lookup in one
middleware that adds the user to the context, and attach it to every function that needs a user.
A route's `beforeLoad` can redirect a signed-out visitor, but it is isomorphic and guards
navigation only; the server functions behind the page are still reachable directly and carry the
real check.

## Server routes

An endpoint for non-UI callers (webhooks, OAuth callbacks, file downloads) is a route with
`server.handlers`:

```ts
// src/routes/api/webhooks.stripe.ts
export const Route = createFileRoute('/api/webhooks/stripe')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text() // raw body, for the signature check
        // verify, then handle
        return new Response(null, { status: 204 })
      },
    },
  },
})
```

The app's own UI calls server functions, not these routes.

## Rendering modes

- **Per route:** the `ssr` route option turns server rendering off (`false`) or renders only the
  data on the server (`'data-only'`) for a route whose component needs the browser (canvas, a
  node editor). A route rendered on the client needs a pending component.
- **Prerendering:** `tanstackStart({ prerender: { enabled: true, crawlLinks: true } })` builds
  static HTML for the discovered paths at build time.
- **SPA mode** ships a shell only. If the whole app is in SPA mode with no server functions, it is
  a Vite SPA with extra parts; say so.

## Environment and server-only code

- Vite rules apply in isomorphic code: only `VITE_` variables reach the browser. Read secrets with
  `process.env` inside server functions, middleware and server routes only.
- Code inside a server function's handler is removed from the browser bundle, but a module
  imported at the top of a shared file is not automatically. Keep database clients and secrets in
  files that only server functions import (the project's `*.server.ts` or `.functions.ts`
  convention), and check the built client bundle when in doubt.

## Testing and deployment

- Unit test the logic a server function calls (the data layer) as plain functions; keep handlers
  thin so there is little left to test in them.
- Components test as in `references/testing.md`, with a test router.
- End-to-end with Playwright against the built server, because hydration and server functions do
  not exist in a component test.
- `vite build` produces a server bundle for the configured target. The hosting target (Node,
  a serverless or edge platform) is set in the Vite config and recorded in
  `docs/overview/tech-stack.md`; `devops-engineer` owns the pipeline.

## Debugging checklist

- [ ] "window is not defined" or a browser API failing on the server: a component or loader is
      isomorphic. Move the browser-only part into an effect, or set `ssr: false` on that route.
- [ ] A database client or secret in the browser bundle: it is imported by a file that browser
      code also imports. Move it behind a server function.
- [ ] A loader works on first load and fails on navigation (or the reverse): it does server-only
      work directly; it must call a server function.
- [ ] Data is stale after a mutation: nothing was invalidated.
- [ ] Hydration mismatch: a value differs between server and browser (time, locale, random,
      `localStorage`).
- [ ] The React plugin is listed before `tanstackStart()` in `vite.config.ts`.
