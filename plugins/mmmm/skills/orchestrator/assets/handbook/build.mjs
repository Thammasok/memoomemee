// Builds the handbook: node docs/handbook/build.mjs
// Written content lives in content/*.mjs. Everything else is read from the project when the
// handbook is built (lib/repo.mjs): the plans in docs/features/, docs/todo.md, the ADR tables of
// each design.md, docs/overview/tech-stack.md, the git tags and the npm dependencies.
// Every page is written once per language as <page>.<lang>.html. No dependencies.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { er, sequence, graph, archDelta, textWidth } from './lib/diagrams.mjs'
import { HANDBOOK, ROOT, TAGS, ADR_STATUSES, byVersion, remote, plans, todo, adrs, techStack, npmDeps } from './lib/repo.mjs'

const SECTIONS = ['overview', 'rules', 'data', 'api', 'screens', 'decisions', 'limits', 'tests']
const KINDS = ['added', 'changed', 'removed', 'same']
// Pinned libraries, loaded in the browser only when a development document is previewed.
const CDN = {
  marked: 'https://cdn.jsdelivr.net/npm/marked@18.4.2/lib/marked.esm.js',
  purify: 'https://cdn.jsdelivr.net/npm/dompurify@3.5.2/dist/purify.es.mjs',
  mermaid: 'https://cdn.jsdelivr.net/npm/mermaid@13.0.0/dist/mermaid.esm.min.mjs',
}

// UI text. A language without an entry here uses English; content/site.mjs `ui` overrides any of it.
const UI = {
  en: {
    home: 'Home', product: 'Product', architecture: 'Architecture', features: 'Features', stack: 'Tech stack', adr: 'ADRs', development: 'Development',
    intro: 'What each finished version of the system and of each feature is, and what changed from the version before. The development documents in docs/features/ record how each version was planned and built.',
    finished: 'Finished feature versions', notReleased: 'not released', releases: 'Release history', tag: 'Tag', date: 'Date', what: 'What shipped', plan: 'Plan', page: 'Handbook page', archCol: 'Architecture', pending: 'not written yet', none: 'Nothing here yet.',
    changed: 'What changed in this version', kind: 'Kind', item: 'What', why: 'Why', details: 'Details', diagrams: 'Diagrams', history: 'Fixes after the plan', docs: 'Development documents', noChange: 'No change.',
    kinds: { added: 'Added', changed: 'Changed', removed: 'Removed', same: 'Same' },
    sections: { overview: 'Overview', rules: 'Business rules', data: 'Data', api: 'API', screens: 'Screens', decisions: 'Decisions', limits: 'Limits and findings', tests: 'Tests' },
    archIntro: 'The whole system, one section per architecture version. A new version starts with the plan that changed a whole component, an outside system, a background job or the hosting.',
    archLegend: 'What changed from the version before is marked; grey dashed is what was removed.', archReleases: 'Plans and releases in this version', planOrTag: 'Plan or tag', since: 'Since',
    problem: 'The problem', who: 'Who it is for', not: 'What it is not', surfaces: 'Where the user works', surface: 'Page or entry point', does: 'What you do there', concepts: 'Key concepts', concept: 'Concept', meaning: 'Meaning',
    goals: 'Goals against what shipped', goal: 'Goal', status: 'Status', note: 'Note', goalStatus: { done: 'Done', partial: 'Partly', open: 'Not yet' },
    promises: 'What the product promises', outOfScope: 'Out of scope', questions: 'Open questions', question: 'Question', answer: 'Answer', stillOpen: "Still open: the owner's to decide", sources: 'Sources',
    stackIntro: 'The technology the project is built with, read from the tech stack document when the handbook is built.', stackSource: 'Source', stackMissing: 'The project has no tech stack document yet.',
    stackWhy: 'Why each piece is there', technology: 'Technology', stackHistory: 'Dependency changes by release', stackHistoryIntro: "Each tag's package.json files against the tag before: packages added, removed and moved to a new major version.",
    added: 'Added', removed: 'Removed', major: 'New major', first: 'first set', allDeps: 'Every dependency at HEAD', pkg: 'Package', version: 'Version', where: 'Where', dev: 'dev',
    adrIntro: 'Every ADR from the decision tables of each design.md, as written. ADR numbers restart in each plan. The status says whether it still holds.',
    adrOfPlan: 'ADRs of this plan', decision: 'Decision', options: 'Options considered', chosen: 'Chosen', rationale: 'Rationale', by: 'by',
    adrStatus: { active: 'Active', amended: 'Amended', superseded: 'Superseded', retired: 'Retired' }, search: 'Search', all: 'All', shown: 'Shown',
    devIntro: 'Every plan in docs/features/ with its status, its gate and its documents. Click a document to preview it here.', plans: 'Every plan', feature: 'Feature', gate: 'Gate reached', updated: 'Updated', release: 'Release', carried: 'Carried work',
    open: 'Open on the git host', close: 'Close', loading: 'Loading…', failed: 'Could not load the document. Serve the handbook (node docs/handbook/serve.mjs) or open the file itself:', built: 'Built',
  },
  th: {
    home: 'หน้าแรก', product: 'ผลิตภัณฑ์', architecture: 'สถาปัตยกรรม', features: 'ฟีเจอร์', stack: 'Tech stack', adr: 'ADR', development: 'การพัฒนา',
    intro: 'สภาพของระบบและของแต่ละฟีเจอร์ในแต่ละเวอร์ชันที่ทำเสร็จแล้ว และสิ่งที่เปลี่ยนจากเวอร์ชันก่อน ส่วนเอกสารพัฒนาใน docs/features/ บันทึกว่าแต่ละเวอร์ชันวางแผนและสร้างอย่างไร',
    finished: 'เวอร์ชันของฟีเจอร์ที่ทำเสร็จแล้ว', notReleased: 'ยังไม่ release', releases: 'ประวัติ release', tag: 'Tag', date: 'วันที่', what: 'สิ่งที่ส่งมอบ', plan: 'แผน', page: 'หน้าในคู่มือ', archCol: 'สถาปัตยกรรม', pending: 'ยังไม่ได้เขียน', none: 'ยังไม่มีข้อมูล',
    changed: 'สิ่งที่เปลี่ยนในเวอร์ชันนี้', kind: 'ประเภท', item: 'อะไร', why: 'เหตุผล', details: 'รายละเอียด', diagrams: 'แผนภาพ', history: 'การแก้ไขหลังแผน', docs: 'เอกสารพัฒนา', noChange: 'ไม่เปลี่ยน',
    kinds: { added: 'เพิ่ม', changed: 'เปลี่ยน', removed: 'ลบ', same: 'เหมือนเดิม' },
    sections: { overview: 'ภาพรวม', rules: 'กฎทางธุรกิจ', data: 'ข้อมูล', api: 'API', screens: 'หน้าจอ', decisions: 'การตัดสินใจ', limits: 'ข้อจำกัดและ finding', tests: 'การทดสอบ' },
    archIntro: 'ทั้งระบบ หนึ่งหัวข้อต่อหนึ่งเวอร์ชันของสถาปัตยกรรม เวอร์ชันใหม่เริ่มที่แผนที่เปลี่ยน component ทั้งตัว ระบบภายนอก งานเบื้องหลัง หรือ hosting',
    archLegend: 'สิ่งที่เปลี่ยนจากเวอร์ชันก่อนมีเครื่องหมายกำกับ เส้นประสีเทาคือสิ่งที่ถูกลบ', archReleases: 'แผนและ release ในเวอร์ชันนี้', planOrTag: 'แผนหรือ tag', since: 'ตั้งแต่',
    problem: 'ปัญหาที่แก้', who: 'สำหรับใคร', not: 'สิ่งที่ไม่ใช่', surfaces: 'จุดที่ผู้ใช้ทำงาน', surface: 'หน้าหรือจุดเข้าใช้', does: 'ทำอะไรได้', concepts: 'แนวคิดหลัก', concept: 'แนวคิด', meaning: 'ความหมาย',
    goals: 'เป้าหมายเทียบกับที่ทำแล้ว', goal: 'เป้าหมาย', status: 'สถานะ', note: 'หมายเหตุ', goalStatus: { done: 'ทำแล้ว', partial: 'ทำบางส่วน', open: 'ยังไม่ทำ' },
    promises: 'สิ่งที่ผลิตภัณฑ์รับประกัน', outOfScope: 'นอกขอบเขต', questions: 'คำถามที่ยังเปิดอยู่', question: 'คำถาม', answer: 'คำตอบ', stillOpen: 'ยังเปิดอยู่: รอ owner ตัดสิน', sources: 'ที่มา',
    stackIntro: 'เทคโนโลยีที่ project ใช้ อ่านจากเอกสาร tech stack ตอน build คู่มือ', stackSource: 'ที่มา', stackMissing: 'project นี้ยังไม่มีเอกสาร tech stack',
    stackWhy: 'แต่ละส่วนมีไว้ทำอะไร', technology: 'เทคโนโลยี', stackHistory: 'การเปลี่ยนแปลงของ dependency ในแต่ละ release', stackHistoryIntro: 'เทียบ package.json ของแต่ละ tag กับ tag ก่อนหน้า: แพ็กเกจที่เพิ่ม ที่เอาออก และที่ขึ้น major version',
    added: 'เพิ่ม', removed: 'เอาออก', major: 'ขึ้น major', first: 'ชุดแรก', allDeps: 'dependency ทั้งหมดที่ HEAD', pkg: 'แพ็กเกจ', version: 'เวอร์ชัน', where: 'ที่', dev: 'dev',
    adrIntro: 'ADR ทุกข้อจากตารางการตัดสินใจในแต่ละ design.md ตามต้นฉบับ เลข ADR นับใหม่ในแต่ละแผน สถานะบอกว่ายังใช้อยู่หรือไม่',
    adrOfPlan: 'ADR ของแผนนี้', decision: 'เรื่อง', options: 'ทางเลือก', chosen: 'ที่เลือก', rationale: 'เหตุผล', by: 'โดย',
    adrStatus: { active: 'ใช้อยู่', amended: 'แก้บางส่วน', superseded: 'ถูกแทนแล้ว', retired: 'เลิกใช้' }, search: 'ค้นหา', all: 'ทั้งหมด', shown: 'แสดง',
    devIntro: 'ทุกแผนใน docs/features/ พร้อมสถานะ gate และเอกสาร กดชื่อเอกสารเพื่อเปิด preview ในหน้านี้', plans: 'แผนทั้งหมด', feature: 'ฟีเจอร์', gate: 'Gate', updated: 'อัปเดต', release: 'Release', carried: 'งานค้าง',
    open: 'เปิดบน git host', close: 'ปิด', loading: 'กำลังโหลด…', failed: 'โหลดเอกสารไม่ได้ ให้เปิดคู่มือผ่าน server (node docs/handbook/serve.mjs) หรือเปิดไฟล์โดยตรง:', built: 'Build เมื่อ',
  },
}

