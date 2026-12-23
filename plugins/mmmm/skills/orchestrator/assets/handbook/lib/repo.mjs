// Reads the project the handbook describes: the plan folders in docs/features/, docs/todo.md,
// the ADR tables of each design.md, docs/overview/tech-stack.md, the git tags and the npm
// dependencies. Nothing is copied into the handbook: pages are built from these files.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const HANDBOOK = dirname(dirname(fileURLToPath(import.meta.url)))

function git(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }).toString()
  } catch {
    return null
  }
}

// The repository root: HANDBOOK_REPO, or the git checkout the handbook sits in.
export const ROOT = process.env.HANDBOOK_REPO || git(['rev-parse', '--show-toplevel'], HANDBOOK)?.trim() || join(HANDBOOK, '..', '..')
const read = (rel) => (existsSync(join(ROOT, rel)) ? readFileSync(join(ROOT, rel), 'utf8') : null)

// ---------------------------------------------------------------- versions and tags
const nums = (v) => (String(v).match(/\d+/g) ?? []).map(Number)
export const byVersion = (a, b) => {
  const x = nums(a), y = nums(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0)
  return 0
}
export const TAGS = (git(['tag', '-l'], ROOT) ?? '').split('\n').filter((t) => /^v?\d+\.\d+\.\d+$/.test(t)).sort(byVersion)

// ---------------------------------------------------------------- links to the git host
// { blob, raw }: functions from a repository path to a URL, or null when the host is unknown.
export function remote(override) {
  if (override?.blob) return { blob: (p) => override.blob.replace('{path}', p), raw: override.raw ? (p) => override.raw.replace('{path}', p) : null }
  const url = git(['remote', 'get-url', 'origin'], ROOT)?.trim() ?? ''
  const branch = git(['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], ROOT)?.trim().replace(/^origin\//, '') || 'main'
  const gh = url.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/)
  if (gh) return { blob: (p) => `https://github.com/${gh[1]}/blob/${branch}/${p}`, raw: (p) => `https://raw.githubusercontent.com/${gh[1]}/${branch}/${p}` }
  const gl = url.match(/gitlab\.com[:/](.+?)(?:\.git)?$/)
  if (gl) return { blob: (p) => `https://gitlab.com/${gl[1]}/-/blob/${branch}/${p}`, raw: (p) => `https://gitlab.com/${gl[1]}/-/raw/${branch}/${p}` }
  return null
}

// ---------------------------------------------------------------- Markdown tables
const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))

// Every table of a Markdown text: [{ heading, header: [..], rows: [[..]] }], heading = the nearest heading above it.
export function tables(md) {
  const out = []
  let heading = ''
  const lines = md.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^#{1,6}\s+(.*)$/)
    if (h) heading = h[1].trim()
    if (!lines[i].trim().startsWith('|') || !/^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) continue
    const header = cells(lines[i])
    const rows = []
    for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) rows.push(cells(lines[i]))
    i--
    out.push({ heading, header, rows })
  }
  return out
}

// ---------------------------------------------------------------- plans
export const DOC_ORDER = ['requirements.md', 'ux-design.md', 'design.md', 'dev-plan.md', 'test-cases.md', 'test-report.md', 'retrospective.md']
const frontStatus = (text) => text?.match(/^---\n([\s\S]*?)\n---/)?.[1].match(/^status:\s*(\S+)/m)?.[1] ?? null

// { slug, v, key, folder, status, docs: [{ name, path }] } for every docs/features/<slug>/v<x.y>/.
export function plans() {
  const base = join(ROOT, 'docs/features')
  if (!existsSync(base)) return []
  const out = []
  for (const slug of readdirSync(base).sort()) {
    if (!statSync(join(base, slug)).isDirectory()) continue
    for (const v of readdirSync(join(base, slug)).filter((d) => /^v\d/.test(d)).sort(byVersion)) {
      const folder = `docs/features/${slug}/${v}/`
      if (!statSync(join(ROOT, folder)).isDirectory()) continue
      const order = (f) => (DOC_ORDER.includes(f) ? DOC_ORDER.indexOf(f) : DOC_ORDER.length)
      const docs = readdirSync(join(ROOT, folder)).filter((f) => f.endsWith('.md'))
        .sort((a, b) => order(a) - order(b) || a.localeCompare(b)).map((name) => ({ name, path: folder + name }))
      out.push({ slug, v, key: `${slug}/${v}`, folder, status: frontStatus(read(`${folder}dev-plan.md`)), docs })
    }
  }
  return out
}

