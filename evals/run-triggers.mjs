#!/usr/bin/env node
// Trigger eval: does each agent load the right skill for a request, and stay out of the others?
//
//   node evals/run-triggers.mjs --agent claude
//   node evals/run-triggers.mjs --agent opencode --model anthropic/claude-sonnet-5
//   node evals/run-triggers.mjs --agent codex --case 'devops-*' --runs 3
//
// Every case is a real model call on your own account. A run is stopped as soon as the agent
// has chosen (a skill loaded, or work started without one), so a case costs about one turn.
//
// Options
//   --agent <claude|opencode|codex>   required
//   --model <id>          passed to the agent as is; default is the agent's own default
//   --case <glob>         only cases whose id matches, e.g. 'tester-*'
//   --runs <n>            runs per case (default 1); a case passes when most runs pass
//   --concurrency <n>     runs at once (default 2)
//   --max-tools <n>       tool calls without a skill before the run counts as "none" (default 3)
//   --timeout <seconds>   per run (default 120)
//   --min-pass <0..1>     exit 1 below this pass rate (default 0.8)
//   --dry-run             print what would run, call nothing

import { spawn, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PLUGIN = join(ROOT, 'plugins', 'software-delivery')
const SKILLS = readdirSync(join(PLUGIN, 'skills'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i === -1 ? fallback : args[i + 1]
}
const opt = {
  agent: flag('agent'),
  model: flag('model'),
  filter: flag('case'),
  runs: Number(flag('runs', 1)),
  concurrency: Number(flag('concurrency', 2)),
  maxTools: Number(flag('max-tools', 3)),
  timeout: Number(flag('timeout', 120)),
  minPass: Number(flag('min-pass', 0.8)),
  dryRun: args.includes('--dry-run'),
}

const copySkills = (ws, dir) => cpSync(join(PLUGIN, 'skills'), join(ws, dir), { recursive: true })
const ours = (name) => (SKILLS.includes(name) ? name : null)

// Every string anywhere inside an event, for agents whose event shape we only match loosely.
function strings(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (value && typeof value === 'object') for (const v of Object.values(value)) strings(v, out)
  return out
}
// Find a "skill" tool call anywhere inside an event and return the skill it names.
function findSkillCall(value) {
  if (!value || typeof value !== 'object') return null
  if (typeof value.tool === 'string' && value.tool.toLowerCase() === 'skill') {
    const input = value.state?.input ?? value.input ?? {}
    return input.name ?? input.skill ?? input.id ?? null
  }
  for (const v of Object.values(value)) {
    const hit = findSkillCall(v)
    if (hit) return hit
  }
  return null
}

// An adapter says how to give the agent the skills, how to ask it one question, and how to read
// one line of its event stream: { skill } it loaded one, { tool } it used another tool,
// { done } it finished, { error } it failed.
const ADAPTERS = {
  // Verified against Claude Code 2.1.
  claude: {
    bin: 'claude',
    setup() {}, // the plugin is loaded from the checkout with --plugin-dir
    command: (prompt) => [
      '-p', prompt,
      '--plugin-dir', PLUGIN,
      '--setting-sources', 'project', // keeps the user's own plugins and skills out of the run
      '--strict-mcp-config',
      '--output-format', 'stream-json', '--verbose',
      ...(opt.model ? ['--model', opt.model] : []),
    ],
    read(event) {
      const out = []
      if (event.type === 'system' && event.subtype === 'init') {
        const listed = (event.skills ?? []).map((s) => s.split(':').pop())
        const missing = SKILLS.filter((s) => !listed.includes(s))
        if (missing.length) out.push({ error: `not listed to the model: ${missing.join(', ')}` })
      }
      if (event.type === 'assistant')
        for (const block of event.message?.content ?? []) {
          if (block.type !== 'tool_use') continue
          if (block.name === 'Skill') out.push({ skill: String(block.input?.skill ?? '').split(':').pop() })
          else out.push({ tool: block.name })
        }
      if (event.type === 'result') out.push({ done: true, cost: event.total_cost_usd })
      return out
    },
  },

  // Skill discovery verified against opencode 1.19 (`opencode debug skill`). The event matching
  // is written from the documented `--format json` stream and has not been run end to end.
  opencode: {
    bin: 'opencode',
    setup: (ws) => copySkills(ws, '.opencode/skills'),
    // Without this, skills under ~/.claude/skills (its .trash folder included) shadow the
    // project copies that have the same name.
    env: { OPENCODE_DISABLE_CLAUDE_CODE_SKILLS: '1' },
    command: (prompt) => ['run', '--format', 'json', ...(opt.model ? ['-m', opt.model] : []), prompt],
    read(event) {
      if (event.type === 'error') return [{ error: event.error?.data?.message ?? event.error?.name ?? 'error' }]
      const skill = findSkillCall(event)
      if (skill) return [{ skill }]
      const tool = event.part?.tool
      if (event.type === 'tool_use' && tool) return [{ tool }]
      return []
    },
  },

  // Not run end to end: Codex has no skill tool, it reads the file. A run counts as loading a
  // skill when its event stream shows it opening <skill>/SKILL.md.
  codex: {
    bin: 'codex',
    setup: (ws) => copySkills(ws, '.agents/skills'),
    command: (prompt) => [
      'exec', '--json', '--skip-git-repo-check', '--sandbox', 'read-only',
      ...(opt.model ? ['-m', opt.model] : []),
      prompt,
    ],
    read(event) {
      if (event.type === 'error' || event.type === 'turn.failed')
        return [{ error: event.message ?? event.error?.message ?? 'error' }]
      const out = []
      const text = strings(event.item ?? {}).join('\n')
      const opened = text.match(/([a-z0-9-]+)\/SKILL\.md/)
      if (opened && ours(opened[1])) out.push({ skill: opened[1] })
      else if (event.type === 'item.completed' && event.item?.type !== 'agent_message' && event.item?.type !== 'reasoning')
        out.push({ tool: event.item?.type })
      if (event.type === 'turn.completed') out.push({ done: true })
      return out
    },
  },
}

function runOnce(adapter, prompt) {
  const ws = mkdtempSync(join(tmpdir(), 'skill-eval-'))
  adapter.setup(ws)
  return new Promise((done) => {
    const child = spawn(adapter.bin, adapter.command(prompt), {
      cwd: ws,
      env: { ...process.env, ...adapter.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const result = { loaded: null, tools: [], error: null, cost: null }
    let buffer = ''
    let stderr = ''
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      child.kill('SIGTERM')
      rmSync(ws, { recursive: true, force: true })
      done(result)
    }
    const timer = setTimeout(() => {
      result.error ??= `no decision in ${opt.timeout}s`
      finish()
    }, opt.timeout * 1000)

    child.stdout.on('data', (chunk) => {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        let event
        try {
          event = JSON.parse(line)
        } catch {
          continue
        }
        for (const signal of adapter.read(event)) {
          if (signal.cost != null) result.cost = signal.cost
          if (signal.error) result.error = signal.error
          if (signal.tool) result.tools.push(signal.tool)
          if (signal.skill) result.loaded = ours(signal.skill) ?? `other:${signal.skill}`
          // A skill from outside this repository does not end the run: ours may still follow.
          if (signal.error || signal.done || ours(signal.skill) || result.tools.length >= opt.maxTools) return finish()
        }
      }
    })
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', (e) => {
      result.error = e.message
      finish()
    })
    child.on('close', (code) => {
      if (code && !settled) result.error ??= `exit ${code}: ${stderr.trim().split('\n').pop()?.slice(0, 200)}`
      finish()
    })
  })
}

async function pool(items, size, work) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await work(items[i], i)
      }
    }),
  )
  return results
}

