# Handbook (default)

This is the default the delivery skills follow when the project has no handbook rule of its own.
A project rule (in its git rule, its instructions file, or the handbook's own `README.md`) wins
over this file.

## What it is, and what it is not

The development documents in `docs/features/<feature>/v<version>/` record how each version was
planned and built. The handbook says what each released version of the system and of each feature
**is**, and what changed from the version before. A reader who was not there (a new developer, the
product owner, an agent in a later session) reads the handbook first and opens a plan only for the
reasoning behind a decision.

It is a set of HTML pages, built by a small generator that lives in the project at
`docs/handbook/`. Only what cannot be read from the project is written by hand; the rest is read
when the handbook is built, so it follows the project it is in:

| Page | Written by hand (`docs/handbook/content/`) | Read from the project |
|---|---|---|
| Releases | one row per tag | the git tags |
| Product | the product overview | the project's brief (`docs/discovery/`), its requirements, the released features |
| Architecture | one entry per architecture version | |
| Features | one file per feature, one entry per released plan version | the plan's documents and its ADRs |
| Tech stack | why each piece is there | `docs/overview/tech-stack.md`, the `package.json` files at HEAD and at every tag |
| ADRs | only the ADRs that no longer hold | the decision tables of every `design.md` |
| Development | nothing | `docs/features/`, `docs/todo.md` |

## When it is written

After the release tag exists (the git rule, "Version tags"), never at the feature gate: only then
is every task approved, and the page can name the real release. It is one commit,
`docs(handbook): describe <feature> as release vX.Y.Z`, made after the release commit.

## A project with no handbook

At the first release, ask the owner once whether to keep one, and in which languages. Record the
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
3. Write the first architecture version in `content/architecture.mjs` from the code as released.
4. Add a row to `content/releases.mjs` for every existing tag, and the feature page of the release
   in hand. Earlier releases get a page only when the owner asks: `check.mjs` lists them as
   warnings until then.
5. Run `node docs/handbook/check.mjs` until it prints `all checks passed`.

It needs Node.js 20 or later and nothing else. A project that cannot run Node keeps a Markdown
handbook with the same pages instead, and says so in its git rule.

## Updating it

Follow "Keeping it current" in the project's `docs/handbook/README.md`: the steps for a feature
release and for a one-off fix. In short:

- **A feature release:** read the diff between the two tags; add the version to the feature page;
  add the release row; record whether the architecture changed; mark the earlier ADRs the release
  replaced; update the product page when a goal, a page or a promise moved; run `check.mjs`; commit.
- **A one-off fix:** no new version tab. Add the release row and one history line on each feature
  page the fix touched.
- **The code wins.** Where the plan and the code at the tag disagree, describe the code and say so
  in the version's note.