const CSS = `
*,*::before,*::after{box-sizing:border-box}
:root{color-scheme:light dark;--bg:#fafafa;--panel:#fff;--soft:#f1f3f4;--ink:#111418;--muted:#5b6670;--rule:#d9dee3;--accent:#0b6e4f;--link:#0b57d0}
@media (prefers-color-scheme:dark){:root{--bg:#111418;--panel:#181c21;--soft:#1f242a;--ink:#e8ebee;--muted:#9aa5b1;--rule:#2f363e;--accent:#4cc38a;--link:#8ab4f8}}
body{margin:0;font:15px/1.6 system-ui,-apple-system,'Segoe UI','Noto Sans Thai',sans-serif;background:var(--bg);color:var(--ink)}
a{color:var(--link)}code,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.86em}
code{background:var(--soft);padding:0 .25rem;border-radius:3px}
.wrap{max-width:1180px;margin:0 auto;padding:0 1.5rem}
.top{border-bottom:1px solid var(--rule);background:var(--panel)}
.top .wrap{display:flex;gap:1.25rem;align-items:center;min-height:54px;flex-wrap:wrap}
.brand{font-weight:600;color:var(--ink);text-decoration:none}
.top nav{display:flex;gap:1rem;flex:1;flex-wrap:wrap}.top nav a{color:var(--muted);text-decoration:none;font-size:.9rem}
.top nav a[aria-current]{color:var(--ink);font-weight:600}
.lang a{font-size:.8rem;border:1px solid var(--rule);border-radius:6px;padding:.15rem .55rem;text-decoration:none;color:var(--ink);margin-left:.3rem}
main.wrap{padding-top:2rem;padding-bottom:4rem}
h1{font-size:2rem;line-height:1.2;margin:0 0 .5rem}h2{font-size:1.35rem;margin:2.2rem 0 .7rem}h3{font-size:1rem;margin:0 0 .4rem}
.lead{color:var(--muted);max-width:76ch;margin:0 0 1.2rem}.muted{color:var(--muted)}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:.9rem;background:var(--panel);border:1px solid var(--rule)}
th,td{text-align:left;padding:.5rem .75rem;border-bottom:1px solid var(--rule);vertical-align:top}
th{font-size:.75rem;color:var(--muted);font-weight:600;background:var(--soft);white-space:nowrap}
.chip{display:inline-block;font-size:.72rem;padding:.05rem .45rem;border-radius:4px;border:1px solid var(--rule);white-space:nowrap}
.chip.added,.chip.done,.chip.active{color:var(--accent);border-color:var(--accent)}
.chip.changed,.chip.amended,.chip.doing,.chip.review,.chip.partial{border-color:var(--ink)}
.chip.removed,.chip.superseded,.chip.retired{color:var(--muted);border-style:dashed}
.chip.blocked{color:#c0392b;border-color:#c0392b}.chip.same,.chip.open,.chip.todo{color:var(--muted)}
.tabs{display:flex;gap:.25rem;flex-wrap:wrap;border-bottom:1px solid var(--rule);margin-top:1.2rem}
.tabs a{font-size:.85rem;padding:.45rem .85rem;border:1px solid transparent;border-bottom:none;border-radius:6px 6px 0 0;text-decoration:none;color:var(--muted)}
.tabs a[aria-selected=true]{border-color:var(--rule);background:var(--panel);color:var(--ink);font-weight:600;margin-bottom:-1px}
.panel{padding-top:1.4rem}.js .panel{display:none}.js .panel.on{display:block}
.meta{display:flex;gap:.5rem;flex-wrap:wrap;font-size:.8rem;color:var(--muted);margin-bottom:.8rem}
.meta span{border:1px solid var(--rule);border-radius:4px;padding:.05rem .5rem;background:var(--panel)}
.summary{font-size:1.08rem;max-width:76ch}
.note{border-left:3px solid var(--muted);background:var(--soft);padding:.55rem .9rem;margin:1rem 0;font-size:.9rem}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:1rem}
.card{background:var(--panel);border:1px solid var(--rule);border-radius:8px;padding:.9rem 1.05rem}
.card header{display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin-bottom:.3rem}
.card ul,main ul{padding-left:1.15rem}.card ul{margin:.2rem 0;font-size:.9rem}.card li{margin:.25rem 0}.card.same{background:var(--soft)}
a.card{text-decoration:none;color:var(--ink);display:block}a.card:hover{border-color:var(--ink)}
figure{margin:1rem 0 1.8rem;background:var(--panel);border:1px solid var(--rule);border-radius:8px;padding:1rem}
figcaption{font-size:.85rem;color:var(--muted);margin-top:.6rem}figcaption b{color:var(--ink)}
figure:has(svg){background:#f9fbfb}figure svg{display:block;width:100%;height:auto}figure:has(svg) figcaption{color:#56676a}figure:has(svg) figcaption b{color:#090b0c}
pre.mermaid{margin:0;overflow-x:auto;font-size:.8rem}pre.mermaid[data-processed]{text-align:center}
.docs{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;font-size:.85rem;margin:.2rem 0 1rem}td .docs{margin:0}
.doc{display:inline-flex;border:1px solid var(--rule);border-radius:4px;background:var(--panel);overflow:hidden}
.doc a{padding:.05rem .5rem;text-decoration:none;color:var(--ink)}.doc a.ext{border-left:1px solid var(--rule);color:var(--muted)}
.filters{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin:1rem 0;font-size:.9rem}
.filters input,.filters select{font:inherit;border:1px solid var(--rule);border-radius:6px;padding:.3rem .6rem;background:var(--panel);color:var(--ink)}
.filters input{min-width:16rem}
tr.superseded td,tr.retired td{color:var(--muted)}.adr-note{display:block;font-size:.8rem;color:var(--muted);margin-top:.25rem}
dialog.preview{width:min(1000px,94vw);height:88vh;border:1px solid var(--rule);border-radius:8px;padding:0;background:var(--bg);color:var(--ink)}
dialog.preview::backdrop{background:rgba(0,0,0,.45)}
dialog.preview>header{position:sticky;top:0;display:flex;gap:1rem;align-items:center;padding:.6rem 1.1rem;border-bottom:1px solid var(--rule);background:var(--panel)}
dialog.preview .path{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.8rem}
dialog.preview button{font:inherit;font-size:.85rem;border:1px solid var(--rule);border-radius:6px;background:var(--panel);color:var(--ink);padding:.15rem .7rem;cursor:pointer}
.md{padding:1rem 1.5rem 3rem;font-size:.92rem}.md pre{background:var(--panel);border:1px solid var(--rule);border-radius:6px;padding:.8rem;overflow-x:auto}
.md pre code{background:none;padding:0}.md table{display:block;overflow-x:auto}.md pre.fm{color:var(--muted);background:var(--soft)}
footer{color:var(--muted);font-size:.8rem;margin-top:3rem}
@media print{.tabs,.top nav,.lang,.filters{display:none}.js .panel{display:block}}
`