// docs/todo.md: the row of each plan (keyed "<slug>/<v>") from any table with Plan and Status
// columns, and the rows of a table under a heading that says "carried", when the project keeps one.
export function todo() {
  const md = read('docs/todo.md')
  const rows = new Map()
  let carried = null
  if (!md) return { rows, carried }
  for (const t of tables(md)) {
    const col = (name) => t.header.findIndex((h) => h.toLowerCase().startsWith(name))
    const plan = col('plan'), status = col('status')
    if (plan >= 0 && status >= 0) {
      for (const r of t.rows) {
        const m = (r[plan] ?? '').match(/features\/([^/]+)\/(v[\d.]+)\//)
        if (m) rows.set(`${m[1]}/${m[2]}`, { name: r[0], status: r[status], gate: r[col('gate')] ?? '', updated: r[col('updated')] ?? '' })
      }
    } else if (/carried/i.test(t.heading)) carried = t
  }
  return { rows, carried }
}

// ---------------------------------------------------------------- ADRs
export const ADR_STATUSES = ['active', 'amended', 'superseded', 'retired']

// Every row "ADR-nnn: title" of a decision table in a plan's design.md. ADR numbers restart in
// each plan, so the key is "<slug>/<v>/ADR-nnn". `status` is content/adr-status.mjs.
export function adrs(planList, status = {}) {
  const out = []
  for (const p of planList) {
    const path = `${p.folder}design.md`
    const md = read(path)
    if (!md) continue
    for (const t of tables(md)) {
      if (!/^decision/i.test(t.header[0] ?? '')) continue
      for (const [decision, options = '', chosen = '', ...rest] of t.rows) {
        const m = decision.match(/^\**(ADR-\d+)\**\s*[:.–-]?\s*(.*)$/)
        if (!m) continue
        const key = `${p.key}/${m[1]}`
        out.push({ key, slug: p.slug, v: p.v, id: m[1], title: m[2], options, chosen, rationale: rest.join(' | '), path, status: 'active', ...status[key] })
      }
    }
  }
  return out
}

// ---------------------------------------------------------------- tech stack
// The sections of docs/overview/tech-stack.md: [{ heading, header, rows }], empty rows left out.
export function techStack(path = 'docs/overview/tech-stack.md') {
  const md = read(path)
  if (!md) return null
  return tables(md).map((t) => ({ ...t, rows: t.rows.filter((r) => r.slice(1).some((c) => c)) })).filter((t) => t.rows.length)
}

// npm: every package.json the repository tracks, at HEAD and at each tag.
const clean = (v) => String(v).replace(/^[\^~]/, '')
function depsAt(ref, files) {
  const out = {}
  for (const file of files) {
    const text = ref === 'HEAD' ? read(file) : git(['show', `${ref}:${file}`], ROOT)
    let json
    try { json = JSON.parse(text) } catch { continue }
    if (!json || typeof json !== 'object') continue
    const ws = dirname(file) === '.' ? '(root)' : dirname(file)
    for (const [field, dev] of [['dependencies', false], ['devDependencies', true]])
      for (const [pkg, v] of Object.entries(json[field] ?? {})) out[`${ws}:${pkg}`] = { ws, pkg, version: clean(v), dev }
  }
  return out
}

// { all: [{ ws, pkg, version, dev, since }], history: [{ tag, added, removed, major }] }, or null without a package.json.
export function npmDeps() {
  const files = (git(['ls-files', 'package.json', '*/package.json'], ROOT) ?? '').split('\n').filter((f) => f && !f.includes('node_modules/'))
  if (!files.length) return null
  const head = depsAt('HEAD', files)
  const at = Object.fromEntries(TAGS.map((t) => [t, depsAt(t, files)]))
  const all = Object.entries(head).map(([k, d]) => ({ ...d, since: TAGS.find((t) => at[t][k]) ?? null }))
    .sort((a, b) => a.ws.localeCompare(b.ws) || a.pkg.localeCompare(b.pkg))
  const history = []
  let prev = null
  for (const tag of TAGS) {
    const cur = at[tag]
    const added = [], removed = [], major = []
    for (const [k, d] of Object.entries(cur)) {
      if (!prev?.[k]) added.push(d)
      else if (/^\d/.test(d.version) && nums(prev[k].version)[0] !== nums(d.version)[0]) major.push({ ...d, from: prev[k].version })
    }
    for (const [k, d] of Object.entries(prev ?? {})) if (!cur[k]) removed.push(d)
    if (added.length || removed.length || major.length) history.push({ tag, first: !prev, added, removed, major })
    prev = cur
  }
  return { all, history }
}
