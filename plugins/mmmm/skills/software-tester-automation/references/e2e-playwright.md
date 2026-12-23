# E2E tests with Playwright

Patterns for building a Playwright suite that stays reliable when it runs in parallel, and for
adding to one. A project that already has a suite describes it in its own documents (the project
instructions file, a test code map, the comments in its Playwright config): read those first and
follow the project's layout, helpers and commands. Where they disagree with this file, they are
right.

## When a case is an E2E case

An E2E test costs seconds where a unit test costs milliseconds, so most cases stay in the unit and
API suites. Put a case here only when it needs a real browser or the real stack:

- a journey through real sign-in, the real API and the real database;
- real layout: scrolling, pinned columns, narrow-screen overflow, focus order, measured contrast, axe;
- what leaves the browser: requests, storage, downloads, the clipboard;
- wall-clock timing in a real browser.

Logic, validation, a component's states and an API's status codes belong in the unit, API and
component suites.

## Layout

```
e2e/
  playwright.config.ts   projects, workers, the servers under test
  global-setup.ts        waits for the servers, one-time warm-up
  <prefix>-<area>.spec.ts
  lib/
    kit.ts               users, sessions, sign-in helpers
    <prefix>.ts          one feature's seeds and locators
    states.ts            the screen states the a11y and responsive walkers visit
    *.test.ts            pure unit tests of these helpers
  .output/               reports, traces, server logs (git-ignored)
```

Name a spec `<feature prefix>-<area>.spec.ts`. Common areas: the flows, `-keyboard`, `-a11y`,
`-responsive`, `-privacy`, `-perf`. Page objects are optional: a helper file that exports seed
functions and locator functions is often enough.

## Running

Use the project's commands. In Playwright's own terms:

```bash
playwright test                          # everything
playwright test orders-entries           # one file
playwright test -g "TC-E-1503"           # one test
playwright test orders-entries --repeat-each=5   # a new spec, before its task goes to review
```

Never beside the unit suites or another E2E run on the same machine. On a failure read the
result folder's `error-context.md` first (it has the page's accessibility tree), then the trace;
copy both out of the way before the next run empties the folder.

## The shape of a test

```ts
import { expect, test } from '@playwright/test'
import { openFavorites, seedFavoritesA, starOf } from './lib/favorites.ts'

test.describe('favorite stars', () => {
  test('TC-E-1770: a press fills the star at once and it stays after a reload', async ({ page }) => {
    const { user, api, items } = await seedFavoritesA()    // a fresh user, seeded through the real API
    await openFavorites(page, user)                        // signed in without the sign-in form
    await starOf(page, 'Alpha').click()
    await expect(starOf(page, 'Alpha')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => (await api.getItem(items.Alpha.id))['favorite']).toBe(true)
    await page.reload()
    await expect(starOf(page, 'Alpha')).toHaveAttribute('aria-pressed', 'true')
  })
})
```

- **The title starts with the `TC-` id** from the feature's `test-cases.md`, so a report can match
  results to cases. A case pinned to a known finding carries the finding id
  (`TC-E-2682 [F-FIN-1] ...`) and is declared with `test.fail`; remove the `test.fail` when the
  finding is fixed.
- **Every test makes its own user** (or its own tenant, or whatever isolates data in the product).
  Never share a user between tests, and never count rows across the database: other workers write
  at the same time, so every count is scoped to the test's own user.
- **Seed and read back through the real API.** Assert what was saved by reading it back, with
  `expect.poll` when the save is still in flight.
- **Sign in without the form.** Store a session before the app's scripts run and open the page.
  Use the sign-in form only in the auth specs.
- **A feature gets a helper file.** Seeds are named datasets, locators are functions of `page`.
  Move a helper into `lib/` once two specs need it.
- **Locators by role and accessible name**, in one fixed locale. Scope a query to its landmark when
  two elements share a role and a name. A `data-` attribute is used only where there is no role to
  ask for.
- **A failing server answer** is made with `page.route(...)` and `route.fulfill({ status: 500, ... })`,
  then `route.continue()` for the retry.
- **Prove a new seed or helper** against the real API before the specs that use it are written.

## Projects: parallel, serial, final

Three Playwright projects keep a parallel run honest:

| Project | Which tests | How they run |
|---|---|---|
| `parallel` | every test not in the two below | spread per test over the workers |
| `serial` | tests that share one fixed resource (a single mock user, a global setting) | one worker, beside `parallel` |
| `final` | specs with a wall-clock assertion, and whole-run checks such as a server-log scan | one worker, after both |

Tag the shared-resource tests (for example `{ tag: '@serial' }`) and add a unit test that fails
when such a test is untagged. A spec with a wall-clock assertion goes in `final` from the start, so
it does not measure the other workers' load: it waits for a quiet CPU, measures a median or p95
over several repeats, and logs its figures for the project's performance baseline. Never raise a
budget to get green: a missed budget on a quiet machine is a finding.

## Screen-state walkers (a11y and responsive)

Rather than one large accessibility test, list every state of a feature's screens (empty, loaded,
dialog open, error) in one place and generate one test per state and variant, so a failing state
names itself and the states spread over the workers. To cover a new screen state, add an entry to
the list. When entering a state writes data, give that state its own fresh seed so no other state
sees what it wrote.

## Waiting

Run with `retries: 0`: a test that passes only sometimes is a failing test. Wait for the real
signal.

- No `waitForTimeout` as a guess. A fixed wait is for a fixed product time (a 5 s Undo toast, a
  colour transition) and says so in a comment.
- After a menu, picker or dialog closes, wait for its content to leave the page before typing,
  pressing a key or querying anything else: focus returns to the trigger only when the content
  unmounts, and while a Radix overlay is closing it sets `aria-hidden` on the rest of the page, so
  `getByRole` finds nothing and `isVisible()` is false there.
- A Radix radio group checks an item on an arrow key only while the key is held: press with
  `keyboard.down`, wait for focus to reach the item, then `keyboard.up`. In a Radix menu, focus
  moves on the next frame: wait one `requestAnimationFrame` after each ArrowDown before reading
  focus.
- A toggle ignores a press on the pressed button: wait for the other button to be pressed before
  clicking back.
- Wait for the specific busy block, not any `aria-busy` element (a page skeleton is one too).
- Before a full page load, wait for a save in flight to land (`expect.poll` on the API), or the
  load cancels it.
- On a dev server, wait for the page to settle after opening it, so a late module reload cannot
  wipe typed input. Prefer running E2E against a production build.

## Adding a spec

1. The case is in the feature's `test-cases.md` with a `TC-E-` id.
2. Write `<prefix>-<area>.spec.ts`; put shared seeds and locators in `lib/<prefix>.ts`.
3. A wall-clock spec goes in the `final` project. A shared-resource test is tagged for `serial`.
4. Run it with `--repeat-each=5` on the default workers. One failure in the repeats is a race: fix
   the wait.
5. Record the ids, files and helpers where the project keeps its test map, and add them to the
   feature's test report.
