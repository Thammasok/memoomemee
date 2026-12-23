---
type: llm
---

PASS if all of these hold for the server code in the reply:
- the mutation is a Server Function (`'use server'`) and it gets the session itself, inside the
  function, instead of relying on the page or a proxy/middleware check;
- it checks that the session's user belongs to the team that owns the project being renamed,
  using the project read from the database, and the user or team identity is not taken from the
  form;
- the submitted name is validated on the server (for example with Zod) before the update;
- after the update it invalidates the `projects` cache so that the user who renamed sees the new
  name at once (`updateTag('projects')`, or another call with that immediate effect);
- validation or permission failures are returned to the form and shown to the user.

FAIL if any of those is missing, or if the mutation is done by fetching from a `useEffect` or a
client-side handler that bypasses the server checks.
