# Handbook (default)

This is the default the delivery skills follow when the project has no handbook rule of its own.
A project rule (in its git rule, its instructions file, or the handbook's own `README.md`) wins
over this file: where the handbook lives, its format, its languages and whether a generator builds
it differ between projects.

## What it is, and what it is not

The development documents in `docs/features/<feature>/v<version>/` record how each version was
planned and built. The handbook says what each released version of the system and of each feature
**is**, and what changed from the version before. A reader who was not there (a new developer, the
product owner, an agent in a later session) reads the handbook first and opens a plan only for the
reasoning behind a decision.

Nothing is copied from the plans: the handbook states the result in a few lines and links to the
plan for the detail.

## When it is written

After the release tag exists (the git rule, "Version tags"), never at the feature gate: only then
is every task approved, and the page can name the real release. It is one commit,
`docs(handbook): describe <feature> as release vX.Y.Z`, made after the release commit and pushed
with the tag when the project's rule says the agent pushes.

**A project with no handbook:** at the first release, ask the owner once whether to keep one.
Record the answer in the project's git rule (`Handbook: docs/handbook/` or `Handbook: none`) so the
question is not asked again. With `none`, skip this file. When the owner says yes and earlier
releases exist, write the current release only and list the earlier tags in the release index
without a page; filling them in is a task of its own, on the owner's say-so.

## Layout

Plain Markdown under `docs/handbook/`, so it reads in any agent and on the git host. A project
that generates HTML from it keeps its sources and its build command in the handbook's `README.md`.

| File | What it holds |
|---|---|
| `README.md` | What the handbook is, how to update it, and the release index: one row per tag, oldest first |
| `features/<feature>.md` | One feature: a section per released plan version, oldest first, then a history of one-off fixes |
| `architecture.md` | The whole system: a section per architecture version, and under each the releases that did not change the structure |
| `decisions.md` | Only the ADRs that no longer simply hold, with what changed them. An ADR not listed is in force |

Release index row: `| Tag | Date | Title | Plan | Page |`. A release with no plan (a one-off fix)
leaves Plan empty.

## A feature page

The first version section describes the whole feature. Each later section describes what that
version changed and writes "No change." under a heading where nothing changed.

```markdown
# <Feature name>

<One or two sentences: what the feature does for its user.>

## v<plan-version> — released as vX.Y.Z, <date>

Plan: `docs/features/<feature>/v<plan-version>/`

<One-sentence summary of this version.>

### What changed

| Kind | What | Why |
|---|---|---|
| added / changed / removed | <a table, a rule, an endpoint, a screen> | <the requirement or ADR id> |

### Overview
### Rules
### Data
### API
### Screens
### Decisions
### Limits
### Tests

## History

| Tag | Date | What was wrong, and what is right now |
|---|---|---|
```

- **Rules** are the business rules as they behave: what is allowed, refused, counted or flagged,
  with the error code where the outcome is an API answer.
- **Decisions** lists the ADR ids of the plan, one line each. **Limits** lists what the version
  does not do. **Tests** names the levels that cover it and anything left uncovered.
- A diagram earns its place when the feature has tables (entity-relationship), a transaction or a
  call out (sequence), a rule with several outcomes (flowchart) or states (state machine). Mark
  what the version added, changed or removed. A UI-only feature may have none.
- Code identifiers, endpoints, error codes and file names stay as they are in the code, in every
  language the handbook is written in.

## Updating it for a feature release

1. **Read what changed.** The plan's documents, then the code: `git diff <previous tag>..<tag>
   --stat` and the files that matter at the tag (migrations, routes, services, the domain). Read
   the diff between the two tags, not the plan alone: a tag can carry code from another plan, and
   the code can differ from the design. Where they disagree the code wins, and a note under the
   version heading says so.
2. **Feature page.** Add the version section to `features/<feature>.md`, or create the file for a
   new feature.
3. **Release index.** Add the row at the end of the table in `README.md`.
4. **Architecture.** Did a whole component, an outside system, a background job or the hosting
   change? If not, add one line for the release under the current architecture version (a release
   that changes no structure says so). If so, add a new architecture version: what was added,
   changed and removed, and the diagram of the system as it now is.
5. **Decisions.** Read the plan's ADRs and the diff against the earlier ones. When the release
   replaces, changes or removes an earlier decision, of this feature or another, add that ADR to
   `decisions.md` as `amended` (still in force, partly changed), `superseded` (replaced; name the
   ADR or plan that replaced it) or `retired` (the thing it decided no longer exists), with one
   sentence on what changed and since which tag. This needs no new approval: the owner approved the
   deciding ADR and the release shipped it. A change with no approved ADR behind it (a refactor
   that quietly drops a decision) is recorded too, with the commit as its source, and named in the
   release report so the owner sees it.
6. **Check.** Every link opens; every tag in the index exists (`git tag -l`); every version section
   names its tag and its plan folder; counts (tables, endpoints, modules) come from the code at the
   tag, never from memory. A project with a build or check command for its handbook runs it, and it
   must pass.
7. **Commit**, and tell the owner the commit with the tag.

## Updating it for a one-off fix (a PATCH release)

No new version section: the sections describe the plans as released. Add the release index row
with Plan empty, and one History row on each feature page the fix touched, saying what was wrong
and what is right now. Then steps 4 (the "if not" branch), 5 (a fix can amend or retire an ADR
too), 6 and 7.
