# memoomemee

Agent skills for software delivery. Every skill is a plain [Agent Skills](https://agentskills.io)
folder (`SKILL.md` plus references and scripts), so the same files work in Claude Code, Codex,
opencode and any other agent that reads the format.

## Install

**Any agent** — run in the project that should get the skills. The
[`skills`](https://github.com/vercel-labs/skills) installer copies them to where each agent looks:

```
npx skills add Thammasok/memoomemee --skill '*' --agent claude-code --agent codex --agent opencode
```

| Agent | Reads the skills from | Notes |
|---|---|---|
| Claude Code | `.claude/skills/` | or install as a plugin, below |
| Codex | `.agents/skills/` | |
| opencode | `.agents/skills/` (also `.opencode/skills/`, `.claude/skills/`) | |

Add `--global` to install for every project of yours, and leave `--agent` out to be asked.
To install only some skills, name them with `--skill`; include `orchestrator` whenever you take
a development skill, because they read its default test gate (`../orchestrator/refs/test-gate.md`).

**Claude Code plugin** — skills are namespaced (`/mmmm:solution-planner`) and update
with the plugin:

```
/plugin marketplace add Thammasok/memoomemee
/plugin install mmmm@memoomemee
```

To try a local checkout without installing: `claude --plugin-dir ./plugins/mmmm`.

Skills load on their own when a request matches their description.

## Skills

Start from the state the feature is in. The four entry points find where the work stands and hand
over to the specialist that continues it; every specialist can also be called directly.

| Entry point | State | Hands over to |
|---|---|---|
| `planning` | Planning: requirements, design, UX design, dev plan | `solution-planner`; `skill-orchestrator` for a multi-domain system |
| `develop` | Development: assign, develop, task gate, per task | `orchestrator` and the engineering skills |
| `review` | Review: feature gate, the owner's approve or reject, release | `orchestrator` |
| `improve` | The retrospective loop: decide and apply actions, review the process | `process-improver` |

In Claude Code with the plugin: `/mmmm:planning`, `/mmmm:develop`, `/mmmm:review`,
`/mmmm:improve`. In other agents, ask for the state by name ("start planning the X feature").

The specialists:

| Skill | Use it to |
|---|---|
| `skill-orchestrator` | Run the whole pipeline for a larger system, one specialist skill per phase, with a human gate after each |
| `solution-planner` | Requirements → system design → UX design → dev plan with TDD test cases |
| `requirements-engineering` | Elicit, specify and validate requirements; story mapping |
| `solution-architecture` | System design, ADRs, capacity against measured limits |
| `domain-contract-designer` | Stack-agnostic domain contracts and a build order |
| `orchestrator` | Assign `dev-plan.md` tasks, track status, run the feature gate and review |
| `software-engineer-backend` | Node.js / TypeScript server-side work |
| `web-developer` | React web apps in TypeScript: Vite SPAs, Next.js (App and Pages Router), React Router / Remix, TanStack Start, Astro islands |
| `ai-engineer` | LLM apps: prompts, RAG, agents, evals, serving |
| `devops-engineer` | Containers, CI/CD, infrastructure, observability |
| `software-tester-design` | Test strategy and `TC-` test cases |
| `software-tester-automation` | Turn test cases into runnable tests (unit to Playwright E2E) |
| `software-tester-execution` | Run, triage, report and sign off |
| `process-improver` | Apply accepted retrospective actions; review the process across features |

## How a skill works in a project

An agent does not read the skills up front. At the start of a session it sees only each installed
skill's name and description. When a request matches a description, the agent loads that skill's
`SKILL.md`; the skill then reads the project's own rules (`docs/overview/tech-stack.md`, the test
gate, the project instructions file) before any of its defaults, and opens a reference or runs a
script only when the task needs it. The result is written to a file and the skill stops at a gate
for the owner. The next skill starts from that file, not from the conversation, so work can stop,
resume, or move to another agent.

![How a skill works in a project: the agent matches a request against skill descriptions, loads SKILL.md, reads the project's rules first, then the references the task needs, writes an artifact and stops at the owner's gate](docs/diagrams/skill-lifecycle.svg)

## How the skills work together

A feature moves through three states, and a person decides at the end of each.

![Feature workflow: planning (requirements, system design, UX/UI design, dev plan), development (assign, develop, task gate, repeated per task), then review (feature gate, human review, release)](docs/diagrams/feature-workflow.svg)

- **Planning** (`planning`). `solution-planner` writes one artifact per phase under
  `docs/features/<feature>/v<version>/`: `requirements.md`, `design.md`, `ux-design.md`, then
  `dev-plan.md` with the tasks and their TDD test cases. The owner approves each artifact before
  the next phase starts.
- **Development** (`develop`). `orchestrator` takes the approved dev plan and assigns each ready task to an
  engineering skill (`software-engineer-backend`, `web-developer`, `ai-engineer`,
  `devops-engineer`), which develops it test-first. A task ends with its task gate: the checks and
  the tests for the change. A green task moves to `review` and the next task starts, with no stop
  for review in between. The last task, owned by `software-tester-automation`, runs the full suite.
- **Review** (`review`). When every task is in `review`, the feature gate runs the full suite once, a
  retrospective is written, and the owner reviews the whole feature: `approve`, or
  `reject T-XXX` with notes, which sends that task back to development. Approval of the last task
  releases the feature.

### The same pipeline, one specialist skill per phase

For a larger system, `skill-orchestrator` runs the phases in order, with a specialist skill for
each in place of `solution-planner`. Each phase is one skill, ends with an artifact, and
stops at a gate the owner approves before the next phase starts. Domain contracts (phase 2.5) are
written only when the system has two or more domains that talk across a network boundary.
Development tasks are not reviewed one by one: when every task has passed its own task gate, the
full suite runs once and the owner reviews the whole feature at the feature gate.

![Software delivery workflow: requirements, system design, optional domain contracts, test design, task plan, engineering, test automation, test execution, then the owner's feature gate](docs/diagrams/delivery-workflow.svg)

### Retrospective loop

The process improves itself, but never by itself. At each feature gate `orchestrator` writes a
retrospective from the friction the tasks recorded, and its proposed actions join the open list in
`docs/overview/retrospectives.md`. The owner accepts or rejects each action. `process-improver`
applies an accepted action as an edit to a skill, a rule or a document, one commit per action, and
gives it a yes-or-no check that the next feature's retrospective has to answer from evidence. Only
then does the action move to the archive; a rejected action goes there with its reason. After
every third feature gate, a process review looks across features and adds new pending actions.

![Retrospective loop: tasks record friction, the feature gate triggers a retrospective, proposed actions go to the open list, the owner decides, process-improver applies accepted actions, and each is verified by the next feature before it is archived](docs/diagrams/retrospective-loop.svg)

The diagrams follow the reader's light or dark theme. Each has an interactive version
(`docs/diagrams/*.html`: open the file in a browser to search, trace a path and export) and a
source specification (`docs/diagrams/*.json`), made with [Archify](https://github.com/tt-a1i/archify).

## What the skills expect from a project

The skills write their artifacts under `docs/features/<feature>/v<version>/` (one Markdown file
per phase) and living documents under `docs/overview/`. They look for the project's own rules
first, and a project rule always wins over a skill:

| Convention | Where the skills look | Default when there is none |
|---|---|---|
| Tech stack: the technology for each concern, and the commands (lint, type-check, test, build, E2E) | `docs/overview/tech-stack.md` | the skill writes it from the code with [`skills/orchestrator/refs/tech-stack.md`](plugins/mmmm/skills/orchestrator/refs/tech-stack.md) and asks the owner to confirm |
| Test gate | `.claude/rules/test-gate.md` | [`skills/orchestrator/refs/test-gate.md`](plugins/mmmm/skills/orchestrator/refs/test-gate.md) |
| Git workflow | `.claude/rules/git.md` | [`skills/orchestrator/refs/git-workflow.md`](plugins/mmmm/skills/orchestrator/refs/git-workflow.md) |
| Retrospective template | — | [`skills/orchestrator/refs/retrospective.md`](plugins/mmmm/skills/orchestrator/refs/retrospective.md) |

To make the gate concrete for a project, copy the two defaults into its `.claude/rules/` and fill
in the project's commands.

Installed skills are read-only in a project. `process-improver` therefore applies an accepted
action as a project rule that overrides the skill, and lists it as worth proposing here.

## Working on the skills

| Check | Command | Costs model calls |
|---|---|---|
| Format, limits, file references, portability, eval coverage | `node scripts/validate.mjs` | no |
| Claude Code's own manifest and frontmatter checks | `claude plugin validate ./plugins/mmmm --strict` | no |
| The right skill loads for a request, per agent | `node evals/run-triggers.mjs --agent claude` (or `opencode`, `codex`) | yes |
| A skill makes the answer better than no skill | `claude plugin eval ./plugins/mmmm` | yes |

The first check runs in CI on every push. The evals are run by hand before a release and after
any change to a `description`; see [`evals/README.md`](evals/README.md).

## Layout

```
.claude-plugin/marketplace.json        the marketplace (this repository)
plugins/mmmm/
  .claude-plugin/plugin.json           the plugin manifest
  skills/<name>/SKILL.md               one folder per skill, with its references and scripts
  evals/<case>/                        output-quality cases for `claude plugin eval`
evals/
  triggers.json                        which skill each request should load
  run-triggers.mjs                     runs those requests in Claude Code, opencode or Codex
scripts/validate.mjs                   static checks, no dependencies
docs/diagrams/                         workflow diagrams: source (.json), image (.svg), interactive (.html)
```

## License

MIT
