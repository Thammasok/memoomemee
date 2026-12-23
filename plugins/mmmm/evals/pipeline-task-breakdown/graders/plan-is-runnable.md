---
type: llm
---

PASS if all of these hold:
- the reply contains a development plan meant for
  `docs/features/delivery-tracking/v1.0/dev-plan.md`, with front matter whose status is `draft`
  (not approved, not active);
- every task is a heading of the form `### T-NNN — title` followed by a fenced block with one
  field per line, including `agent:`, `depends_on:` and `status: backlog`;
- every `agent:` is the name of one skill (for example `software-engineer-backend`,
  `web-developer`, `devops-engineer`, `software-tester-automation`), never a role such as
  "backend", "frontend", "qa" or "software-engineer", and never two skills in one task;
- server work and web work are separate tasks;
- the test cases TC-A-001, TC-A-002, TC-I-001 and TC-C-001 are each cited by an engineering
  task, and TC-E-001 by the last task;
- the last task is the test automation task, owned by `software-tester-automation`, and it
  depends on the other tasks;
- the reply stops for the owner's approval of the breakdown and does not start building.

FAIL if tasks are grouped into sprints with story points instead of the format above, if the
plan is presented as already approved, or if implementation code is written.
