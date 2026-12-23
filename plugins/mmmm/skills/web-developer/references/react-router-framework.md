# React Router framework mode (and Remix)

For projects that have `react-router.config.ts` and `app/routes.ts`, or a Remix v2 project.
Checked against the React Router 7 documentation. For exact current APIs query Context7 for
`/remix-run/react-router` with the project's version.

## Contents

- What it is, and Remix
- Rendering strategy
- Routes
- Route modules
- Mutations
- Server-only code and auth
- Three states
- Testing and deployment
- Debugging checklist

## What it is, and Remix

React Router has three modes: declarative, data, and framework. Framework mode is a Vite plugin
around the data router that adds file conventions, generated types, code splitting per route, and
server rendering. It is the continuation of Remix: Remix v2 projects upgrade to React Router 7 by
changing imports (`@remix-run/*` to `react-router` and `@react-router/*`), and the concepts below
(loader, action, `<Form>`, fetcher) are the same in both. In a Remix v2 project, keep its imports
and conventions until the owner decides the upgrade.

A project that uses React Router only as a client router inside a Vite SPA is not framework mode:
use `references/routing.md` and the SPA references.

## Rendering strategy

Set once in `react-router.config.ts`, and recorded in `docs/overview/tech-stack.md`:

```ts
import type { Config } from '@react-router/dev/config'

export default {
  ssr: true,                       // false builds a client-only SPA
  prerender: ['/', '/about'],      // these paths are built as static HTML
} satisfies Config
```

| `ssr` | `prerender` | Result |
|---|---|---|
| `true` | none | Every request is rendered by a server. Needs a server runtime. |
| `true` | some paths | Those paths are static files, the rest are rendered per request. |
| `false` | none or some | A static SPA. `loader` and `action` cannot run at request time; only `clientLoader` / `clientAction` do, plus loaders of prerendered paths at build time. |

Changing `ssr` changes where every loader runs and what hosting is needed. It is a stack decision
for the owner.

## Routes

Routes are declared in `app/routes.ts`. File-system routing is an opt-in helper
(`@react-router/fs-routes`), so read the file before assuming a convention.

```ts
import { type RouteConfig, index, layout, route } from '@react-router/dev/routes'

export default [
  index('./home.tsx'),
  layout('./dashboard/layout.tsx', [
    route('projects', './dashboard/projects.tsx'),
    route('projects/:id', './dashboard/project.tsx'),
  ]),
] satisfies RouteConfig
```

## Route modules

A route file exports its data functions and its component. Types are generated per route into
`./+types/<file>`; import them and do not hand-write param or loader types.

```tsx
import type { Route } from './+types/project'
import { data, redirect } from 'react-router'

export async function loader({ params, request }: Route.LoaderArgs) {
  const user = await requireUser(request)          // throws a redirect when signed out
  const project = await getProject(params.id, user)
  if (!project) throw data('Not found', { status: 404 })
  return { project }                               // only what the UI shows
}

export function meta({ data }: Route.MetaArgs) {
  return [{ title: data?.project.name ?? 'Project' }]
}

export default function Project({ loaderData }: Route.ComponentProps) {
  return <h1>{loaderData.project.name}</h1>
}
```

| Export | Runs | Use |
|---|---|---|
| `loader` | Server (or at build time for prerendered paths) | Read data for the route. Its code and imports stay out of the browser bundle. |
| `clientLoader` | Browser | Data that only the browser has, or a client cache. With `clientLoader.hydrate = true as const` it also runs on first load, and the route needs a `HydrateFallback`. |
| `action` / `clientAction` | Server / browser | Mutations. |
| `ErrorBoundary` | Both | Rendered when the loader, action or component throws. |
| `headers`, `meta`, `links` | Server | Response headers and document head. |
| `shouldRevalidate` | Browser | Opt a route out of reloading after an action. |

Loaders of nested routes run in parallel. Do not fetch in a parent and wait for it in a child:
each route reads what it needs. Return a promise without awaiting it to stream a slow part, and
render it with `<Suspense>` and `<Await>`.

## Mutations

Use a form and an `action`, not a fetch in a handler. After an action completes, every loader on
the page runs again, so the UI is current without hand-written cache invalidation.

```tsx
export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request)
  const parsed = RenameSchema.safeParse(Object.fromEntries(await request.formData()))
  if (!parsed.success) return data({ errors: parsed.error.flatten().fieldErrors }, { status: 400 })
  await renameProject(params.id, parsed.data.name, user)   // checks ownership inside
  return redirect(`/projects/${params.id}`)
}
```

- `<Form method="post">` navigates and works before JavaScript loads. Read the result with
  `actionData` from the component props.
- `useFetcher()` submits without navigating: inline edits, like buttons, anything in a list. Its
  `fetcher.state` and `fetcher.formData` give pending and optimistic UI.
- An `action` is a public endpoint. It checks the session and the ownership itself and validates
  the form data with Zod, whatever the loader of the same route checked.
- TanStack Query is rarely needed here: loaders are the server-state layer. Do not add it beside
  them without a reason the owner has accepted.

## Server-only code and auth

- Name a module `*.server.ts` (or put it in a `.server/` folder) and the build fails if it is
  imported into browser code. Database access, secrets and session storage live there.
- Sessions use the cookie session storage API (`createCookieSessionStorage`): `httpOnly`,
  `secure`, `sameSite: 'lax'`, a secret from the environment.
- Put the check in one `requireUser(request)` helper that throws `redirect('/login')`, and call it
  in every loader and action that needs it. A parent route's loader does not protect its
  children's loaders: they run in parallel and are reachable on their own. Middleware exists in
  recent versions; check the project's version before relying on it for this.
- Only variables read in server code stay secret. Vite's `import.meta.env.VITE_*` rules apply to
  browser code.

## Three states

| State | Tool |
|---|---|
| Loading | `useNavigation().state` for a global pending bar, `HydrateFallback` for client loaders, `<Suspense>` + `<Await>` for streamed data |
| Error | The route's `ErrorBoundary`, with `isRouteErrorResponse(error)` to tell a thrown 404 from a crash |
| Empty | Rendered by the component from `loaderData` |

## Testing and deployment

- Loaders and actions are functions of a `Request`: unit test them with Vitest by passing
  `new Request(url, { method, body })`, with the data layer mocked.
- Components that use router hooks render under `createRoutesStub` in tests.
- End-to-end with Playwright against the built server (`react-router build`, then
  `react-router-serve` or the project's own server).
- `ssr: true` deploys a server build (Node, or the adapter for the host); `ssr: false` deploys the
  static `build/client` folder with SPA fallback to `index.html`.
- Run `react-router typegen` (or the dev server) before type-checking in CI, or the `+types`
  imports do not exist.

## Debugging checklist

- [ ] Type errors on `./+types/...`: types were not generated; run typegen.
- [ ] Server code in the browser bundle, or a "server-only module referenced by client" build
      error: the module is not named `.server`, or it is imported by the component, not only by
      the loader.
- [ ] `loader` never runs: the project is `ssr: false` and the path is not prerendered.
- [ ] Data is stale after a mutation: the mutation bypassed `action` (a raw `fetch`), so nothing
      revalidated; or `shouldRevalidate` returns false.
- [ ] Hydration mismatch with a `clientLoader`: `hydrate` is set without a `HydrateFallback`.
- [ ] A redirect inside `try/catch` is swallowed: `redirect` works by throwing a `Response`.
