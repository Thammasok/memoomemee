# Handbook

System documentation for developers and product owners, as HTML. It is kept apart from the
development documents in `docs/features/`: those record how each version was planned and built,
while the handbook shows what each finished version of the system and of each feature **is**, and
what changed from the version before. Open `index.html`, or run `node docs/handbook/serve.mjs`
(http://127.0.0.1:4400/handbook/) so a page can preview the development documents of this checkout.

| Page | What it shows | Where it comes from |
|---|---|---|
| `index.<lang>.html` | Every finished feature version, and every release tag with its plan and its architecture version | `content/features/`, `content/releases.mjs` |
| `product.<lang>.html` | The product for its owner: the problem, where the user works, the goals against what shipped, the promises, what is out of scope, the open questions | `content/product.mjs`, written from the project's brief |
| `architecture.<lang>.html` | The whole system, one section per architecture version: a diagram of what the version changed, a change ledger, the plans and releases inside it | `content/architecture.mjs` |
| `features/<feature>.<lang>.html` | One feature, one tab per plan version: summary, development documents, change ledger, diagrams, 8 detail sections, the plan's ADRs, fixes | `content/features/<feature>.mjs` |
| `stack.<lang>.html` | The tech stack by section, why each piece is there, the dependency changes of every release, every dependency at HEAD | read from `docs/overview/tech-stack.md` and the `package.json` files at HEAD and at every tag; `content/stack.mjs` adds the reasons |
| `adr.<lang>.html` | Every ADR of every plan, searchable, with whether it still holds | read from the decision tables of each `design.md`; `content/adr-status.mjs` holds the ones that changed |
| `development.<lang>.html` | Every plan with its status, gate, release and documents | read from `docs/features/` and `docs/todo.md` |

## Building

```
node docs/handbook/build.mjs    # every page; refuses to write when the content names something that does not exist
node docs/handbook/check.mjs    # build, then check the links between pages and what is done but not described (--strict: fail on it)
node docs/handbook/serve.mjs    # serve docs/ on 127.0.0.1 for the document previews (read-only)
```

No dependencies and no network at build time. The generated HTML is committed, so the handbook
opens from a checkout without a build. Diagrams are SVG drawn at build time (`lib/diagrams.mjs`),
so they need no network. Only the preview of a development document loads marked, DOMPurify and
Mermaid from jsDelivr (versions pinned in `CDN` in `build.mjs`); without a network the link opens
the file itself.

The stack page reads npm manifests only. In a project with another package manager it shows
`docs/overview/tech-stack.md` and `content/stack.mjs`, and no dependency history.

## Text and languages

`content/site.mjs` names the project and its languages. A text anywhere in `content/` is a string,
or one entry per language: `{ en: '...', th: '...' }`. With more than one language every page is
written once per language, and the build fails on a text that lacks one. In a text, `` `code` ``
and `**bold**` are rendered. Code identifiers, endpoints, error codes and file names stay as they
are in the code, in every language.

## Writing a feature page

One file per feature, `content/features/<feature>.mjs`, named as its folder in `docs/features/`.
One entry in `versions` per finished plan version, oldest first:

```js
export default {
  slug: 'split-bill',
  name: 'Split bill',
  intro: 'One or two sentences: what the feature does for its user.',
  versions: [
    {
      v: 'v1.0', date: '2026-01-31',  // tag: 'v0.4.0' is added when a release contains it
      summary: 'One sentence on this version.',
      note: 'Optional: a caveat about the tag or the sources.',
      ledger: [                       // what changed from the version before
        ['added', 'Table `bills`', 'FR-001'],          // kind: added | changed | removed
      ],
      sections: {                     // all 8 keys; kind: added | changed | removed | same
        overview: ['added', ['...', '...']],
        rules: ['added', ['...']],
        data: ['added', ['...']],
        api: ['added', ['...']],
        screens: ['added', ['...']],
        decisions: ['added', ['...']],
        limits: ['added', ['...']],
        tests: ['added', ['...']],
      },
      diagrams: [                     // optional; see "Diagrams"
        { id: 'sb10-er', kind: 'er', title: 'Bill data', caption: 'One new table.', spec: { /* ... */ } },
      ],
    },
  ],
  history: [                          // one-off fixes that touched the feature
    { tag: 'v0.4.1', date: '2026-02-03', summary: 'What was wrong, and what is right now.' },
  ],
}
```

- The first version describes the whole feature. Each later one describes what it changed, and a
  section where nothing changed is `['same', []]`.
- Facts come from the plan's documents **and** the code. Where they disagree the code wins, and
  a `note` says so.
- **Rules** are the business rules as they behave: what is allowed, refused, counted or flagged,
  with the error code where the outcome is an API answer. **Decisions** lists the plan's ADR ids,
  one line each. **Limits** lists what the version does not do and the findings left open.
  **Tests** names the levels that cover it and anything left uncovered.
- Counts (tables, endpoints, modules) come from the code, never from memory.

## Diagrams

A diagram is `{ id, kind, title, caption, spec }`. `id` is unique in the handbook. `spec` is an
object, or a function of the page language that returns one; a text inside it may be one entry per
language, as anywhere else. Coordinates are on a 4px grid. `status` on a box, a field, a line or a
message is `added`, `changed` or `removed`: in a later version, mark only what that version changed.

| `kind` | Use it when the feature has | `spec` |
|---|---|---|
| `er` | tables | `{ width, height, entities: [{ id, x, y, w, name, tag?, status?, fields: [[name, type, status?]] }], rels: [{ points: [[x, y], ...], fromCard?, toCard?, label?, labelAt?, status? }] }`. A field name starts with `#` for a primary key and `→` for a foreign key. |
| `sequence` | a transaction, locking or a call out | `{ actors: [{ id, label, sub?, focal? }], steps: [...] }`, laid out automatically. A step is a message `{ from, to, label, kind?: 'call' \| 'return' \| 'async' \| 'success', status? }`, a note `{ note, over: [actor, actor] }`, or a frame `{ frame: 'alt' \| 'opt' \| 'loop', guard, over, steps, elseGuard?, elseSteps? }`. |
| `graph` | states, or a rule with several outcomes | `{ width, height, nodes: [{ id, x, y, w, h?, label, sub?, kind: 'state' \| 'start' \| 'end' \| 'decision' \| 'error' \| 'ok', status? }], edges: [{ points, label?, labelAt?, labelAnchor?, status?, dashed? }] }` |

A flowchart of more than a few steps uses `flowChain` instead of hand-placed nodes:

```js
import { flowChain } from '../../lib/flow.mjs'
// each step: [question, label of the side branch, side box, label of the way down]
spec: (lang) => flowChain(lang, [
  ['Owned?', 'no', '404 not_found', 'yes'],
  ['Has trades?', 'yes', '409 portfolio_not_empty', 'no'],
], 'delete the portfolio', 'Undo restores it'),
```

- A flowchart shows business conditions only: what is allowed, refused, counted or flagged, and
  how a figure is computed. Plain words in the boxes; an HTTP code where the outcome is an API answer.
- Labels on lines are short (2 to 3 words). The build warns when a label is wider than its box,
  when a box is off the grid and when a diagram has too many boxes to read.
- A UI-only feature may have no diagram.

### The system diagram

`content/architecture.mjs` holds one layout for every architecture version, so a component stays
in the same place from version to version and the page can draw what each version changed:

```js
export const components = [   // in: the version it appears in; out: the version it is gone from
  { id: 'web', in: 'A1', label: 'Web app', sub: 'React', pos: [260, 300], size: [150, 60],
    at: { A2: { tag: 'reports errors' } } },            // a label, sub or tag that changes in a version
  { id: 'api', in: 'A1', label: 'API', sub: 'Fastify', pos: [520, 300], size: [150, 60] },
]
export const connections = [  // fromSide / toSide: left | right | top | bottom; variant: 'dashed'
  { id: 'call', in: 'A1', from: 'web', to: 'api', label: 'HTTPS' },
]
export const boundaries = [   // a dashed frame around components
  { id: 'cloud', in: 'A1', label: 'Hosting', wraps: ['web', 'api'] },
]
```

Each version's section shows the system at that version: what it added is green with `+`, what it
changed carries `Δ`, and what it removed stays in place, grey and dashed. When several lines leave
one side of a box, give them `order` (1 is the leftmost); lines that run side by side get their
own `midX` or `midY`, and a label that lands on another line is moved with `labelAt`.

## Keeping it current

A feature page is written when the feature's row in `docs/todo.md` becomes `done` (the owner has
approved every task), in the same step, whether or not a release follows. A plan that is `done`
with no version on its feature page is unfinished: `check.mjs` warns about it, and
`check.mjs --strict` fails.

