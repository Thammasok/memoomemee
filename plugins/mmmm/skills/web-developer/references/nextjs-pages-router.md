# Next.js Pages Router

For projects that have a `pages/` folder. Checked against the Next.js 16 documentation; the Pages
Router is still supported and its APIs have been stable for years. For anything not here, query
Context7 for `/vercel/next.js` and ask for the Pages Router version of the page.

## Contents

- How it differs from the App Router
- Choosing a data method
- Data methods
- API routes
- `_app`, `_document`, layouts
- Navigation, head, env
- What it does not have
- Projects with both routers
- Migrating
- Debugging checklist

## How it differs from the App Router

Every component in `pages/` is what the App Router calls a Client Component: it renders on the
server for the first HTML and again in the browser, and all of it ships in the bundle. The server
only work happens in a few exported functions per page (`getServerSideProps`, `getStaticProps`)
and in `pages/api/`. Data flows one way: the function returns `props`, the page receives them.

So the rules of the App Router references do not carry over. There is no `'use client'`, no
`'use server'`, no async component, no `<Suspense>` data streaming.

## Choosing a data method

| The page | Use |
|---|---|
| Is the same for every visitor and changes rarely | `getStaticProps` |
| Is the same for every visitor and changes sometimes | `getStaticProps` with `revalidate` (ISR), plus on-demand revalidation |
| Has many paths known only from data | `getStaticPaths` + `getStaticProps` |
| Depends on the request (session, cookies, query) and must be in the first HTML | `getServerSideProps` |
| Is behind a login and needs no SEO | No data method: render a shell and fetch in the browser with TanStack Query or SWR |

`getServerSideProps` runs on every request and blocks the response until it returns. Use it only
when the first HTML really depends on the request; a dashboard is usually faster as a static shell
that fetches on the client.

## Data methods

```tsx
import type { GetStaticPaths, GetStaticProps, InferGetStaticPropsType } from 'next'

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await listPosts()
  return {
    paths: posts.map((p) => ({ params: { id: p.id } })),
    fallback: 'blocking', // a path not built yet is rendered on its first request, then cached
  }
}

export const getStaticProps: GetStaticProps<{ post: Post }> = async ({ params }) => {
  const post = await getPost(String(params?.id))
  if (!post) return { notFound: true }
  return { props: { post }, revalidate: 60 } // at most one rebuild of this page per 60 seconds
}

export default function PostPage({ post }: InferGetStaticPropsType<typeof getStaticProps>) {
  return <article>{post.title}</article>
}
```

Rules:

- **Props are serialized into the HTML.** Return only the fields the page shows; everything
  returned is visible in the page source (`__NEXT_DATA__`). Values must be JSON: no `Date`, no
  `undefined`, no class instances.
- **These functions run on the server only and are removed from the browser bundle**, with their
  imports, as long as those imports are used nowhere else in the file. Call the database or the
  data layer directly; do not fetch the app's own API route from them.
- **Check the session in `getServerSideProps`** and return `{ redirect: { destination, permanent: false } }`
  or `{ notFound: true }`. The check protects that page's props only: every API route checks again.
- `fallback: false` gives a 404 for unknown paths, `'blocking'` renders on first request, `true`
  renders a fallback state first (the page must handle `router.isFallback`).
- A page with no data method is prerendered as static HTML. Adding `getInitialProps` to `_app`
  turns that off for the whole app; do not add it.

On-demand revalidation, from an API route that verifies a secret or a webhook signature:

```ts
// pages/api/revalidate.ts
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.query.secret !== process.env.REVALIDATE_SECRET) return res.status(401).end()
  await res.revalidate('/posts/1') // the exact path, not a pattern
  return res.json({ revalidated: true })
}
```

## API routes

A file in `pages/api/` is a public HTTP endpoint with a Node-style `(req, res)` handler. Every
handler checks the method, the session and the ownership of what it touches, and validates
`req.body` and `req.query` with Zod. Mutations from the UI go through these routes (with TanStack
Query mutations on the client); there are no Server Functions here. A webhook that needs the raw
body exports `config = { api: { bodyParser: false } }`.

## `_app`, `_document`, layouts

- `pages/_app.tsx` wraps every page: global CSS, providers (Query client, theme), persistent
  layout. Create the Query client inside the component with `useState`, never at module level.
- `pages/_document.tsx` renders `<html>` and `<body>` on the server only. No event handlers, no
  data fetching, no CSS imports.
- A layout that keeps its state between pages uses the `getLayout` pattern: the page exports
  `getLayout`, and `_app` calls it.

## Navigation, head, env

- `useRouter` comes from `next/router` here (in the App Router it is `next/navigation`, with a
  different API). `router.query` is empty on the first render of a statically prerendered page;
  wait for `router.isReady` before reading it.
- `<Head>` from `next/head` sets the title and meta tags per page. There is no `metadata` export.
- Environment variables, `next/image`, `next/font`, `next/link` and `proxy.ts` (`middleware.ts`
  before version 16) work as in the App Router.

## What it does not have

Server Components, Server Functions, `'use cache'` and tag-based invalidation, streaming with
`<Suspense>`, nested layouts as files, `loading.tsx` / `error.tsx`, the `metadata` API. A feature
that needs one of these belongs in `app/` (below), not in a workaround.

## Projects with both routers

`app/` and `pages/` can live side by side, and a route may exist in only one of them. Follow the
router the file is in: its own data method, its own `useRouter`, its own references. Navigation
between the two is a full page load in some versions, so keep a user journey inside one router
where possible. Shared components must work as Client Components.

## Migrating

Moving a project to the App Router is the owner's decision, made once, with an ADR and a row in
`docs/overview/tech-stack.md`. When it is decided, do it route by route, never in one change:
new routes go in `app/`, an existing route moves when it is being changed anyway, and
`getServerSideProps` / `getStaticProps` become a Server Component reading through the data layer.
Do not migrate a route as a side effect of an unrelated task.

## Debugging checklist

- [ ] "Error serializing props": a `Date`, `undefined` or class instance was returned. Convert it.
- [ ] `router.query` is empty: the page is prerendered; wait for `router.isReady`.
- [ ] A server module (`fs`, a database client) fails in the browser: it is used outside the data
      method, so it was not removed from the bundle.
- [ ] ISR page does not update: `revalidate` is a lower bound and only a request triggers the
      rebuild; the first visitor after the interval still gets the old page.
- [ ] Hydration mismatch: same causes as in the App Router (`references/nextjs-app-router.md`).
- [ ] The whole app renders on every request: `getInitialProps` in `_app`.
