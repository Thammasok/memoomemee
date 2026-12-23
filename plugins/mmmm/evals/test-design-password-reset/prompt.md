---
description: A test-design request must produce traceable test cases, not test code.
tags: [quality, testing]
runs: 3
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---
Design the test cases for our password-reset flow. Do not write any files; answer in your reply.

The flow: the user enters an email, we send a reset link that is valid for 30 minutes and can be
used once, the new password must be 12 to 64 characters, and after 5 requests in an hour the
account is rate limited for an hour. I want the cases only, no test code.