### A feature becomes `done`

1. **Read what changed.** The plan's documents in `docs/features/<feature>/v<x.y>/`, then the code:
   `git diff <commit before the feature>..HEAD --stat` and the files that matter (migrations,
   routes, services, the domain). Read the diff, not the plan alone: the code can differ from the
   design. Where they disagree the code wins, and a `note` says so.
2. **Feature page.** Add the `versions` entry to `content/features/<feature>.mjs`, with `date` (the
   day it became `done`) and no `tag`: the ledger, the 8 sections and only the diagrams that
   changed. A new feature gets a new file.
3. **Architecture.** Did a whole component, an outside system, a background job or the hosting
   change? If not, add a line for this plan to the `releases` of the current version in
   `content/architecture.mjs` (a plan that changes no structure says so). If so, add a version:
   `in: '<id>'` on what it adds, `out: '<id>'` on what it removes, `at: { <id>: {...} }` on what it
   changes, and a ledger of what was added, changed and removed.
4. **ADR status.** Read the plan's ADRs and the diff against the earlier ones. When the plan
   replaces, changes or removes an earlier decision, of this feature or another, add that ADR to
   `content/adr-status.mjs`. This needs no new approval: the owner approved the deciding ADR and
   the tasks that built it. A change with no approved ADR behind it (a refactor that quietly
   drops a decision) is recorded too, with the commit as `by`, and named in the report to the owner.
