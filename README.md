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

**Claude Code plugin** — skills are namespaced (`/software-delivery:solution-planner`) and update
with the plugin:

```
/plugin marketplace add Thammasok/memoomemee
/plugin install software-delivery@memoomemee
```

To try a local checkout without installing: `claude --plugin-dir ./plugins/software-delivery`.

Skills load on their own when a request matches their description.

## Skills

| Skill | Use it to |
|---|---|
| `skill-orchestrator` | Run the whole pipeline, phase by phase, with a human gate after each |
| `solution-planner` | Requirements → system design → UX design → dev plan with TDD test cases |
| `requirements-engineering` | Elicit, specify and validate requirements; story mapping |
| `solution-architecture` | System design, ADRs, capacity against measured limits |
| `domain-contract-designer` | Stack-agnostic domain contracts and a build order |
| `orchestrator` | Assign `dev-plan.md` tasks, track status, run the feature gate and review |
| `software-engineer-backend` | Node.js / TypeScript server-side work |
| `web-developer` | React web apps in TypeScript: Vite single-page apps and Next.js (App Router) |
| `ai-engineer` | LLM apps: prompts, RAG, agents, evals, serving |
| `devops-engineer` | Containers, CI/CD, infrastructure, observability |
| `software-tester-design` | Test strategy and `TC-` test cases |
| `software-tester-automation` | Turn test cases into runnable tests (unit to Playwright E2E) |
| `software-tester-execution` | Run, triage, report and sign off |
| `process-improver` | Apply accepted retrospective actions; review the process across features |

## What the skills expect from a project

The skills write their artifacts under `docs/features/<feature>/v<version>/` (one Markdown file
per phase) and living documents under `docs/overview/`. They look for the project's own rules
first, and a project rule always wins over a skill:

| Convention | Where the skills look | Default when there is none |
|---|---|---|
| Tech stack: the technology for each concern, and the commands (lint, type-check, test, build, E2E) | `docs/overview/tech-stack.md` | the skill writes it from the code with [`skills/orchestrator/refs/tech-stack.md`](plugins/software-delivery/skills/orchestrator/refs/tech-stack.md) and asks the owner to confirm |
| Test gate | `.claude/rules/test-gate.md` | [`skills/orchestrator/refs/test-gate.md`](plugins/software-delivery/skills/orchestrator/refs/test-gate.md) |
| Git workflow | `.claude/rules/git.md` | [`skills/orchestrator/refs/git-workflow.md`](plugins/software-delivery/skills/orchestrator/refs/git-workflow.md) |
| Retrospective template | — | [`skills/orchestrator/refs/retrospective.md`](plugins/software-delivery/skills/orchestrator/refs/retrospective.md) |

To make the gate concrete for a project, copy the two defaults into its `.claude/rules/` and fill
in the project's commands.

Installed skills are read-only in a project. `process-improver` therefore applies an accepted
action as a project rule that overrides the skill, and lists it as worth proposing here.

## Working on the skills

| Check | Command | Costs model calls |
|---|---|---|
| Format, limits, file references, portability, eval coverage | `node scripts/validate.mjs` | no |
| Claude Code's own manifest and frontmatter checks | `claude plugin validate ./plugins/software-delivery --strict` | no |
| The right skill loads for a request, per agent | `node evals/run-triggers.mjs --agent claude` (or `opencode`, `codex`) | yes |
| A skill makes the answer better than no skill | `claude plugin eval ./plugins/software-delivery` | yes |

The first check runs in CI on every push. The evals are run by hand before a release and after
any change to a `description`; see [`evals/README.md`](evals/README.md).

## Layout

```
.claude-plugin/marketplace.json        the marketplace (this repository)
plugins/software-delivery/
  .claude-plugin/plugin.json           the plugin manifest
  skills/<name>/SKILL.md               one folder per skill, with its references and scripts
  evals/<case>/                        output-quality cases for `claude plugin eval`
evals/
  triggers.json                        which skill each request should load
  run-triggers.mjs                     runs those requests in Claude Code, opencode or Codex
scripts/validate.mjs                   static checks, no dependencies
```

## License

MIT
