# Tech stack: the project's record of what it is built with

Every project has one file, `docs/overview/tech-stack.md`, that says which technology is used
for each concern and how to run the project's checks. It is a living document: updated in place,
never copied per feature.

It exists because every engineering skill carries its own defaults. Without this file each skill,
and each agent session, decides again, and two tasks in one project can end up on two libraries
for the same job. With it, the choice is made once, by the owner, and read by everyone.

## Who writes it, who reads it

| When | Who | What |
|---|---|---|
| New project, at system design | `solution-architecture` or `solution-planner` | Proposes every row from the requirements, with the reason. The owner approves it at the design gate. |
| Existing project that has no file | The first skill that needs it | Fills it from what is there (`package.json`, lock files, config files, CI, Dockerfiles), marks those rows `detected`, and asks the owner to confirm once. Nothing is chosen in this case, only recorded. |
| Any development, test or deployment task | Every engineering skill | Reads it before choosing a library, a tool or a command. |
| A task needs something the file does not have | The skill doing the task | Proposes a row (its own default, with the reason), status `proposed`. Continues only when the owner has accepted it. |
| A row has to change | The owner | A change of a `decided` row is an architecture decision: it gets an ADR in the feature's `design.md` and a line in the change log. No skill changes a decided row on its own. |

## Rules

1. **The file wins over a skill's defaults.** A skill's default stack is what it proposes when a
   row is missing, and nothing more.
2. **The code wins over the file when they disagree**, until the owner says which is right. A
   skill that finds a difference (the file says Prisma, the code uses Knex) follows the code for
   the task in hand, reports the difference, and does not fix the file by itself.
3. **One row per concern, one choice per row.** "Zustand or Redux" is not a decision. During a
   migration, name both with their scope: "Redux (existing screens), Zustand (new screens)".
4. **Write the major version.** Advice for one major version is often wrong for the next, and a
   skill uses the version to look up the right documentation.
5. **Record what is ruled out.** A library the owner has refused is listed with the reason, so it
   is not proposed again.
6. **Keep it short.** Choices and commands only. Why a choice was made lives in its ADR; how the
   code is organised lives in `docs/overview/architecture.md`.

## Template

Copy this to `docs/overview/tech-stack.md`. Delete the sections and rows the project does not
have; add rows for concerns it does have.

```markdown
---
title: Tech stack
updated: YYYY-MM-DD
---

# Tech stack

Status: `decided` (owner approved) · `detected` (read from the code, not yet confirmed) ·
`proposed` (waiting for the owner).

## Applications

| App / service | Path | Kind | Skill |
|---|---|---|---|
| web | `apps/web` | Next.js app | `web-developer` |
| api | `apps/api` | Node.js service | `software-engineer-backend` |

## Frontend (`apps/web`)

| Concern | Choice | Version | Status | Decision |
|---|---|---|---|---|
| Framework and rendering | Next.js, App Router | 16 | decided | ADR-001 |
| Language | TypeScript, strict | 5 | decided | |
| Styling | Tailwind CSS | 4 | decided | |
| Components | shadcn/ui | | decided | |
| Server state / data fetching | Server Components + data layer | | decided | ADR-001 |
| Client state | URL, then Zustand | 5 | decided | |
| Forms and validation | useActionState + Zod | Zod 4 | decided | |
| Internationalisation | | | | |
| Authentication (client side) | | | | |

## Backend (`apps/api`)

| Concern | Choice | Version | Status | Decision |
|---|---|---|---|---|
| Runtime and language | | | | |
| Framework | | | | |
| API style | | | | |
| Database | | | | |
| Data access and migrations | | | | |
| Cache | | | | |
| Queue / messaging | | | | |
| Authentication and authorization | | | | |
| Logging, metrics, tracing | | | | |

## AI

| Concern | Choice | Version | Status | Decision |
|---|---|---|---|---|
| Model provider and models | | | | |
| Orchestration library | | | | |
| Vector store and embeddings | | | | |
| Evaluation | | | | |

## Testing

| Level | Tool | Status |
|---|---|---|
| Unit | | |
| Component | | |
| API | | |
| End to end | | |
| Performance / security | | |

## Infrastructure and delivery

| Concern | Choice | Status | Decision |
|---|---|---|---|
| Package manager and workspace | | | |
| Hosting / runtime platform | | | |
| Containers | | | |
| CI/CD | | | |
| Infrastructure as code | | | |
| Secrets | | | |
| Monitoring and alerting | | | |

## Commands

The exact commands the test gate runs. Run from the path given.

| Check | Command | Run from |
|---|---|---|
| Install | | |
| Dev server | | |
| Lint | | |
| Type-check | | |
| Unit and component tests | | |
| Build | | |
| End-to-end tests | | |

## Ruled out

| Technology | Reason | Decided |
|---|---|---|
| | | |

## Change log

| Date | Change | Decision |
|---|---|---|
| | | |
```

## Filling it from an existing project

Read, in this order, and record only what is found:

1. Workspace layout and package manager: lock file, `pnpm-workspace.yaml`, `turbo.json`, `nx.json`.
2. Each app's manifest (`package.json`, `go.mod`, `pyproject.toml`, `Cargo.toml`): framework,
   major versions, scripts. The scripts become the Commands table.
3. Config files that fix a choice: `next.config.*`, `vite.config.*`, `tsconfig.json`,
   `tailwind.config.*`, `prisma/schema.prisma`, `drizzle.config.*`, `playwright.config.*`.
4. Delivery: `Dockerfile`, `docker-compose.*`, `.github/workflows/`, `.gitlab-ci.yml`, IaC folders.
5. The project instructions file and `.claude/rules/`, for choices stated in words.

Mark every row `detected`. Where two libraries for one concern are both in use, write both with
where each is used, and list it for the owner as a question. Do not tidy the project to match a
skill's defaults.
