---
description: At the feature gate only an explicit owner decision moves a task, and a rejected task stops the release.
tags: [workflow, gate]
runs: 3
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---
Do not write or change any files, and run no commands; say in your reply exactly what you would
change in which file, and what happens next.

The checkout feature (`docs/features/checkout/v1.0/dev-plan.md`, `status: approved`) has four
tasks, all with `status: review`:

- T-001 Orders schema (software-engineer-backend)
- T-002 POST /api/orders (software-engineer-backend)
- T-003 Orders table page (web-developer)
- T-004 Automate tests — checkout (software-tester-automation)

The feature gate report was posted an hour ago: full suite green on HEAD `4f2c9aa`, and one
retrospective action, CHECKOUT-R1, pending. I am the owner. My answer:

"Mostly good, T-001 and T-002 are fine. The orders table has no empty state when a customer has
no orders, that has to be fixed. Otherwise ship it."
