# Astro with React islands

For projects that have `astro.config.*`. Checked against the Astro 5 documentation. For exact
current APIs query Context7 for `/withastro/docs` with the project's version.

## Contents

- What Astro is for
- Islands: what ships to the browser
- React inside Astro
- Rendering: static, on demand, server islands
- Content collections
- Forms and mutations: Actions
- Middleware, env, styling
- Testing and deployment
- Debugging checklist

## What Astro is for

Astro renders pages to HTML on the server (or at build time) and ships no JavaScript unless a
component asks for it. It fits content-first sites: marketing, documentation, blogs, catalogues.
It is the wrong base for an application that is interactive on every screen: when most of a page
is one React island with client routing inside it, the project wants a Vite SPA or Next.js. Say
so; do not build an SPA inside an island.

Pages and layouts are `.astro` files. React is one of several UI frameworks that can be added
(`npx astro add react`), and it is used for the interactive parts only.

## Islands: what ships to the browser

A React component used in an `.astro` file renders to HTML on the server and is **not
interactive** unless it has a `client:` directive. That is the default, and it is the most common
source of "my button does nothing".

| Directive | Hydrates | Use for |
|---|---|---|
| none | never | Anything that only displays. Zero JavaScript. |
| `client:load` | at page load | What the visitor uses at once (header menu, search box) |
| `client:idle` | when the browser is idle | Lower-priority widgets |
| `client:visible` | when scrolled into view | Anything below the fold (carousel, comments) |
| `client:media="(max-width: 768px)"` | when the query matches | Mobile-only UI |
| `client:only="react"` | never rendered on the server | Components that need `window` to render at all |

Choose the latest directive that still works. `client:load` on everything gives back the bundle
Astro exists to avoid.

## React inside Astro

- **Each island is its own React root.** Context does not cross islands: a provider in one island
  is invisible to another. Share state between islands with a small store outside React
  (nanostores with `@nanostores/react`), or keep the related UI inside one island.
- **Props from `.astro` to an island must be serializable.** Functions cannot be passed. Pass
  data, and define handlers inside the component.
- `.astro` markup passed as children arrives as static HTML in `children`; it is not a React tree.
- Fetch the data in the `.astro` frontmatter (it runs on the server) and pass it as props. An
  island fetches on its own only for data that changes after load.
- A `.astro` component can import a React component; a React component cannot import a `.astro`
  component.

```astro
---
// src/pages/products/[slug].astro
import Layout from '@/layouts/Layout.astro'
import AddToCart from '@/components/AddToCart.tsx'
import { getProduct } from '@/lib/products'

const product = await getProduct(Astro.params.slug)
if (!product) return Astro.redirect('/404')
---
<Layout title={product.name}>
  <h1>{product.name}</h1>
  <AddToCart client:visible productId={product.id} price={product.price} />
</Layout>
```

## Rendering: static, on demand, server islands

- **Static is the default** (`output: 'static'`): every page is built to HTML. A dynamic route
  exports `getStaticPaths()`.
- **One page on demand:** `export const prerender = false` in that page. It needs an adapter
  (`@astrojs/node`, or the host's). The rest of the site stays static.
- **Mostly on demand:** `output: 'server'` reverses the default; a page opts back in with
  `export const prerender = true`.
- **Server islands:** `<Avatar server:defer />` on an `.astro` component renders that component
  on demand, after the static page has been served, with a fallback slot shown meanwhile. Use it
  for the personalized corner of an otherwise cacheable page (cart count, user menu).

Reading cookies, headers or the session (`Astro.cookies`, `Astro.request`) only works in a page
or island that is rendered on demand. In a prerendered page it runs at build time and sees
nothing.

## Content collections

Markdown, MDX or remote content gets a schema, so a missing field fails the build and not the
page. Collections are defined in `src/content.config.ts` with a loader and a Zod schema, and read
with `getCollection()` / `getEntry()` from `astro:content`. Validate at this boundary, as at the
fetch boundary of an SPA. The file location and the loader API changed in version 5; follow the
form the project uses.

## Forms and mutations: Actions

Astro Actions are typed server functions with built-in input validation, defined in
`src/actions/index.ts` and called from a form or from an island:

```ts
import { defineAction, ActionError } from 'astro:actions'
import { z } from 'astro:schema' // the Zod export differs by version; use the project's

export const server = {
  subscribe: defineAction({
    accept: 'form',
    input: z.object({ email: z.string().email() }),
    handler: async ({ email }, context) => {
      const user = context.locals.user
      if (!user) throw new ActionError({ code: 'UNAUTHORIZED' })
      await newsletter.subscribe(email, user.id)
      return { ok: true }
    },
  }),
}
```

An action is a public endpoint: the input schema validates, and the handler checks the session
itself. Actions and API endpoints (`src/pages/api/*.ts`) need on-demand rendering and an adapter.

## Middleware, env, styling

- `src/middleware.ts` runs for on-demand requests (and at build time for prerendered pages). Use
  it to load the session into `context.locals`. As everywhere, it is not the authorization layer
  for actions and endpoints.
- Only variables prefixed `PUBLIC_` reach the browser. Prefer the typed `astro:env` schema where
  the project has it.
- Tailwind v4 is added through the Vite plugin (`@tailwindcss/vite`) in `astro.config.*`.
  `<style>` in an `.astro` file is scoped to that component. shadcn/ui components work as React
  islands; the ones with state need a `client:` directive on the island that contains them.
- View transitions (`<ClientRouter />`) keep the page alive between navigations. Scripts and
  island state then need the lifecycle events; check that before adding it to an existing site.

## Testing and deployment

- React islands test with Vitest and React Testing Library (`references/testing.md`); use
  `getViteConfig` from `astro/config` in `vitest.config.ts`.
- Pages are tested end to end with Playwright against `astro build && astro preview`. Assert on
  the HTML first, then on the island after hydration.
- `astro check` is the type-check command for `.astro` files; `tsc` alone does not read them.
- A static build deploys as files. Any on-demand page, action or server island needs the adapter
  for the host, which is recorded in `docs/overview/tech-stack.md`.

## Debugging checklist

- [ ] A component renders but does not react to clicks: it has no `client:` directive.
- [ ] "window is not defined" at build: the component touches the browser during render; use an
      effect, or `client:only="react"`.
- [ ] Context is undefined in a component: its provider is in another island.
- [ ] Cookies or headers are empty: the page is prerendered. Set `prerender = false`.
- [ ] An action or endpoint returns 404 in production: no adapter, or the page that hosts it is
      static.
- [ ] Hydration mismatch: the island's server HTML and first client render differ (time, locale,
      random, `localStorage`).
- [ ] The bundle is large for a content site: count the `client:load` directives.
