#!/usr/bin/env node
// Static checks for every skill in this repository. No dependencies, no model calls.
//
//   node scripts/validate.mjs            errors fail the run, warnings do not
//   node scripts/validate.mjs --strict   warnings fail the run too
//
// Errors are things that make a skill fail to load, or load wrong, in at least one agent
// (Claude Code, Codex, opencode all follow https://agentskills.io/specification).
// Warnings are things that cost quality but still load.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, relative, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const STRICT = process.argv.includes('--strict')

const NAME_MAX = 64
const DESCRIPTION_MAX = 1024
const BODY_LINES_MAX = 500
const SPEC_KEYS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])
const BUNDLE_DIRS = ['references', 'refs', 'scripts', 'assets']

// Names that exist in one agent only. A skill that tells the model to use one of these
// does nothing, or the wrong thing, in the other agents.
const AGENT_ONLY = [
  [/\bAskUserQuestion\b/, 'AskUserQuestion is a Claude Code tool'],
  [/\bTodoWrite\b/, 'TodoWrite is a Claude Code tool'],
  [/\b(Task|Agent) tool\b/, 'the Task/Agent tool is Claude Code; say "a subagent, if the agent has them"'],
  [/\$\{?CLAUDE_(PLUGIN_ROOT|SKILL_DIR|PROJECT_DIR)\}?/, 'Claude Code path variable; use a path relative to the skill'],
  [/\$ARGUMENTS\b/, '$ARGUMENTS is substituted by Claude Code only'],
  [/^!`/m, '!`command` preprocessing runs in Claude Code only'],
]

const problems = []
const report = (level, file, message) => problems.push({ level, file: relative(ROOT, file), message })
const error = (file, message) => report('error', file, message)
const warn = (file, message) => report('warn', file, message)

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    error(file, `not valid JSON: ${e.message}`)
    return null
  }
}

// The subset of YAML that skill frontmatter uses: top-level `key: value`, quoted values,
// folded (>) and literal (|) blocks, and nested maps (kept as raw text).
function parseFrontmatter(text, file) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) {
    error(file, 'no YAML frontmatter: the file must start with a --- block')
    return null
  }
  const fields = {}
  const lines = m[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const kv = line.match(/^([A-Za-z][\w-]*):(?:\s+(.*))?$/)
    if (!kv) {
      error(file, `frontmatter line ${i + 2} is not "key: value": ${line.trim().slice(0, 60)}`)
      continue
    }
    const key = kv[1]
    let value = (kv[2] ?? '').trim()
    const block = []
    while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || !lines[i + 1].trim())) block.push(lines[++i])
    if (/^[>|][+-]?$/.test(value)) {
      value = value[0] === '>' ? block.map((l) => l.trim()).join(' ') : block.map((l) => l.trim()).join('\n')
    } else if (block.some((l) => l.trim())) {
      value = [value, ...block.map((l) => l.trim())].join(' ')
    }
    value = value.trim()
    const quote = value[0]
    if ((quote === '"' || quote === "'") && value.endsWith(quote) && value.length > 1) {
      value = value.slice(1, -1)
      value = quote === '"' ? value.replace(/\\(["\\])/g, '$1') : value.replace(/''/g, "'")
    } else if (key === 'description' && kv[2] && !/^[>|]/.test(kv[2]) && /:\s/.test(value)) {
      error(file, 'description is unquoted and contains ": " — strict YAML parsers (Codex, opencode) reject it; quote it')
    }
    if (key in fields) error(file, `frontmatter key "${key}" appears twice`)
    fields[key] = value
  }
  return { fields, body: text.slice(m[0].length) }
}

function walk(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(path))
    else out.push(path)
  }
  return out
}

function checkSkill(skillDir, seenNames) {
  const file = join(skillDir, 'SKILL.md')
  const dirName = basename(skillDir)
  if (!existsSync(file)) return error(skillDir, 'folder has no SKILL.md (the name is case-sensitive)')

  const text = readFileSync(file, 'utf8')
  const parsed = parseFrontmatter(text, file)
  if (!parsed) return
  const { fields, body } = parsed

  const name = fields.name
  if (!name) error(file, 'frontmatter has no name')
  else {
    if (name.length > NAME_MAX) error(file, `name is ${name.length} characters; the limit is ${NAME_MAX}`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) error(file, `name "${name}" must be lowercase letters, digits and single hyphens`)
    if (name !== dirName) error(file, `name "${name}" does not match its folder "${dirName}" (opencode uses the folder, Claude and Codex the name)`)
    if (/\b(anthropic|claude)\b/.test(name)) error(file, `name "${name}" uses a reserved word`)
    if (seenNames.has(name)) error(file, `name "${name}" is also used by ${relative(ROOT, seenNames.get(name))}`)
    seenNames.set(name, file)
  }

  const description = fields.description
  if (!description) error(file, 'frontmatter has no description: no agent can decide when to load this skill')
  else {
    if (description.length > DESCRIPTION_MAX)
      error(file, `description is ${description.length} characters; the limit is ${DESCRIPTION_MAX} (over by ${description.length - DESCRIPTION_MAX})`)
    if (/<[a-zA-Z/][^>]*>/.test(description)) error(file, 'description contains an XML/HTML tag')
    if (description.length < 40) warn(file, 'description is very short: say what the skill does and when to use it')
  }

  for (const key of Object.keys(fields)) if (!SPEC_KEYS.has(key)) warn(file, `frontmatter key "${key}" is not in the Agent Skills spec; other agents ignore it`)

  const bodyLines = body.split('\n').length
  if (bodyLines > BODY_LINES_MAX)
    warn(file, `body is ${bodyLines} lines; over ${BODY_LINES_MAX} the whole file is loaded on every use — move detail into references/`)

  // Paths the skill mentions must exist; files it ships must be mentioned somewhere.
  const docs = [file, ...walk(skillDir).filter((f) => f !== file && f.endsWith('.md'))]
  const mentioned = new Set()
  for (const doc of docs) {
    const docText = readFileSync(doc, 'utf8')
    const pathRe = new RegExp(`(?<![\\w./-])((?:\\.\\./[a-z0-9-]+/)?(?:${BUNDLE_DIRS.join('|')})/[\\w./-]*[\\w-]\\.[a-z0-9]+)`, 'g')
    for (const [, ref] of docText.matchAll(pathRe)) {
      // A path is relative to the skill root by convention, or to the file that mentions it.
      const candidates = [resolve(skillDir, ref), resolve(dirname(doc), ref)]
      const hit = candidates.find((c) => existsSync(c))
      if (hit) mentioned.add(hit)
      else if (ref.startsWith('../')) error(doc, `mentions ${ref}, which does not exist`)
      else if (doc === file) error(doc, `mentions ${ref}, which this skill does not ship`)
      // Inside a reference file an unresolved path is usually an example of a project layout.
    }
    for (const [re, why] of AGENT_ONLY) if (re.test(docText)) warn(doc, `not portable: ${why}`)
  }
  for (const f of walk(skillDir)) {
    if (f === file || !BUNDLE_DIRS.includes(relative(skillDir, f).split(/[\\/]/)[0])) continue
    if (!mentioned.has(f)) warn(f, 'shipped but never mentioned by the skill, so no agent will read it')
    if (/\.(sh|py|mjs|js)$/.test(f) && readFileSync(f, 'utf8').startsWith('#!') && !(statSync(f).mode & 0o111))
      warn(f, 'has a shebang but is not executable (chmod +x)')
  }
}

function checkPlugin(pluginDir, entry, seenNames) {
  const manifestFile = join(pluginDir, '.claude-plugin', 'plugin.json')
  if (!existsSync(manifestFile)) return error(pluginDir, 'no .claude-plugin/plugin.json')
  const manifest = readJson(manifestFile)
  if (!manifest) return
  if (manifest.name !== entry.name) error(manifestFile, `name "${manifest.name}" differs from the marketplace entry "${entry.name}"`)
  if (!manifest.version) warn(manifestFile, 'no version: installed copies cannot tell that the plugin changed')

  const skillsDir = join(pluginDir, 'skills')
  if (!existsSync(skillsDir)) return error(pluginDir, 'no skills/ folder')
  const skillDirs = readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => join(skillsDir, d.name))
  for (const dir of skillDirs) checkSkill(dir, seenNames)

  for (const [file, text] of [[manifestFile, manifest.description], [join(ROOT, '.claude-plugin', 'marketplace.json'), entry.description]]) {
    const claimed = text?.match(/(\d+) skills/)
    if (claimed && Number(claimed[1]) !== skillDirs.length)
      warn(file, `description says ${claimed[1]} skills; the plugin has ${skillDirs.length}`)
  }
  return skillDirs.length
}

const marketplaceFile = join(ROOT, '.claude-plugin', 'marketplace.json')
const marketplace = existsSync(marketplaceFile) ? readJson(marketplaceFile) : (error(marketplaceFile, 'missing'), null)
const seenNames = new Map()
let skillCount = 0
for (const entry of marketplace?.plugins ?? []) {
  if (typeof entry.source !== 'string') continue // a remote source is not in this repository
  const pluginDir = resolve(ROOT, marketplace.metadata?.pluginRoot ?? '.', entry.source)
  if (!existsSync(pluginDir)) error(marketplaceFile, `plugin "${entry.name}" points at ${entry.source}, which does not exist`)
  else skillCount += checkPlugin(pluginDir, entry, seenNames) ?? 0
}

// Every skill must have trigger cases, or a routing regression in it goes unseen.
const triggersFile = join(ROOT, 'evals', 'triggers.json')
if (existsSync(triggersFile)) {
  const cases = readJson(triggersFile)?.cases ?? []
  const ids = new Set()
  for (const c of cases) {
    if (!c.id || ids.has(c.id)) error(triggersFile, `case id "${c.id}" is missing or repeated`)
    ids.add(c.id)
    if (!c.prompt) error(triggersFile, `case "${c.id}" has no prompt`)
    for (const s of [...(c.expect ?? []), ...(c.reject ?? [])])
      if (!seenNames.has(s)) error(triggersFile, `case "${c.id}" names "${s}", which is not a skill here`)
  }
  for (const name of seenNames.keys()) {
    if (!cases.some((c) => c.expect?.includes(name))) warn(triggersFile, `no case expects "${name}" to load`)
    if (!cases.some((c) => c.reject?.includes(name))) warn(triggersFile, `no case checks that "${name}" stays out of a request that is not its own`)
  }
}

const errors = problems.filter((p) => p.level === 'error')
const warnings = problems.filter((p) => p.level === 'warn')
for (const p of [...errors, ...warnings]) console.log(`${p.level === 'error' ? 'ERROR' : 'warn '}  ${p.file}: ${p.message}`)
console.log(`\n${skillCount} skills checked: ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length || (STRICT && warnings.length) ? 1 : 0)
