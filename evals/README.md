# Evals

Two questions, two tools. Both make real model calls on your own account.

## 1. Does the right skill load? (`triggers.json`, every agent)

An agent sees only each skill's `name` and `description` until it decides to load one, so the
description is what gets tested here. Each case is one request, the skills that are right for it
(`expect`; empty means none of ours), and the neighbour it must not be confused with (`reject`).

```
node evals/run-triggers.mjs --agent claude                    # all cases, the agent's default model
node evals/run-triggers.mjs --agent claude --model haiku      # the weakest model you support
node evals/run-triggers.mjs --agent opencode --model anthropic/claude-sonnet-5
node evals/run-triggers.mjs --agent codex --case 'tester-*' --runs 3
node evals/run-triggers.mjs --agent claude --dry-run          # show the calls, make none
```

The runner gives the agent a clean temporary project that holds only these skills, sends the
request, and stops the run as soon as the agent has chosen, so a case costs about one turn. It
prints each case, then per skill how often it loaded when it should and where it should not, and
exits 1 below `--min-pass` (default 0.8). Results are written to `evals/results/`.

| Agent | State of the runner |
|---|---|
| Claude Code | run end to end |
| opencode | skill discovery checked; reading its event stream is written from the docs and not yet run, because it needs a provider login |
| Codex | written from the docs, not yet run |

Run it on more than one model: a description that works on a large model can fail on a small one.

When a case fails, fix the description, not the case: say what the skill does and when to use it
in its first sentence, and take out keywords that belong to a neighbour.

Add a case whenever a skill is added, a description changes, or a wrong load is seen in real use.
`node scripts/validate.mjs` warns when a skill has no `expect` case or no `reject` case.

## 2. Is the answer better with the skill? (`plugins/mmmm/evals/`, Claude Code)

```
claude plugin eval ./plugins/mmmm                       # every case, 3 runs, with and without the plugin
claude plugin eval ./plugins/mmmm --case 'test-design-*' --runs 1
claude plugin eval ./plugins/mmmm --max-cost-usd 10 --json results.json
```

Two kinds of case live there. Quality cases (`architecture-adr`, `nextjs-server-action`,
`test-design-password-reset`) check that a specialist's answer is better with the skill. Workflow
cases (`develop-draft-plan`, `review-partial-approval`, `pipeline-task-breakdown`) check the
rules the process depends on: no development from a plan that is not approved, no decision made
for the owner at the feature gate, and a plan from the larger-system route that `orchestrator`
can run. Add a workflow case whenever a gate rule changes.

A case is a folder with `prompt.md` and `graders/*.md`. Each case runs twice, with and without
the plugin, and the report shows the difference: a skill that does not raise the score is not
earning the context it takes. Write graders as concrete PASS / FAIL conditions on what the answer
must contain, taken from what the skill promises. One run of one case costs roughly $0.30.

There is no equivalent runner for Codex or opencode. To compare agents on quality, give them the
same `prompt.md` and judge the answers against the same grader text.
