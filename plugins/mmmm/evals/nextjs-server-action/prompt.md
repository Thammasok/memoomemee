---
description: A Next.js mutation must be safe as a public endpoint, not only correct on the happy path.
tags: [quality, web]
runs: 3
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---
Do not write any files; answer in your reply with the code.

Our Next.js 16 app (App Router, Cache Components on, Zod, a `getSession()` helper in
`@/lib/auth`, Prisma as `db` in `@/lib/db`) lists a team's projects on `/projects`; the list is
read by a cached function tagged `projects`. Add "rename project": a form on the project row with
one text field, and the server code behind it. Only a member of the team that owns the project
may rename it. The new name should show as soon as the form has submitted.
