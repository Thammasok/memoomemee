# Handbook (default)

This is the default the delivery skills follow when the project has no handbook rule of its own.
A project rule (in its git rule, its instructions file, or the handbook's own `README.md`) wins
over this file.

## What it is, and what it is not

The development documents in `docs/features/<feature>/v<version>/` record how each version was
planned and built. The handbook says what each finished version of the system and of each feature
**is**, and what changed from the version before. A reader who was not there (a new developer, the
product owner, an agent in a later session) reads the handbook first and opens a plan only for the
reasoning behind a decision.

It is a set of HTML pages, built by a small generator that lives in the project at
`docs/handbook/`. Only what cannot be read from the project is written by hand; the rest is read
when the handbook is built, so it follows the project it is in:

| Page | Written by hand (`docs/handbook/content/`) | Read from the project |
|---|---|---|
| Home | one row per release tag, when the project releases | the git tags |
| Product | the product overview | the project's brief (`docs/discovery/`), its requirements, the released features |
| Architecture | one entry per architecture version | |
| Features | one file per feature, one entry per finished plan version | the plan's documents and its ADRs |
| Tech stack | why each piece is there | `docs/overview/tech-stack.md`, the `package.json` files at HEAD and at every tag |
| ADRs | only the ADRs that no longer hold | the decision tables of every `design.md` |
| Development | nothing | `docs/features/`, `docs/todo.md` |

## When it is written

When the feature's row in `docs/todo.md` becomes `done`: the owner has approved every task, so
what the page describes will not change. It is written in the same step that sets the row, never
at the feature gate (a task can still be rejected there) and never left for the release: a project
may release late, in batches or not at all, and a page that waits for a tag is a page nobody
writes. One commit, `docs(handbook): describe <feature> v<plan-version>`.

**`done` and the handbook go together.** A plan that is `done` with no version on its feature
page is unfinished work: `node docs/handbook/check.mjs` lists it as a warning, and
`node docs/handbook/check.mjs --strict` fails on it (use that in CI once the earlier plans are
described).

A release, when there is one, only adds its tag: a row in `content/releases.mjs` and the `tag` of
the version, in `docs(handbook): record release vX.Y.Z` after the tag exists. Until then the page
shows the version as not released.

## A project with no handbook

At the first feature that becomes `done`, ask the owner once whether to keep one, and in which
languages. Record the
answer in the project's git rule (`Handbook: docs/handbook/` or `Handbook: none`) so the question
is not asked again. With `none`, skip the handbook step.

When the owner says yes, copy the generator from this skill into the project. It then belongs to
the project, which may change it:

| Copy from this skill | To the project | What it is |
|---|---|---|
| `assets/handbook/README.md` | `docs/handbook/README.md` | How the handbook is written and kept current |
| `assets/handbook/build.mjs` | `docs/handbook/build.mjs` | Builds every page |
| `assets/handbook/check.mjs` | `docs/handbook/check.mjs` | Builds, then checks links and what is released but not described |
| `assets/handbook/serve.mjs` | `docs/handbook/serve.mjs` | Serves `docs/` on loopback for the document previews |
| `assets/handbook/lib/repo.mjs` | `docs/handbook/lib/repo.mjs` | Reads the plans, `docs/todo.md`, the ADRs, the tech stack, the tags and the dependencies |
| `assets/handbook/lib/diagrams.mjs` | `docs/handbook/lib/diagrams.mjs` | Draws the SVG diagrams: tables, sequences, state machines and flowcharts, the system |
| `assets/handbook/lib/flow.mjs` | `docs/handbook/lib/flow.mjs` | Lays out a vertical decision chain for a flowchart |
| `assets/handbook/content/site.mjs` | `docs/handbook/content/site.mjs` | The project's name and languages |
| `assets/handbook/content/releases.mjs` | `docs/handbook/content/releases.mjs` | Every release tag |
| `assets/handbook/content/product.mjs` | `docs/handbook/content/product.mjs` | The product overview |
| `assets/handbook/content/architecture.mjs` | `docs/handbook/content/architecture.mjs` | The architecture versions |
| `assets/handbook/content/stack.mjs` | `docs/handbook/content/stack.mjs` | Why each piece of the stack is there |
| `assets/handbook/content/adr-status.mjs` | `docs/handbook/content/adr-status.mjs` | The ADRs that no longer simply hold |

Then, for this project:

1. Set the name and the languages in `content/site.mjs`.
2. Write `content/product.mjs` from the project's own brief and requirements. Leave out a section
   the sources say nothing about; never invent a goal or a promise.
3. Write the first architecture version in `content/architecture.mjs` from the code as it is: the
   components, their connections and the boundaries around them, placed once on a 4px grid.
4. Write the feature page of the plan in hand, and add a row to `content/releases.mjs` for every
   existing tag. Plans that were `done` before the handbook existed get a page only when the owner
   asks: `check.mjs` lists them as warnings until then.
5. Run `node docs/handbook/check.mjs` until it prints `all checks passed`.

It needs Node.js 20 or later and nothing else. A project that cannot run Node keeps a Markdown
handbook with the same pages instead, and says so in its git rule.

## Updating it

Follow "Keeping it current" in the project's `docs/handbook/README.md`. In short:

- **A feature becomes `done`:** read the diff of the feature's commits; add the version to the
  feature page; record whether the architecture changed; mark the earlier ADRs the plan replaced;
  update the product page when a goal, a page or a promise moved; run `check.mjs`; commit.
- **A release is tagged:** add the release row and the `tag` of the versions it contains.
- **A one-off fix is approved:** no new version tab. Add one history line on each feature page the
  fix touched.
- **The code wins.** Where the plan and the code disagree, describe the code and say so in the
  version's note.
