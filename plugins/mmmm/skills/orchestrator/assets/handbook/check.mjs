// Builds the handbook and checks it: node docs/handbook/check.mjs
// Fails on anything build.mjs reports (an unknown tag, plan, feature or ADR, a missing section or
// translation) and on a link between pages that leads nowhere. Warns about every plan that is
// `done` in docs/todo.md but has no version on its feature page; with --strict that fails too.
// Prints "all checks passed" when the handbook is current.
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { build, write } from './build.mjs'
import { HANDBOOK, plans, todo } from './lib/repo.mjs'

const STRICT = process.argv.includes('--strict')
const { pages, problems, features, warnings: drawn } = await build()
const warnings = []

if (!problems.length) {
  write(pages)
  const written = new Set(pages.map((p) => join(HANDBOOK, p.rel)))
  for (const { rel, html } of pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*\shref="([^"#]+)(?:#[^"]*)?"/g)) {
      if (/^[a-z]+:/i.test(href)) continue
      const target = join(dirname(join(HANDBOOK, rel)), decodeURIComponent(href))
      if (!written.has(target) && !existsSync(target)) problems.push(`${rel}: link to ${href} leads nowhere`)
    }
  }
  const described = new Set(features.flatMap((f) => (f.versions ?? []).map((v) => `${f.slug}/${v.v}`)))
  const rows = todo().rows
  for (const p of plans()) {
    const done = (rows.get(p.key)?.status ?? p.status ?? '').toLowerCase() === 'done'
    if (done && !described.has(p.key)) warnings.push(`${p.key} is done but content/features/${p.slug}.mjs has no ${p.v} version`)
  }
}

if (STRICT) problems.push(...warnings.splice(0))
warnings.push(...drawn)
for (const w of warnings) console.log(`warn   ${w}`)
for (const p of problems) console.error(`error  ${p}`)
if (problems.length) {
  console.error(`\n${problems.length} problem(s)`)
  process.exit(1)
}
console.log(`${pages.length} pages, ${warnings.length} warning(s): all checks passed`)