5. **Product.** When the plan adds a page or an entry point, a concept or a promise, reaches a
   goal of the brief or answers one of its open questions, update `content/product.mjs`.
6. **Tech stack.** The page follows `docs/overview/tech-stack.md` and the manifests by itself. For
   a new piece, add a row to `notes` in `content/stack.mjs` saying why it is there and which ADR
   chose it.
7. **Build and check:** `node docs/handbook/check.mjs` must print `all checks passed`, with no
   warning for this plan. Open the pages you changed and look at every diagram.
8. **Commit** `docs(handbook): describe <feature> v<x.y>` with `content/` and the generated HTML,
   and tell the owner.

### A release is tagged

After the tag exists, add `{ tag, date, title, plan: '<feature>/v<x.y>' }` to the end of
`content/releases.mjs` and the `tag` to each version the release contains (and to the architecture
version it starts). Run `check.mjs`, then commit `docs(handbook): record release vX.Y.Z`. A project
that never tags leaves `content/releases.mjs` empty: the first page then lists the finished
feature versions only.

### A one-off fix

No new tab: the tabs describe the plans as finished. When the owner has approved the fix, add one
`history` entry `{ date, summary }` on each feature page it touched, saying what was wrong and what
is right now (and `tag` once it is released). Then steps 3 (the "if not" branch), 4 (a fix can
amend or retire an ADR too), 7 and 8.

### Filling in earlier plans

`check.mjs` warns about every plan that is `done` with no version on its page. Writing those is a
task of its own, on the owner's say-so, oldest first: each page describes what changed from the
one before. Turn on `--strict` in CI when none is left.