// ---------------------------------------------------------------- text
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Inline Markdown in content and in table cells: `code`, **bold**, [text](http link).
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')

export async function build({ only } = {}) {
  const problems = []
  const problem = (m) => { if (!problems.includes(m)) problems.push(m) }
  const load = async (rel) => (existsSync(join(HANDBOOK, rel)) ? await import(pathToFileURL(join(HANDBOOK, rel)).href) : {})

  const site = { name: 'Handbook', languages: ['en'], ...(await load('content/site.mjs')).default }
  const LANGS = site.languages
  const releases = (await load('content/releases.mjs')).default ?? []
  const archMod = await load('content/architecture.mjs')
  const architecture = archMod.default ?? []
  const SYSTEM = { components: archMod.components ?? [], connections: archMod.connections ?? [], boundaries: archMod.boundaries ?? [] }
  const product = await load('content/product.mjs')
  const stack = await load('content/stack.mjs')
  const adrStatus = (await load('content/adr-status.mjs')).default ?? {}
  const featureDir = join(HANDBOOK, 'content/features')
  const features = []
  for (const f of existsSync(featureDir) ? readdirSync(featureDir).filter((f) => f.endsWith('.mjs')).sort() : []) {
    const feature = (await import(pathToFileURL(join(featureDir, f)).href)).default
    if (feature?.slug) features.push(feature)
  }
  features.sort((a, b) => String(a.versions?.[0]?.date ?? '9').localeCompare(String(b.versions?.[0]?.date ?? '9')) || a.slug.localeCompare(b.slug))

  const PLANS = plans()
  const TODO = todo()
  const ADRS = adrs(PLANS, adrStatus)
  const HOST = remote(site.source)
  const stackPath = site.techStack ?? 'docs/overview/tech-stack.md'
  const STACK = techStack(stackPath)
  const DEPS = npmDeps()

  // -------------------------------------------------------------- checks on the written content
  const tagOf = new Map(releases.map((r) => [r.tag, r]))
  const slugs = new Set(features.map((f) => f.slug))
  const planKeys = new Set(PLANS.map((p) => p.key))
  const adrKeys = new Set(ADRS.map((a) => a.key))
  for (const r of releases) {
    if (TAGS.length && !TAGS.includes(r.tag)) problem(`content/releases.mjs: ${r.tag} is not a git tag`)
    if (r.plan && !planKeys.has(r.plan)) problem(`content/releases.mjs: ${r.tag} names the plan ${r.plan}, which is not a folder in docs/features/`)
  }
  for (const t of TAGS) if (releases.length && !tagOf.has(t)) problem(`content/releases.mjs: the git tag ${t} has no row`)
  for (const f of features) {
    const where = `content/features/${f.slug}.mjs`
    for (const v of f.versions ?? []) {
      if (v.tag && v.tag !== '—' && !tagOf.has(v.tag)) problem(`${where}: ${v.v} names ${v.tag}, which is not in content/releases.mjs`)
      if (!planKeys.has(`${f.slug}/${v.v}`)) problem(`${where}: ${v.v} has no folder docs/features/${f.slug}/${v.v}/`)
      for (const s of SECTIONS) {
        const sec = v.sections?.[s]
        if (!sec) problem(`${where}: ${v.v} has no "${s}" section (write ['same', []] when nothing changed)`)
        else if (!KINDS.includes(sec[0])) problem(`${where}: ${v.v} section "${s}" has kind ${sec[0]}`)
      }
      for (const [kind] of v.ledger ?? []) if (!KINDS.includes(kind)) problem(`${where}: ${v.v} ledger has kind ${kind}`)
    }
    for (const h of f.history ?? []) if (h.tag && !tagOf.has(h.tag)) problem(`${where}: history names ${h.tag}, which is not in content/releases.mjs`)
  }
  const warnings = []
  const archIds = architecture.map((a) => a.id)
  for (const kind of ['components', 'connections', 'boundaries']) for (const x of SYSTEM[kind]) {
    if (!archIds.includes(x.in)) problem(`content/architecture.mjs: ${kind} "${x.id}" starts in ${x.in}, which is not an architecture version`)
    if (x.out && !archIds.includes(x.out)) problem(`content/architecture.mjs: ${kind} "${x.id}" ends in ${x.out}, which is not an architecture version`)
  }
  const compIds = new Set(SYSTEM.components.map((c) => c.id))
  for (const c of SYSTEM.connections) for (const end of [c.from, c.to]) if (!compIds.has(end)) problem(`content/architecture.mjs: connection "${c.id}" names "${end}", which is not a component`)
  const diagramIds = new Set()
  for (const f of features) for (const v of f.versions ?? []) for (const d of v.diagrams ?? []) {
    const where = `content/features/${f.slug}.mjs: diagram ${d.id ?? '(no id)'}`
    if (!d.id || diagramIds.has(d.id)) problem(`${where} needs an id that no other diagram has`)
    diagramIds.add(d.id)
    if (!['er', 'sequence', 'graph'].includes(d.kind)) problem(`${where} has kind ${d.kind}; use er, sequence or graph`)
    if (typeof d.spec !== 'function' && typeof d.spec !== 'object') problem(`${where} has no spec`)
  }
  for (const a of architecture) if (a.tag && !tagOf.has(a.tag)) problem(`content/architecture.mjs: ${a.id} names ${a.tag}, which is not in content/releases.mjs`)
  for (const [key, s] of Object.entries(adrStatus)) {
    if (!adrKeys.has(key)) problem(`content/adr-status.mjs: ${key} is not an ADR in any design.md`)
    if (!ADR_STATUSES.includes(s.status)) problem(`content/adr-status.mjs: ${key} has status ${s.status}`)
    if (!s.note) problem(`content/adr-status.mjs: ${key} needs a note saying what changed`)
  }
  const refs = (list, file) => { for (const s of list ?? []) if (!slugs.has(s)) problem(`${file}: "${s}" is not a feature page`) }
  for (const s of product.surfaces ?? []) refs(s.features, 'content/product.mjs')
  for (const g of product.goals ?? []) refs(g.features, 'content/product.mjs')

  // -------------------------------------------------------------- helpers bound to one language
  const pages = []
  function render(lang) {
    const ui = { ...UI.en, ...UI[lang], ...site.ui?.[lang] }
    const t = (x) => {
      if (x == null) return ''
      if (typeof x !== 'object') return String(x)
      if (x[lang] == null) problem(`a text has no "${lang}" translation: ${JSON.stringify(Object.values(x)[0]).slice(0, 70)}`)
      return x[lang] ?? Object.values(x)[0] ?? ''
    }
    const T = (x) => md(t(x))
    const chip = (kind, label) => `<span class="chip ${esc(kind)}">${esc(label ?? kind)}</span>`
    const file = (name) => `${name}.${lang}.html`
    const table = (head, rows, cls = '') => rows.length
      ? `<div class="scroll"><table class="${cls}"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
      : `<p class="muted">${esc(ui.none)}</p>`
    const list = (items) => (items?.length ? `<ul>${items.map((i) => `<li>${T(i)}</li>`).join('')}</ul>` : '')
    // A text inside a diagram spec may also be { <lang>: '...' }: pick this page's language.
    const localize = (x) => Array.isArray(x) ? x.map(localize)
      : x && typeof x === 'object' ? (Object.keys(x).length && Object.keys(x).every((k) => LANGS.includes(k)) && Object.values(x).every((v) => typeof v === 'string') ? t(x) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, localize(v)])))
      : x
    const figure = (id, svg, caption) => `<figure id="${esc(id)}"><div class="scroll">${svg}</div>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`
    function diagram(d, where) {
      let svg
      try {
        const spec = { ...localize(typeof d.spec === 'function' ? d.spec(lang) : d.spec), id: `${d.id}-${lang}`, title: t(d.title), desc: t(d.caption) }
        if (d.kind === 'graph' || d.kind === 'er') {
          const boxes = d.kind === 'graph' ? spec.nodes.filter((n) => n.w) : spec.entities
          if (boxes.length > 12) warnings.push(`${where}: diagram ${d.id} has ${boxes.length} boxes; split it`)
          for (const n of boxes) {
            const label = n.label ?? n.name
            if (label && n.kind !== 'decision' && textWidth(label, d.kind === 'er' ? 14 : 12) * 0.9 > n.w) warnings.push(`${where}: diagram ${d.id} (${lang}): "${label}" is wider than its box`)
            if ([n.x, n.y, n.w].some((v) => v % 4)) warnings.push(`${where}: diagram ${d.id}: box "${n.id}" is off the 4px grid`)
          }
        }
        svg = d.kind === 'er' ? er(spec) : d.kind === 'sequence' ? sequence(spec) : graph(spec)
      } catch (e) {
        problem(`${where}: diagram ${d.id} cannot be drawn: ${e.message}`)
        return ''
      }
      return figure(d.id, svg, `<b>${T(d.title)}</b>${d.caption ? ` · ${T(d.caption)}` : ''}`)
    }
    // The system at one architecture version, with what changed from the version before drawn in place.
    function archDiagram(i) {
      if (!SYSTEM.components.length) return ''
      const cur = architecture[i].id, prev = architecture[i - 1]?.id
      const at = (id) => archIds.indexOf(id)
      const live = (x, id) => id != null && at(id) >= at(x.in) && (!x.out || at(id) < at(x.out))
      const valueAt = (x, field, id) => { let v = x[field]; for (const a of archIds.slice(0, at(id) + 1)) if (x.at?.[a]?.[field] !== undefined) v = x.at[a][field]; return v }
      const status = (x, fields) => {
        const now = live(x, cur), before = live(x, prev)
        if (now && !before) return 'added'
        if (!now && before) return 'removed'
        return now && fields.some((f) => t(valueAt(x, f, cur)) !== t(valueAt(x, f, prev))) ? 'changed' : 'unchanged'
      }
      const shown = (x) => live(x, cur) || live(x, prev)
      const when = (x) => (live(x, cur) ? cur : prev)
      const nodes = SYSTEM.components.filter(shown).map((c) => {
        const st = status(c, ['label', 'sub', 'tag'])
        return { id: c.id, x: c.pos[0], y: c.pos[1], w: c.size[0], h: c.size[1] + 4, label: t(valueAt(c, 'label', when(c))), sub: t(valueAt(c, 'sub', when(c))) || undefined, tag: t(valueAt(c, 'tag', when(c))) || undefined,
          status: st, tagChanged: st === 'changed' && prev && t(valueAt(c, 'tag', cur)) !== t(valueAt(c, 'tag', prev)) }
      })
      const ids = new Set(nodes.map((n) => n.id))
      const edges = SYSTEM.connections.filter((c) => shown(c) && ids.has(c.from) && ids.has(c.to)).map((c) => ({
        id: c.id, from: c.from, to: c.to, label: t(valueAt(c, 'label', when(c))) || undefined, fromSide: c.fromSide, toSide: c.toSide, labelAt: c.labelAt, labelAnchor: c.labelAnchor,
        order: c.order, midX: c.midX, midY: c.midY, via: c.via, status: status(c, ['label']), dashed: c.variant === 'dashed' || c.dashed }))
      const groups = SYSTEM.boundaries.filter(shown).flatMap((g) => {
        const ns = nodes.filter((n) => g.wraps.includes(n.id) && n.status !== 'removed')
        if (!ns.length) return []
        const x0 = Math.min(...ns.map((n) => n.x)) - 20, y0 = Math.min(...ns.map((n) => n.y)) - 32
        return [{ label: t(g.label), x: x0, y: y0, w: Math.max(...ns.map((n) => n.x + n.w)) + 20 - x0, h: Math.max(...ns.map((n) => n.y + n.h)) + 16 - y0, status: status(g, []) }]
      })
      const a = architecture[i]
      try {
        const svg = archDelta({ id: `arch-${a.id}-${lang}`, title: `${a.id} · ${t(a.title)}`, desc: t(a.summary),
          width: Math.max(...nodes.map((n) => n.x + n.w), ...groups.map((g) => g.x + g.w)) + 40, height: Math.max(...nodes.map((n) => n.y + n.h)) + 96, nodes, edges, groups,
          legend: { added: ui.kinds.added.toLowerCase(), changed: ui.kinds.changed.toLowerCase(), removed: ui.kinds.removed.toLowerCase() } })
        return figure(`system-${a.id}`, svg, `<b>${esc(prev ? `${a.id} ← ${prev}` : a.id)}</b> · ${esc(ui.archLegend)}`)
      } catch (e) {
        problem(`content/architecture.mjs: the diagram of ${a.id} cannot be drawn: ${e.message}`)
        return ''
      }
    }
    const ledger = (rows) => table([ui.kind, ui.item, ui.why], (rows ?? []).map(([k, what, why]) => `<tr><td>${chip(k, ui.kinds[k])}</td><td>${T(what)}</td><td>${T(why)}</td></tr>`))

    // A page lives at `rel` (for example features/orders.en.html); links are relative to it.
    const to = (rel, target) => relative(dirname(join(HANDBOOK, rel)), join(HANDBOOK, target)).split('\\').join('/')
    const docLinks = (rel, docs) => `<span class="docs">${docs.map((d) => {
      const href = relative(dirname(join(HANDBOOK, rel)), join(ROOT, d.path)).split('\\').join('/')
      const ext = HOST ? `<a class="ext" href="${esc(HOST.blob(d.path))}" target="_blank" rel="noopener" title="${esc(ui.open)}">↗</a>` : ''
      return `<span class="doc"><a href="${esc(href)}" data-path="${esc(d.path)}">${esc(d.name.replace(/\.md$/, ''))}</a>${ext}</span>`
    }).join('')}</span>`
    const adrBy = (rel, by) => {
      const a = ADRS.find((x) => x.key === by)
      return a ? `<a href="${to(rel, file('adr'))}#${anchor(a.key)}">${esc(by)}</a>` : esc(by)
    }
    const anchor = (key) => 'adr-' + key.replace(/[^A-Za-z0-9]+/g, '-')
    const adrTable = (rel, rows, withPlan) => table(
      [ui.adr, ...(withPlan ? [ui.plan] : []), ui.decision, ui.options, ui.chosen, ui.rationale, ui.status],
      rows.map((a) => `<tr class="${a.status}" id="${anchor(a.key)}" data-status="${a.status}" data-plan="${esc(a.slug)}"><td class="mono">${esc(a.id)}</td>${withPlan ? `<td class="mono">${esc(a.slug)}/${esc(a.v)}</td>` : ''}<td>${md(a.title)}</td><td>${md(a.options)}</td><td>${md(a.chosen)}</td><td>${md(a.rationale)}</td><td>${chip(a.status, ui.adrStatus[a.status])}${a.by ? ` <span class="muted">${esc(ui.by)}</span> ${adrBy(rel, a.by)}` : ''}${a.note ? `<span class="adr-note">${md(a.note)}</span>` : ''}</td></tr>`))

    const NAV = [['index', ui.home], ['product', ui.product], ['architecture', ui.architecture], ['features/index', ui.features], ['stack', ui.stack], ['adr', ui.adr], ['development', ui.development]]
    function page(name, title, body) {
      const rel = file(name)
      const nav = NAV.map(([n, label]) => `<a href="${to(rel, file(n))}"${n === name || (n === 'features/index' && name.startsWith('features/')) ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')
      const langs = LANGS.length > 1 ? `<span class="lang">${LANGS.filter((l) => l !== lang).map((l) => `<a href="${to(rel, `${name}.${l}.html`)}" hreflang="${l}">${l.toUpperCase()}</a>`).join('')}</span>` : ''
      const cfg = { cdn: CDN, raw: HOST?.raw ? HOST.raw('') : null, t: { loading: ui.loading, failed: ui.failed } }
      const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${esc(t(site.name))}</title>
<style>${CSS}</style>
</head>
<body>
<div class="top"><div class="wrap"><a class="brand" href="${to(rel, file('index'))}">${esc(t(site.name))}</a><nav>${nav}</nav>${langs}</div></div>
<main class="wrap">
${body}
<footer>${esc(ui.built)} ${new Date().toISOString().slice(0, 10)}${TAGS.length ? ` · ${esc(TAGS.at(-1))}` : ''}</footer>
</main>
<dialog class="preview" id="doc-preview"><header><span class="path mono" id="doc-preview-path"></span><a class="ext" target="_blank" rel="noopener">${esc(ui.open)} ↗</a><button type="button">${esc(ui.close)}</button></header><div class="md"></div></dialog>
<script type="module">const CFG=${JSON.stringify(cfg).replace(/</g, '\\u003c')};${CLIENT_JS}</script>
</body>
</html>
`
      pages.push({ rel, html })
      return rel
    }

    // ------------------------------------------------------------ index: every release
    const featureOfPlan = (plan) => features.find((f) => plan && f.slug === plan.split('/')[0] && f.versions?.some((v) => v.v === plan.split('/')[1]))
    page('index', ui.home, `<h1>${esc(t(site.name))}</h1><p class="lead">${T(site.intro ?? ui.intro)}</p>
<h2>${esc(ui.finished)}</h2>
${table([ui.feature, ui.version, ui.date, ui.what, ui.release], features.flatMap((f) => (f.versions ?? []).map((v) => ({ f, v }))).sort((a, b) => String(b.v.date ?? '').localeCompare(String(a.v.date ?? ''))).map(({ f, v }) => `<tr><td><a href="${file(`features/${f.slug}`)}#${esc(v.v)}">${T(f.name)}</a></td><td class="mono">${esc(v.v)}</td><td class="mono">${esc(v.date ?? '')}</td><td>${T(v.summary)}</td><td class="mono">${v.tag ? esc(v.tag) : `<span class="muted">${esc(ui.notReleased)}</span>`}</td></tr>`))}
${releases.length ? `<h2>${esc(ui.releases)}</h2>
${table([ui.tag, ui.date, ui.what, ui.plan, ui.archCol, ui.page], [...releases].reverse().map((r) => {
      const f = featureOfPlan(r.plan) ?? features.find((x) => x.history?.some((h) => h.tag === r.tag))
      const arch = architecture.find((a) => a.tag === r.tag)
      return `<tr><td class="mono">${esc(r.tag)}</td><td class="mono">${esc(r.date)}</td><td>${T(r.title)}</td><td class="mono">${esc(r.plan ?? '')}</td><td>${arch ? `<a href="${file('architecture')}#${esc(arch.id)}">${esc(arch.id)}</a>` : ''}</td><td>${f ? `<a href="${file(`features/${f.slug}`)}${r.plan ? `#${esc(r.plan.split('/')[1])}` : ''}">${T(f.name)}</a>` : r.plan ? `<span class="muted">${esc(ui.pending)}</span>` : ''}</td></tr>`
    }))}` : ''}`)

    // ------------------------------------------------------------ features
    page('features/index', ui.features, `<h1>${esc(ui.features)}</h1>
${features.length ? `<div class="cards">${features.map((f) => `<a class="card" href="${f.slug}.${lang}.html"><header><h3>${T(f.name)}</h3><span class="mono muted">${esc(f.versions?.at(-1)?.v ?? '')}</span></header><span class="muted">${T(f.intro)}</span></a>`).join('')}</div>` : `<p class="muted">${esc(ui.none)}</p>`}`)

    for (const f of features) {
      if (only && !only.has(f.slug)) continue
      const rel = file(`features/${f.slug}`)
      const versions = f.versions ?? []
      const tabs = versions.map((v) => `<a href="#${esc(v.v)}" role="tab" data-tab="${esc(v.v)}">${esc(v.v)}</a>`).join('')
      const panels = versions.map((v) => {
        const plan = PLANS.find((p) => p.key === `${f.slug}/${v.v}`)
        const planAdrs = ADRS.filter((a) => a.slug === f.slug && a.v === v.v)
        return `<section class="panel" id="panel-${esc(v.v)}" role="tabpanel">
<div class="meta"><span class="mono">${esc(v.v)}</span>${v.tag ? `<span class="mono">${esc(v.tag)}</span>` : `<span>${esc(ui.notReleased)}</span>`}<span class="mono">${esc(v.date ?? '')}</span></div>
<p class="summary">${T(v.summary)}</p>
${v.note ? `<p class="note">${T(v.note)}</p>` : ''}
${plan ? `<div class="docs"><span class="muted">${esc(ui.docs)}</span>${docLinks(rel, plan.docs)}</div>` : ''}
<h2>${esc(ui.changed)}</h2>${ledger(v.ledger)}
${v.diagrams?.length ? `<h2>${esc(ui.diagrams)}</h2>${v.diagrams.map((d) => diagram(d, `content/features/${f.slug}.mjs`)).join('')}` : ''}
<h2>${esc(ui.details)}</h2><div class="cards">${SECTIONS.map((s) => {
          const [kind, items] = v.sections?.[s] ?? ['same', []]
          return `<div class="card ${esc(kind)}"><header><h3>${esc(ui.sections[s])}</h3>${chip(kind, ui.kinds[kind])}</header>${items?.length ? list(items) : `<p class="muted">${esc(ui.noChange)}</p>`}</div>`
        }).join('')}</div>
${planAdrs.length ? `<h2>${esc(ui.adrOfPlan)}</h2>${adrTable(rel, planAdrs, false)}` : ''}
</section>`
      }).join('')
      const history = f.history?.length ? `<h2>${esc(ui.history)}</h2>${table([ui.tag, ui.date, ui.what], f.history.map((h) => `<tr><td class="mono">${esc(h.tag ?? '')}</td><td class="mono">${esc(h.date)}</td><td>${T(h.summary)}</td></tr>`))}` : ''
      page(`features/${f.slug}`, t(f.name), `<h1>${T(f.name)}</h1><p class="lead">${T(f.intro)}</p>
<div class="tabs" role="tablist">${tabs}</div>${panels}${history}`)
    }
    if (only) return

    // ------------------------------------------------------------ architecture
    page('architecture', ui.architecture, `<h1>${esc(ui.architecture)}</h1><p class="lead">${esc(ui.archIntro)}</p>
${architecture.length ? architecture.map((a, i) => [a, i]).reverse().map(([a, i]) => `<h2 id="${esc(a.id)}">${esc(a.id)} · ${T(a.title)}</h2>
<div class="meta">${a.tag ? `<span>${esc(ui.since)} <span class="mono">${esc(a.tag)}</span></span>` : ''}<span class="mono">${esc(a.date ?? '')}</span></div>
<p class="summary">${T(a.summary)}</p>
${archDiagram(i)}${ledger(a.ledger)}${list(a.notes)}
${a.releases?.length ? `<h3 style="margin-top:1.2rem">${esc(ui.archReleases)}</h3>${table([ui.planOrTag, ui.what], a.releases.map(([tag, what]) => `<tr><td class="mono">${esc(tag)}</td><td>${T(what)}</td></tr>`))}` : ''}`).join('') : `<p class="muted">${esc(ui.none)}</p>`}`)

    // ------------------------------------------------------------ product
    const featureLinks = (list) => (list ?? []).map((s) => { const f = features.find((x) => x.slug === s); return f ? `<a href="${file(`features/${s}`)}">${T(f.name)}</a>` : esc(s) }).join(', ')
    const block = (title, text) => (text ? `<h2>${esc(title)}</h2><p>${T(text)}</p>` : '')
    const productBody = [
      block(ui.problem, product.problem), block(ui.who, product.who), block(ui.not, product.not),
      product.surfaces?.length ? `<h2>${esc(ui.surfaces)}</h2>${table([ui.surface, ui.does, ui.features], product.surfaces.map((s) => `<tr><td>${s.route ? `<code>${esc(s.route)}</code> ` : ''}${T(s.name)}</td><td>${T(s.does)}</td><td>${featureLinks(s.features)}</td></tr>`))}` : '',
      product.concepts?.length ? `<h2>${esc(ui.concepts)}</h2>${table([ui.concept, ui.meaning], product.concepts.map((c) => `<tr><td>${T(c.name)}</td><td>${T(c.meaning)}</td></tr>`))}` : '',
      product.goals?.length ? `<h2>${esc(ui.goals)}</h2>${table([ui.goal, ui.status, ui.note, ui.features], product.goals.map((g) => `<tr><td>${T(g.goal)}</td><td>${chip(g.status, ui.goalStatus[g.status])}</td><td>${T(g.note)}</td><td>${featureLinks(g.features)}</td></tr>`))}` : '',
      product.promises?.length ? `<h2>${esc(ui.promises)}</h2>${list(product.promises)}` : '',
      product.outOfScope?.length ? `<h2>${esc(ui.outOfScope)}</h2>${list(product.outOfScope)}` : '',
      product.questions?.length ? `<h2>${esc(ui.questions)}</h2>${table([ui.question, ui.answer], product.questions.map((q) => `<tr><td>${T(q.question)}</td><td>${q.answer ? T(q.answer) : `<span class="muted">${esc(ui.stillOpen)}</span>`}</td></tr>`))}` : '',
      product.sources?.length ? `<h2>${esc(ui.sources)}</h2>${docLinks(file('product'), product.sources.map((p) => ({ name: p, path: p })))}` : '',
    ].join('')
    page('product', ui.product, `<h1>${esc(ui.product)}</h1><p class="lead">${T(product.lead)}</p>${productBody || `<p class="muted">${esc(ui.none)}</p>`}`)

    // ------------------------------------------------------------ tech stack
    const dep = (d) => `<code>${esc(d.pkg)}</code>${d.from ? ` ${esc(d.from)} → ${esc(d.version)}` : ''}`
    const stackBody = [
      STACK ? STACK.map((s) => `<h2>${md(s.heading)}</h2>${table(s.header, s.rows.map((r) => `<tr>${s.header.map((_, i) => `<td>${md(r[i] ?? '')}</td>`).join('')}</tr>`))}`).join('') : `<p class="note">${esc(ui.stackMissing)} (<code>${esc(stackPath)}</code>)</p>`,
      stack.notes?.length ? `<h2>${esc(ui.stackWhy)}</h2>${table([ui.technology, ui.since, ui.why, ui.adr], stack.notes.map((n) => `<tr><td>${T(n.name)}</td><td class="mono">${esc(n.since ?? '')}</td><td>${T(n.why)}</td><td>${(n.adr ?? []).map((k) => adrBy(file('stack'), k)).join(', ')}</td></tr>`))}` : '',
      DEPS?.history.length ? `<h2>${esc(ui.stackHistory)}</h2><p class="lead">${esc(ui.stackHistoryIntro)}</p>${table([ui.tag, ui.added, ui.removed, ui.major], [...DEPS.history].reverse().map((h) => `<tr><td class="mono">${esc(h.tag)}</td><td>${h.first ? `<span class="muted">${esc(ui.first)}: ${h.added.length}</span>` : h.added.map(dep).join(', ')}</td><td>${h.removed.map(dep).join(', ')}</td><td>${h.major.map(dep).join(', ')}</td></tr>`))}` : '',
      DEPS ? `<h2>${esc(ui.allDeps)}</h2>${table([ui.pkg, ui.version, ui.where, ui.since], DEPS.all.map((d) => `<tr><td><code>${esc(d.pkg)}</code>${d.dev ? ` <span class="muted">${esc(ui.dev)}</span>` : ''}</td><td class="mono">${esc(d.version)}</td><td class="mono">${esc(d.ws)}</td><td class="mono">${esc(d.since ?? '')}</td></tr>`))}` : '',
    ].join('')
    page('stack', ui.stack, `<h1>${esc(ui.stack)}</h1><p class="lead">${T(stack.intro ?? ui.stackIntro)}${STACK ? ` ${esc(ui.stackSource)}: <code>${esc(stackPath)}</code>` : ''}</p>${stackBody}`)

    // ------------------------------------------------------------ ADRs
    page('adr', ui.adr, `<h1>${esc(ui.adr)}</h1><p class="lead">${esc(ui.adrIntro)}</p>
<div class="filters"><input type="search" id="adr-q" placeholder="${esc(ui.search)}" aria-label="${esc(ui.search)}"><select id="adr-status" aria-label="${esc(ui.status)}"><option value="">${esc(ui.all)}</option>${ADR_STATUSES.map((s) => `<option value="${s}">${esc(ui.adrStatus[s])}</option>`).join('')}</select><span class="muted" id="adr-count"></span></div>
${adrTable(file('adr'), ADRS, true)}`)

    // ------------------------------------------------------------ development
    const releaseOf = (key) => releases.find((r) => r.plan === key)?.tag ?? ''
    const devRows = [...PLANS].reverse().map((p) => {
      const row = TODO.rows.get(p.key)
      const status = row?.status ?? p.status ?? ''
      const f = features.find((x) => x.slug === p.slug && x.versions?.some((v) => v.v === p.v))
      return `<tr><td>${f ? `<a href="${file(`features/${p.slug}`)}#${esc(p.v)}">${esc(p.slug)}</a>` : esc(p.slug)} <span class="mono muted">${esc(p.v)}</span>${row?.name ? `<span class="adr-note">${md(row.name)}</span>` : ''}</td><td>${status ? chip(status.toLowerCase().replace(/[^a-z]/g, ''), status) : ''}</td><td>${md(row?.gate ?? '')}</td><td class="mono">${esc(releaseOf(p.key))}</td><td>${docLinks(file('development'), p.docs)}</td></tr>`
    })
    page('development', ui.development, `<h1>${esc(ui.development)}</h1><p class="lead">${esc(ui.devIntro)}</p>
<h2>${esc(ui.plans)}</h2>${table([ui.feature, ui.status, ui.gate, ui.release, ui.docs], devRows)}
${TODO.carried ? `<h2>${md(TODO.carried.heading)}</h2>${table(TODO.carried.header, TODO.carried.rows.map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`))}` : ''}`)
  }

  for (const lang of LANGS) render(lang)
  if (!only) pages.push({ rel: 'index.html', html: `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=index.${LANGS[0]}.html"><title>${esc(typeof site.name === 'string' ? site.name : Object.values(site.name)[0])}</title><a href="index.${LANGS[0]}.html">index.${LANGS[0]}.html</a>\n` })
  return { pages, problems, warnings: [...new Set(warnings)], features, releases, languages: LANGS }
}

// Runs in every page: tabs, the ADR filter and the document preview (Mermaid blocks of a previewed
// document are drawn there; the handbook's own diagrams are SVG made at build time).
const CLIENT_JS = `
document.documentElement.classList.add('js');
let mm;const mermaid=()=>mm??=import(CFG.cdn.mermaid).then(async m=>{const x=m.default,theme=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'neutral';x.initialize({startOnLoad:false,securityLevel:'strict',theme});await x.preload?.({themes:[theme]});return x});
let seq=0;const draw=async(root)=>{const nodes=[...root.querySelectorAll('pre.mermaid:not([data-processed])')].filter(n=>n.offsetParent!==null);if(!nodes.length)return;let x;try{x=await mermaid()}catch(e){return}
for(const n of nodes){n.dataset.processed='1';try{const{svg}=await x.render('mmd-'+(++seq),n.textContent);n.innerHTML=svg}catch(e){}}};
const tabs=[...document.querySelectorAll('.tabs a')];
if(tabs.length){const show=(id)=>{const t=tabs.find(a=>a.dataset.tab===id)??tabs.at(-1);for(const a of tabs)a.setAttribute('aria-selected',a===t);for(const p of document.querySelectorAll('.panel'))p.classList.toggle('on',p.id==='panel-'+t.dataset.tab)};
for(const a of tabs)a.addEventListener('click',e=>{e.preventDefault();history.replaceState(null,'','#'+a.dataset.tab);show(a.dataset.tab)});
addEventListener('hashchange',()=>show(decodeURIComponent(location.hash.slice(1))));show(decodeURIComponent(location.hash.slice(1)))}
const q=document.getElementById('adr-q'),st=document.getElementById('adr-status');
if(q){const rows=[...document.querySelectorAll('tr[data-status]')],count=document.getElementById('adr-count');const f=()=>{const s=q.value.toLowerCase();let n=0;for(const r of rows){const ok=(!st.value||r.dataset.status===st.value)&&(!s||r.textContent.toLowerCase().includes(s));r.hidden=!ok;if(ok)n++}count.textContent=n+' / '+rows.length};q.addEventListener('input',f);st.addEventListener('change',f);f()}
const dlg=document.getElementById('doc-preview'),body=dlg.querySelector('.md'),ext=dlg.querySelector('a.ext');
dlg.querySelector('button').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
let libs;const load=()=>libs??=Promise.all([import(CFG.cdn.marked),import(CFG.cdn.purify)]).then(([m,p])=>({marked:m.marked,purify:p.default}));
const served=/^https?:$/.test(location.protocol);
async function preview(a){const path=a.dataset.path,src=served?a.href:(CFG.raw?CFG.raw+path:null);if(!src)return false;
document.getElementById('doc-preview-path').textContent=path;const blob=a.parentElement.querySelector('a.ext');ext.hidden=!blob;if(blob)ext.href=blob.href;
body.textContent=CFG.t.loading;if(!dlg.open)dlg.showModal();
try{const[r,{marked,purify}]=await Promise.all([fetch(src,{cache:'no-store'}),load()]);if(!r.ok)throw new Error(r.status);let text=await r.text(),fm='';
text=text.replace(/^---\\n([\\s\\S]*?)\\n---\\n/,(_,x)=>{fm=x;return''});body.innerHTML=purify.sanitize(marked.parse(text));
if(fm){const pre=document.createElement('pre');pre.className='fm';pre.textContent=fm;body.prepend(pre)}
for(const l of body.querySelectorAll('a[href]')){const h=l.getAttribute('href');if(/^[a-z]+:/i.test(h)){l.target='_blank';l.rel='noopener'}else if(!h.startsWith('#'))l.removeAttribute('href')}
for(const c of body.querySelectorAll('pre>code.language-mermaid')){const pre=document.createElement('pre');pre.className='mermaid';pre.textContent=c.textContent;c.parentElement.replaceWith(pre)}
draw(body)}catch(e){body.textContent=CFG.t.failed+' ';const l=document.createElement('a');l.href=a.href;l.textContent=path;body.append(l)}
return true}
document.addEventListener('click',e=>{const a=e.target.closest?.('a[data-path]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;if(!served&&!CFG.raw)return;e.preventDefault();preview(a)});
`

export function write(pages) {
  for (const { rel, html } of pages) {
    mkdirSync(dirname(join(HANDBOOK, rel)), { recursive: true })
    writeFileSync(join(HANDBOOK, rel), html)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pages, problems, warnings } = await build()
  if (problems.length) {
    for (const p of problems) console.error(`error  ${p}`)
    console.error(`\n${problems.length} problem(s): nothing written`)
    process.exit(1)
  }
  write(pages)
  for (const w of warnings) console.log(`warn   ${w}`)
  console.log(`handbook: ${pages.length} pages written to ${relative(ROOT, HANDBOOK) || '.'}/`)
}