const adapter = ADAPTERS[opt.agent]
if (!adapter) {
  console.error(`--agent must be one of: ${Object.keys(ADAPTERS).join(', ')}`)
  process.exit(2)
}

const glob = opt.filter && new RegExp(`^${opt.filter.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`)
const cases = JSON.parse(readFileSync(join(ROOT, 'evals', 'triggers.json'), 'utf8')).cases.filter((c) => !glob || glob.test(c.id))
if (!cases.length) {
  console.error('no case matches')
  process.exit(2)
}

if (opt.dryRun) {
  for (const c of cases) console.log(`${c.id}: ${adapter.bin} ${adapter.command(c.prompt).map((a) => JSON.stringify(a)).join(' ')}`)
  console.log(`\n${cases.length} cases x ${opt.runs} runs = ${cases.length * opt.runs} model calls`)
  process.exit(0)
}

if (spawnSync(adapter.bin, ['--version'], { stdio: 'ignore' }).error) {
  console.error(`${adapter.bin} is not installed or not on PATH`)
  process.exit(2)
}

const wanted = (c) => (c.expect.length ? c.expect.join(' | ') : 'none')
const jobs = cases.flatMap((c) => Array.from({ length: opt.runs }, () => c))
const runs = await pool(jobs, opt.concurrency, async (c) => {
  const r = await runOnce(adapter, c.prompt)
  r.pass = !r.error && (c.expect.length ? c.expect.includes(r.loaded) : !ours(r.loaded))
  process.stdout.write(r.error ? 'E' : r.pass ? '.' : 'F')
  return { id: c.id, ...r }
})
console.log('\n')

const report = cases.map((c) => {
  const mine = runs.filter((r) => r.id === c.id)
  const passed = mine.filter((r) => r.pass).length
  return { ...c, runs: mine, passed, pass: passed * 2 > mine.length }
})
for (const c of report) {
  const got = [...new Set(c.runs.map((r) => (r.error ? `error: ${r.error}` : (r.loaded ?? 'none'))))].join(', ')
  console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.id.padEnd(34)} ${c.passed}/${c.runs.length}  want ${wanted(c)}${c.pass ? '' : `  got ${got}`}`)
}

console.log('\nPer skill (loaded when it should / cases that expect it; times it loaded where it should not):')
for (const skill of SKILLS) {
  const expecting = report.filter((c) => c.expect.includes(skill))
  if (!expecting.length && !runs.some((r) => r.loaded === skill)) continue
  const hit = expecting.filter((c) => c.pass).length
  const wrong = runs.filter((r) => r.loaded === skill && !report.find((c) => c.id === r.id).expect.includes(skill)).length
  console.log(`  ${skill.padEnd(30)} ${hit}/${expecting.length}   wrong: ${wrong}`)
}

const errors = runs.filter((r) => r.error).length
const passRate = report.filter((c) => c.pass).length / report.length
const cost = runs.reduce((sum, r) => sum + (r.cost ?? 0), 0)
console.log(`\n${opt.agent}${opt.model ? ` (${opt.model})` : ''}: ${(passRate * 100).toFixed(0)}% of ${report.length} cases passed, ${errors} runs errored${cost ? `, about $${cost.toFixed(2)} reported` : ''}`)

const outDir = join(ROOT, 'evals', 'results')
mkdirSync(outDir, { recursive: true })
const outFile = join(outDir, `${opt.agent}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
writeFileSync(outFile, JSON.stringify({ agent: opt.agent, model: opt.model ?? null, passRate, errors, cases: report }, null, 2))
console.log(`results: ${outFile}`)
process.exit(errors === runs.length ? 2 : passRate < opt.minPass ? 1 : 0)
