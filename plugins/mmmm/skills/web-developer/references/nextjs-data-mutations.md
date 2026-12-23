# Next.js App Router: data, caching, mutations, tests, deployment

Written against Next.js 16. Caching is the part of Next.js that changes most between majors:
check the project's version and whether `cacheComponents` is set in `next.config.*` before
writing any caching code, and query Context7 for `/vercel/next.js` for exact signatures.

## Contents

- Reading data
- Caching
- Mutations: Server Functions
- Forms
- Authorization
- Route handlers
- When to use TanStack Query
- Testing
- Build and deployment

## Reading data

Fetch in Server Components, through a data layer, not in the page and not in an effect.

```ts
// src/features/products/queries.ts
import 'server-only'
import { cache } from 'react'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

// cache() makes repeated calls within one request return the same result, so the page,
// generateMetadata and a nested component can all call it without a second query.
export const getProduct = cache(async (id: string) => {
  const session = await getSession()
  const product = await db.product.findUnique({ where: { id } })
  if (!product || product.orgId !== session?.orgId) return null
  // Return the fields the UI shows, not the row.
  return { id: product.id, name: product.name, price: product.price }
})
```

The data layer is the only code that touches the database or a backend with credentials. It
checks who is asking, and returns objects that are safe to render. Validate what an external API
returns with a Zod schema here, as at the fetch boundary of an SPA.

A page that needs several independent results starts them together (`Promise.all`), or gives each
its own component under `<Suspense>` so they stream separately.

## Caching

Two models exist. Find out which the project uses and follow it.

**Cache Components (`cacheComponents: true`, the model for new projects).** Nothing is cached
unless marked. A route is prerendered as a static shell; anything that reads request data
(`cookies()`, `headers()`, `searchParams`) or uncached data has to sit under `<Suspense>` and
streams in at request time.

```ts
import { cacheLife, cacheTag } from 'next/cache'

export async function getCatalogue() {
  'use cache'
  cacheLife('hours')      // how long it may be served
  cacheTag('catalogue')   // the name a mutation invalidates
  return db.product.findMany({ where: { published: true } })
}
```

- Mark the function, component or page that is the same for everyone. Arguments become part of
  the cache key.
- A cached function cannot read `cookies()` or `headers()`. Read them outside and pass the value
  in as an argument. Never cache per-user data under a key that does not contain the user.
- Give every cached read a tag at the time it is written. A cache without a tag can only be
  cleared by waiting.

**The earlier model (no `cacheComponents`).** Routes are static or dynamic as a whole, decided by
what they read. `fetch` takes `{ next: { revalidate, tags } }` or `{ cache: 'no-store' }`, and a
segment can export `revalidate` or `dynamic`. Do not add `'use cache'` to such a project; turning
Cache Components on changes every route and is the owner's decision.

**Invalidating** after a mutation, in either model: name the tag or the path that changed
(version 16; all from `next/cache`):

| Call | Effect | Where |
|---|---|---|
| `updateTag('posts')` | Expires the tag now. The render that follows the action waits for fresh data, so the user sees their own change. | Server Functions only; it throws in a route handler |
| `revalidateTag('posts', 'max')` | Marks the tag stale: the next reads get the old value while a fresh one is fetched. The second argument is a cache-life profile; leaving it out is the legacy behaviour. | Server Functions and route handlers (webhooks) |
| `revalidatePath('/posts')` | Invalidates one route; takes an optional `'page'` or `'layout'`. | Both |
| `refresh()` | Re-renders the current route without invalidating any cache. For state that lives outside the cache. | Server Functions only |

In version 15 and earlier `revalidateTag` takes the tag alone and `updateTag` does not exist.

## Mutations: Server Functions

A function marked `'use server'` can be called from the browser. That makes each one a public
HTTP endpoint: anyone can call it with any arguments, whatever the page that renders its form
checked.

```ts
// src/features/posts/actions.ts
'use server'

import { z } from 'zod'
import { updateTag } from 'next/cache'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'

const CreatePost = z.object({ title: z.string().min(1).max(120), body: z.string().min(1) })

export type FormState = { errors?: Record<string, string[]>; message?: string }

export async function createPost(_prev: FormState, formData: FormData): Promise<FormState> {
  // 1. Who is calling
  const session = await getSession()
  if (!session) return { message: 'Sign in to post.' }

  // 2. What they sent
  const parsed = CreatePost.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors }

  // 3. Change, then invalidate what the change affects
  await db.post.create({ data: { ...parsed.data, authorId: session.userId } })
  updateTag('posts')
  return { message: 'Posted.' }
}
```

