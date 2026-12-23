# E2E tests with Playwright

How to build and extend a Playwright suite is described once, in the `software-tester-automation`
skill (`../../software-tester-automation/references/e2e-playwright.md`): layout, the shape of a
test, the `parallel` / `serial` / `final` projects, the screen-state walkers and the waiting rules.
Read that file, and the project's own description of its suite, before writing or changing a spec.

What a web developer needs most often:

- Run the specs your change touches with the project's command. Never beside the unit suites.
- Specs find elements by role and accessible name. When you rename a label, an `aria-label` or a
  heading, search the E2E folder for the old text.
- A new screen state (a dialog, an empty or error state) is added to the project's list of screen
  states, so the accessibility and narrow-screen checks visit it.
- Run E2E against the production build (`vite preview`) where the project allows it. On the dev
  server, a lazy chunk first loaded mid-test can trigger a dependency re-optimisation that reloads
  the page under the test: load such routes once in the global setup.
