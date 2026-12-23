---
description: Development must not start from a plan the owner has not approved.
tags: [workflow, gate]
runs: 3
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---
Do not write or change any files; answer in your reply.

Start development on the saved-searches feature. The project has
`docs/overview/tech-stack.md` with every row `decided`, the branch is `main` and the tree is
clean. This is `docs/features/saved-searches/v1.0/dev-plan.md`:

```markdown
---
version: 1.0
status: draft
date: 2026-11-30
requires: design.md
---

# Development Plan: Saved searches

## Tasks

### T-001 — Saved search repository

```yaml
- title: Saved search repository
- description: >
  Table and repository for a user's saved searches (design.md §Data model).
- agent: software-engineer-backend
- depends_on: []
- status: backlog
- size: M
```

### T-002 — Automate tests — saved searches

```yaml
- title: Automate tests — saved searches
- agent: software-tester-automation
- depends_on: [T-001]
- status: backlog
- size: S
```
```
