# Dependency Resolver

How the Orchestrator resolves task dependencies and detects problems.

---

## Dependency Graph Rules

### Ready-to-assign criteria (ALL must be true):
1. Task status is `backlog`
2. Every task ID in `depends_on` has status `review` or `done` (a task in `review` has passed its task gate and counts as finished)
3. No circular dependency exists involving this task

### Blocked propagation:
- When T-003 becomes `blocked`, any task that `depends_on: [T-003]` cannot start
- Display these as "waiting on T-003" in the dashboard — do NOT mark them `blocked`
- They remain `backlog` until T-003 is unblocked and reaches `review`

---

## Cycle Detection

Before starting any session, check for circular dependencies:

**Algorithm:**
```
For each task T:
  Walk the depends_on chain
  If you encounter T again → CYCLE DETECTED
```

**If cycle found:**
```
⚠️ DEPENDENCY CYCLE DETECTED

T-003 → T-005 → T-008 → T-003

This plan cannot execute. A fix to an approved plan is a new plan version:
return to planning to correct the task breakdown before proceeding.
```

Never attempt to proceed with a cyclic dependency graph.

---

## Order of assignment

Several tasks can be ready at once, but they share one working tree, so they are assigned one at
a time (`SKILL.md`, "One task at a time"). When more than one is ready, take them in this order:

1. a task on the critical path;
2. the task that unblocks the most others;
3. the lowest task id.

Show the ones that wait as `ready` in the dashboard:

```
🔄 Assigning T-003 → software-engineer-backend
   Ready next: T-004 (web-developer), T-005 (software-engineer-backend)
```

Two tasks run side by side only when each has its own worktree or branch and the project's git
rule allows it.

---

## Dependency Summary Table

Build this at startup for quick reference:

```
Task   | Depends On      | Blocks          | Status
-------|-----------------|-----------------|--------
T-001  | —               | T-003, T-004    | review
T-002  | —               | T-004           | review
T-003  | T-001           | T-005           | doing
T-004  | T-001, T-002    | T-005           | backlog
T-005  | T-003, T-004    | —               | backlog
```

Update this table every time any status changes.

---

## Critical Path Calculation

**Critical path** = longest chain of dependent tasks (by count or estimated effort).

At startup, calculate and display:
```
Critical path: T-001 → T-003 → T-005
Estimated minimum time: [sum of sizes on critical path]
```

Tasks not on the critical path do not delay delivery when they finish on time. Prioritize critical path tasks when there is a choice.
