<p align="center">
  <img src="docs/assets/mmmm.svg" alt="mmmm, the memoomemee mascot: a smiling green blossom" width="128" height="128">
</p>

<h1 align="center">memoomemee</h1>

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

## Usage

### The basic workflow

![Usage flow: discovery (optional), planning, develop, review, release; a reject returns to develop, and the retrospective feeds improve, which gives the next feature better rules](docs/diagrams/usage-flow.svg)

Each step is explained in [The workflow in depth](#the-workflow-in-depth).

| Step | You say | The agent does | You decide | Left in the project |
|---|---|---|---|---|
| 1. `discovery` (optional) | "I have an idea for X, help me think it through" | Asks one question at a time about the problem, the people, the business conditions and the scope; challenges what does not hold | go, park or drop | `docs/discovery/<idea>.md` |
| 2. `planning` | "Plan the X feature" | Checks the brief if there is one, then writes requirements, system design, UX/UI design and the dev plan, one phase at a time | approve each artifact, or ask for changes | `docs/features/<feature>/v<version>/` with `requirements.md`, `design.md`, `ux-design.md`, `dev-plan.md`; the feature's row in `docs/todo.md` |
| 3. `develop` | "Start development" | Assigns each ready task to an engineering skill, builds it test-first, runs its task gate, moves it to `review` and takes the next one | nothing, unless a task is blocked | code, tests, `test-cases.md`, `test-report.md`, task status in `dev-plan.md` |
| 4. `review` | "Run the feature gate" | Runs the full suite once, writes the retrospective and the gate report, then stops | `approve`, or `reject T-003: <notes>` | `retrospective.md`, the gate report, a release when the last task is approved |
| 5. `improve` | "What is pending from the retrospectives?" | Lists the proposed actions, applies the ones you accept | `accept <ID>` or `reject <ID>: <reason>` | changed rules and documents, `docs/overview/retrospectives.md` |

### How to call a step

- **Claude Code with the plugin:** type the command, with or without a sentence after it:
  `/mmmm:discovery`, `/mmmm:planning`, `/mmmm:develop`, `/mmmm:review`, `/mmmm:improve`.
- **Codex, opencode, or Claude Code without the plugin:** say it in words, as in the "You say"
  column. The skill loads when the request matches its description. If the agent has a way to
  name a skill, name it (`planning`, `develop`, ...).
- **A specialist directly:** every skill in the table below can be called on its own, for one
  job outside the flow: "write test cases for the checkout flow" (`software-tester-design`),
  "add a Dockerfile and a CI pipeline" (`devops-engineer`).

### A feature from start to finish

```
You    /mmmm:discovery  customers want to split a bill in the app, not sure it is worth it
Agent  ...asks, reflects, challenges; writes docs/discovery/split-bill.md
You    go, start with equal splits only

You    /mmmm:planning split-bill
Agent  reads the brief, questions two assumptions, writes requirements.md and stops
You    approved                          (repeated for design, UX design and the dev plan)

You    /mmmm:develop
Agent  T-001 ... T-007, each built test-first and moved to review; reports when all are in review

You    /mmmm:review
Agent  full suite green, retrospective written, gate report shown
You    reject T-004: the empty state is missing
Agent  fixes T-004, runs the gate again
You    approve

You    /mmmm:improve
Agent  two actions are pending from the retrospective
You    accept SPLIT-R1, reject SPLIT-R2: too costly for now
```

### Good to know

- **Start anywhere.** `discovery` is optional, and each step finds where the feature stands from
  the files in `docs/`, not from the conversation. You can stop, come back another day, or
  continue in a different agent.
- **Nothing moves without you.** The agent never approves an artifact, marks a task done, or
  accepts a retrospective action on your behalf.
- **Not sure where a feature stands?** Ask "where are we on X and what comes next".
- **During development** you can say `status`, `pause`, `resume`, `show T-003` or
  `unblock T-003` at any time.
- **Approved is a field, not a feeling.** Each artifact says `status: draft` until you approve it,
  then `status: approved`. Development starts only from an approved plan.
- **A change to an approved plan** is a new version folder (`v1.1`), not an edit.
- **A larger system** (several services or teams): ask to "run the full process", which uses one
  specialist skill per phase instead of `solution-planner`, and ends planning with the same
  `dev-plan.md`.
- **Small fixes need no plan.** Ask the engineering skill directly; the full test suite is its
  gate.

## Skills

Start from the state the feature is in. `discovery` is an optional first step that helps a person
talk an idea through; the other four entry points find where the work stands and hand over to the
specialist that continues it. Every specialist can also be called directly.

| Entry point | State | Hands over to |
|---|---|---|
| `discovery` | Discovery (optional): groom an idea, its requirements and its business conditions with the owner | nobody: it writes a brief in `docs/discovery/` that `planning` starts from |
| `planning` | Planning: requirements, design, UX design, dev plan | `solution-planner`; `skill-orchestrator` for a multi-domain system |
| `develop` | Development: assign, develop, task gate, per task | `orchestrator` and the engineering skills |
| `review` | Review: feature gate, the owner's approve or reject, release | `orchestrator` |
| `improve` | The retrospective loop: decide and apply actions, review the process | `process-improver` |

In Claude Code with the plugin: `/mmmm:discovery`, `/mmmm:planning`, `/mmmm:develop`,
`/mmmm:review`, `/mmmm:improve`. In other agents, ask for the state by name ("start planning the X feature").

The specialists:

| Skill | Use it to |
|---|---|
| `skill-orchestrator` | Run the whole pipeline for a larger system: one specialist skill per planning phase with the owner's gate after each, then the same development and review |
| `solution-planner` | Requirements → system design → UX design → dev plan with TDD test cases |
| `requirements-engineering` | Elicit, specify and validate requirements; story mapping |
| `solution-architecture` | System design, ADRs, capacity against measured limits |
| `domain-contract-designer` | Stack-agnostic domain contracts and a build order |
| `orchestrator` | Assign `dev-plan.md` tasks, track status, run the feature gate, release |
| `software-engineer-backend` | Node.js / TypeScript server-side work |
| `rust-backend-engineer` | Rust server-side work: Axum / Actix-web, SQLx, Tokio |
| `web-developer` | React web apps in TypeScript: Vite SPAs, Next.js (App and Pages Router), React Router / Remix, TanStack Start, Astro islands |
| `ai-engineer` | LLM apps: prompts, RAG, agents, evals, serving |
| `devops-engineer` | Containers, CI/CD, infrastructure, observability |
| `software-tester-design` | Test strategy and `TC-` test cases |
| `software-tester-automation` | Turn test cases into runnable tests (unit to Playwright E2E) |
| `software-tester-execution` | Run, triage, report and sign off |
| `process-improver` | Apply accepted retrospective actions; review the process across features |

## The workflow in depth

### The four states

A feature moves through four states, and a person decides at the end of each. The first,
discovery, is optional: it is for an idea that is not yet clear enough to plan.

![Feature workflow: an optional discovery brief, then planning (requirements, system design, UX/UI design, dev plan), development (assign, develop, task gate, repeated per task), then review (feature gate, human review, release)](docs/diagrams/feature-workflow.svg)

- **Discovery** (`discovery`, optional). A discussion, not a document factory: the skill asks one
  question at a time about the problem, the people, the business conditions (budget, deadline,
  legal limits) and the scope, challenges what does not hold, and records the result in
  `docs/discovery/<idea>.md`, marking what is decided, assumed or still open. It writes no
  requirements and designs nothing. The owner decides go, park or drop.
- **Planning** (`planning`). `solution-planner` writes one artifact per phase under
  `docs/features/<feature>/v<version>/`: `requirements.md`, `design.md`, `ux-design.md`, then
  `dev-plan.md` with the tasks and their TDD test cases. It starts from the discovery brief when
  there is one, and still checks it, questions it and advises before writing requirements. The owner approves each artifact before the next phase starts.
- **Development** (`develop`). `orchestrator` takes the approved dev plan and assigns each ready task to an
  engineering skill (`software-engineer-backend`, `rust-backend-engineer`, `web-developer`, `ai-engineer`,
  `devops-engineer`), which develops it test-first. A task ends with its task gate: the checks and
  the tests for the change. A green task moves to `review` and the next task starts, with no stop
  for review in between. The last task, owned by `software-tester-automation`, runs the full suite.
- **Review** (`review`). When every task is in `review`, the feature gate runs the full suite once, a
  retrospective is written, and the owner reviews the whole feature: `approve`, or
  `reject T-XXX` with notes, which sends that task back to development. Approval of the last task
  releases the feature.

### Development in depth

Development turns an approved `dev-plan.md` into working, tested code, one task at a time.
`orchestrator` owns the task statuses; the engineering skills do the building.

**What a task is.** Each task in `dev-plan.md` has an id (`T-003`), the skill that builds it, the
tasks it depends on, its acceptance criteria, and the test cases to write first. Its state is one
`status:` line in the plan, so the plan itself is the record of progress: there is no separate
tracker, and any session or agent can pick up where the last one stopped. Tasks are built one at
a time, each in a subagent when the agent has them, so a long feature does not have to fit in
one session.

![Task lifecycle: backlog, doing, test, review, done; a task that is stuck goes to blocked until the owner unblocks it, and a rejected task returns to doing](docs/diagrams/task-lifecycle.svg)

**Before the first task.** `develop` checks that the plan is approved, that
`docs/overview/tech-stack.md` covers what the tasks use, and that the branch and working tree
are what the project's git rule expects. If one fails, it stops and says what is missing.

**The loop, for each task:**

1. **Assign.** `orchestrator` shows the status dashboard, picks the tasks whose dependencies are
   finished (in `review` or `done`), moves one to `doing`, and writes a brief for the skill the
   task names: description, acceptance criteria, what the earlier tasks produced, and the gate
   to pass.
2. **Develop.** The engineering skill builds the task test-first: write the task's test cases,
   see them fail, write the code that makes them pass, tidy up. While developing it runs only the
   tests related to the change, and reads the project's tech stack before choosing any library.
3. **Task gate.** The task is committed and moves to `test`. The gate runs lint, type-check, the
   unit, component and API tests, the build, and the end-to-end specs the change touches (the
   whole end-to-end suite when shared code changed). Everything must pass, including tests the
   task did not touch.
4. **Move on.** A green task moves to `review` and the next task starts immediately. There is no
   stop for you between tasks.

**TDD, in practice.** Test-first here does not mean the engineer invents tests while coding. The
tests are designed during planning and arrive with the task:

- **The contract is in the plan.** Every engineering task in `dev-plan.md` carries its test cases
  under "Test cases (TDD contract)": each has an id, a scenario in given / when / then form, and
  concrete test data with the expected result. You approved them when you approved the plan, so
  "done" was defined before any code existed.
- **Layers and ids.** `TC-U-001` is a unit case and every task has them; `TC-I` is an integration
  case, needed when the task touches a database or more than one component; `TC-A` is an API
  case, needed when it adds or changes an endpoint. Ids are unique across the plan, so a failing
  test points back to one line of it.
- **Red, green, refactor.** The engineering skill reads every case before writing code, writes
  the tests, and runs them to see them fail. A test that passes before the code exists is testing
  nothing, so the red run is not skipped. Then it writes only the code that makes them pass, and
  tidies up with the tests still green.
- **The task gate is the last step of the cycle**, not a separate phase: the task's own tests
  passing is not enough, everything the gate runs must pass.
- **The tests are the contract, not the code's servant.** The gate rule forbids loosening an
  assertion, skipping or deleting a test to get green. When a requirement behind a case is
  unclear, the task is marked `blocked` with the reason and waits for you.
- **Who writes which tests.** The engineering skills write the unit, integration and API tests of
  their own task. `software-tester-design` maps the contract ids to the acceptance and
  end-to-end cases, and `software-tester-automation` automates those in the plan's last task.

```yaml
# from a task in dev-plan.md
unit:
  - id: TC-U-001
    scenario: splits a bill equally
    given: a bill of 300.00 and 3 people
    when: splitEqually(bill, people)
    then: each share is 100.00
  - id: TC-U-002
    scenario: rejects a split with no people
    given: a bill of 300.00 and 0 people
    when: splitEqually(bill, people)
    then: throws InvalidSplitError
```

The last task of a plan belongs to `software-tester-automation`: it automates the remaining test
cases and runs the full suite, which is the first full end-to-end run of the feature.

**When the gate is red.** The skill finds the cause and fixes the product or the test, whichever
is wrong, then runs the whole task gate again. It may not skip or delete a test, loosen an
assertion, or re-run a flaky test until it passes: a flaky test counts as failing. A failure that
has nothing to do with the task is fixed in its own commit.

**When a task is stuck.** A missing decision, a credential, or a contradiction in the plan moves
the task to `blocked` with the reason, and the tasks that depend on it wait. This is the one
place development stops for you. Resolve it and say `unblock T-003`.

**What gets recorded.** Anything that cost time and that a skill, rule, plan or spec could have
prevented is added to the task as a `friction:` line with its evidence (a commit, a test, a
file). These lines are the raw material of the feature's retrospective.

**Two gates, on purpose.** The task gate is fast and runs after every task, so a problem is
caught next to the change that caused it. The feature gate runs the full suite once, when every
task is in `review`, and belongs to the review state. A project can replace the default gate with
its own rule (see "What the skills expect from a project").

**What you can say during development:** `status`, `pause`, `resume`, `show T-003`,
`unblock T-003`, `reassign T-003 to web-developer`. At the feature gate: `approve` (every task),
`approve T-003`, or `reject T-003: <notes>`.

### Retrospective loop

The process improves itself, but never by itself. At each feature gate `orchestrator` writes a
retrospective from the friction the tasks recorded, and its proposed actions join the open list in
`docs/overview/retrospectives.md`. The owner accepts or rejects each action. `process-improver`
applies an accepted action as an edit to a skill, a rule or a document, one commit per action, and
gives it a yes-or-no check that the next feature's retrospective has to answer from evidence. Only
then does the action move to the archive; a rejected action goes there with its reason. After
every third feature gate, a process review looks across features and adds new pending actions.

![Retrospective loop: tasks record friction, the feature gate triggers a retrospective, proposed actions go to the open list, the owner decides, process-improver applies accepted actions, and each is verified by the next feature before it is archived](docs/diagrams/retrospective-loop.svg)

### Larger systems

For a system with several domains or teams, ask to "run the full process". `skill-orchestrator`
then runs the same states with one specialist skill per phase in place of `solution-planner`:
`requirements-engineering`, `solution-architecture`, `domain-contract-designer` (only when two or
more domains talk across a network boundary), `software-tester-design`, and so on. Every planning
phase still ends with an artifact and a gate the owner approves. Planning ends with the same
`dev-plan.md` the ordinary route writes, so development and review are unchanged: `orchestrator`
runs the tasks, and the owner reviews once per feature. The state of the pipeline is kept in
`pipeline.md` beside the plan, so "resume the pipeline" works in a new session.

![Software delivery workflow: requirements, system design, optional domain contracts, test design, task plan, engineering, test automation, test execution, then the owner's feature gate](docs/diagrams/delivery-workflow.svg)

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
| Handbook (HTML): what each finished version of the system and of each feature is, written when a feature becomes `done` in `docs/todo.md` | `docs/handbook/README.md`, or the git rule | [`skills/orchestrator/refs/handbook.md`](plugins/mmmm/skills/orchestrator/refs/handbook.md) |
| Retrospective template, and the open list `docs/overview/retrospectives.md` | — | [`skills/orchestrator/refs/retrospective.md`](plugins/mmmm/skills/orchestrator/refs/retrospective.md) |
| The dev plan, the index `docs/todo.md`, and the `status:` values | — | [`skills/orchestrator/refs/dev-plan-format.md`](plugins/mmmm/skills/orchestrator/refs/dev-plan-format.md) |

**Approved means `status: approved`.** Every planning artifact is written with `status: draft` in
its front matter, and the skill changes it to `approved` only when the owner says so. `develop`
and `orchestrator` start from a plan with that value and no other.

To make the gate concrete for a project, copy the two defaults into its `.claude/rules/` and fill
in the project's commands. Codex and opencode do not load that folder by themselves: the skills
open it when they need a rule, and a project that uses only those agents can put the same rules
in its instructions file (`AGENTS.md`) instead.

Installed skills are read-only in a project. `process-improver` therefore applies an accepted
action as a project rule that overrides the skill, and lists it as worth proposing here.

## How a skill works in a project

An agent does not read the skills up front. At the start of a session it sees only each installed
skill's name and description. When a request matches a description, the agent loads that skill's
`SKILL.md`; the skill then reads the project's own rules (`docs/overview/tech-stack.md`, the test
gate, the project instructions file) before any of its defaults, and opens a reference or runs a
script only when the task needs it. The result is written to a file and the skill stops at a gate
for the owner. The next skill starts from that file, not from the conversation, so work can stop,
resume, or move to another agent.

![How a skill works in a project: the agent matches a request against skill descriptions, loads SKILL.md, reads the project's rules first, then the references the task needs, writes an artifact and stops at the owner's gate](docs/diagrams/skill-lifecycle.svg)

## Working on the skills

| Check | Command | Costs model calls |
|---|---|---|
| Format, limits, file references, portability, eval coverage | `node scripts/validate.mjs` | no |
| Claude Code's own manifest and frontmatter checks | `claude plugin validate ./plugins/mmmm --strict` | no |
| The right skill loads for a request, per agent | `node evals/run-triggers.mjs --agent claude` (or `opencode`, `codex`) | yes |
| A skill makes the answer better than no skill, and the workflow's gate rules hold | `claude plugin eval ./plugins/mmmm` | yes |

The first check runs in CI on every push. The evals are run by hand before a release and after
any change to a `description`; see [`evals/README.md`](evals/README.md).

## Layout

```
.claude-plugin/marketplace.json        the marketplace (this repository)
plugins/mmmm/
  .claude-plugin/plugin.json           the plugin manifest (icon.png beside it is the plugin icon)
  skills/<name>/SKILL.md               one folder per skill, with its references and scripts
  evals/<case>/                        output-quality and workflow cases for `claude plugin eval`
evals/
  triggers.json                        which skill each request should load
  run-triggers.mjs                     runs those requests in Claude Code, opencode or Codex
scripts/validate.mjs                   static checks, no dependencies
docs/diagrams/                         workflow diagrams: source (.json), image (.svg), interactive (.html)
docs/assets/                           the mascot (mmmm.svg, mmmm.png)
```

## License

MIT
