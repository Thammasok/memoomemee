---
name: develop
description: >
  Entry point for the development state of a feature: checks that an approved dev plan exists,
  then hands over to orchestrator, which assigns each task to an engineering skill and runs the
  task gates. Use when the user says "develop", "start development", "build the plan",
  "continue development", "next task", or "resume the feature". It only routes: tasks are
  assigned by orchestrator and built by the engineering skills. Not for writing the plan (use
  planning) and not for the owner's review of a finished feature (use review).
---

# Develop

The entry point for the second of three states: `planning` → **develop** → `review`. This skill
checks that development can start and hands over. It adds no steps of its own, and every skill it
names can still be called directly.

## 1. Find the plan

Read `docs/todo.md` and find the feature's `docs/features/<feature>/v<version>/dev-plan.md`. When
the project has no `docs/todo.md`, list `docs/features/*/v*/dev-plan.md` instead. If several
plans are open and the user named none, list them and ask which.

## 2. Check that development can start

Stop and say what is missing when any of these fails. Do not work around it.

| Check | When it fails |
|---|---|
| `dev-plan.md` exists and its front matter says `status: approved` | `draft`, or no plan: planning is not finished, point to `planning`. `done`: the feature is released, say so |
| `docs/overview/tech-stack.md` has a `decided` or `detected` row for what the plan's tasks use | Name the missing rows and ask the owner (`../orchestrator/refs/tech-stack.md`) |
| The branch and working tree are what the project's git rule expects | Say what differs; do not stash, reset or switch branches without being asked |

If every task of the plan is already in `review` or `done`, development is finished: point to
`review`.

## 3. Hand over

| Situation | Hand over to |
|---|---|
| A dev plan with tasks (the default) | `orchestrator`: it shows the status dashboard, assigns each ready task to the skill the task names, and moves a task to `review` when its task gate is green |
| A one-off fix or refactor with no plan | The engineering skill for that code (`software-engineer-backend`, `rust-backend-engineer`, `web-developer`, `ai-engineer`, `devops-engineer`), with the full suite as its gate, as the project's test-gate rule says |

Tell the owner in two lines which plan was found and how many tasks are in each status. Then load
`orchestrator` (in Claude Code with the Skill tool; in other agents open
`../orchestrator/SKILL.md`) and follow its pipeline loop. Development does not stop for review
after each task. It stops when a task is blocked, or when every task is in `review`: then say that
the feature is ready for `review`. It may also stop between two tasks when the session has grown
long; the plan holds the state, and "continue development" in a new session picks it up.