Every Server Function does these in order: authenticate, authorize against the record it touches,
validate the input, mutate, invalidate. Further rules:

- Take the user's identity from the session, never from an argument or a hidden field.
- Return expected failures as state. Throw only for what the error boundary should handle.
- `redirect()` works by throwing, so call it after the `try` block, not inside it.
- A value captured from the surrounding component by an inline action is sent to the browser and
  back. Do not close over secrets.
- Server Functions are for mutations. They run one at a time per client, so reading data through
  them is slow; read in Server Components.

## Forms

```tsx
'use client'

import { useActionState } from 'react'
import { createPost, type FormState } from './actions'

export function PostForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createPost, {})
  return (
    <form action={formAction}>
      <label htmlFor="title">Title</label>
      <input id="title" name="title" aria-describedby="title-error" required />
      <p id="title-error" aria-live="polite">{state.errors?.title?.[0]}</p>
      <button disabled={pending}>Post</button>
      <p aria-live="polite">{state.message}</p>
    </form>
  )
}
```

A form whose `action` is a Server Function submits before JavaScript has loaded. Share one Zod
schema between the form and the action: client validation is for the user's convenience, and the
action validates again because it can be called without the form.

Use React Hook Form (`references/forms.md`) when the form needs field arrays, dependent fields or
validation while typing; call the Server Function from its submit handler. Use `useOptimistic`
when the result should show before the server answers.

## Authorization

Check at every place data is read or changed, because each is reachable on its own:

| Place | Check |
|---|---|
| `proxy.ts` | Optimistic only: redirect a visitor without a session cookie. Not a security boundary. |
| Layout | Do not rely on it. A layout is not rendered again on navigation between its pages. |
| Page / Server Component | Through the data layer, which checks the session for each read. |
| Server Function | Its own session and ownership check, every time. |
| Route handler | Its own session and ownership check, every time. |

Put the session lookup in one function wrapped in React's `cache()`, so the repeated checks cost
one lookup per request.

## Route handlers

Write a `route.ts` when something other than this app's own UI calls it: a webhook, a mobile
client, an OAuth callback, a file download. The app's own components read through the data layer
and change data through Server Functions; a Server Component that fetches the app's own route
handler adds a network hop for nothing. Verify a webhook's signature against the raw body before
parsing it.

When the project has a separate backend, the Next.js server calls it from the data layer, with
credentials that stay on the server. Business rules stay in the backend
(`software-engineer-backend`).

## When to use TanStack Query

Not for the first load of a page. Use it for client-driven data: polling, infinite scroll,
search-as-you-type, and data shared by distant Client Components. Create the `QueryClient` per
request on the server, prefetch in a Server Component and pass the dehydrated state through
`HydrationBoundary`; a single module-level client would leak one user's data to the next.

Client state rules are the same as in an SPA (`references/state.md`), with one addition: a store
is created per request, never at module level on the server. Prefer the URL (`searchParams`) for
filters, tabs and pagination, so the server can render the right state.

## Testing

| What | How |
|---|---|
| Schemas, data layer functions, Server Functions | Vitest, as plain functions. Mock the session and the database boundary. |
| Client Components and synchronous Server Components | Vitest + React Testing Library (`references/testing.md`). |
| `async` Server Components, streaming, caching, `proxy.ts`, redirects | Playwright against `next build && next start`. Unit test tools do not render async Server Components reliably. |

Run end-to-end tests against a production build. The dev server does not cache or prerender, so
it hides the bugs these tests exist to find.

## Build and deployment

- `next build` type-checks and prerenders. Read its route table: it shows which routes are
  static, partially prerendered or dynamic. A route in the wrong column is a bug to fix before
  release.
- Version 16 builds with Turbopack and no longer runs lint during the build; run the project's
  lint command in the gate.
- **A Node.js server or container:** set `output: 'standalone'` and copy `.next/standalone`,
  `.next/static` and `public` into the image. With more than one instance, the default cache is
  per instance: configure a shared cache handler, or invalidations reach one instance only.
- **A static export** (`output: 'export'`) has no server: no Server Functions, no request-time
  rendering, no `proxy.ts`. If that is the target, a Vite SPA is usually the simpler stack.
- **A platform** (Vercel and similar) handles the cache and image optimization itself. Check the
  limits of its function runtime before relying on long requests.
- Containers, pipelines and infrastructure belong to `devops-engineer`.

Before a release, measure the pages that matter in a production build: largest contentful paint,
layout shift, and the size of the client JavaScript per route.
