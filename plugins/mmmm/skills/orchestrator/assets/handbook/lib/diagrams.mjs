// SVG diagrams, drawn at build time with no dependency: er (tables), sequence (calls), graph
// (state machines and flowcharts) and archDelta (the system, with what a version changed).
// Status marks: + added, Δ changed, − removed; colour is secondary, every status also has a
// text or dash mark. Each function takes a small spec and returns one accessible <svg>.
// Coordinates in specs are on the 4px grid. Change the look in T, SANS and MONO.

export const T = {
  paper: '#f9fbfb', ink: '#090b0c', muted: '#56676a', soft: '#5e6f73',
  rule: 'rgba(9,11,12,0.12)', ruleSolid: '#9ca8ab', accent: '#008236', accentTint: 'rgba(0,130,54,0.08)',
  link: '#285cc2', white: '#ffffff',
}
const SANS = "system-ui, -apple-system, 'Segoe UI', 'Noto Sans Thai', sans-serif"
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace"

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const THAI_MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/
const isThai = (s) => /[\u0E00-\u0E7F]/.test(s)
/** Text width per the style guide's per-character budget; Thai combining marks cost nothing. */
export function textWidth(s, size, mono = false) {
  let w = 0
  for (const ch of String(s)) w += THAI_MARK.test(ch) ? 0 : mono ? 0.62 : 0.6
  return w * size
}
const up4 = (n) => Math.ceil(n / 4) * 4

/** A label that switches register for Thai (12px sans) and stays 8px tracked mono otherwise. */
function label(x, y, s, { anchor = 'middle', fill = T.muted, mask = true } = {}) {
  const thai = isThai(s)
  const size = thai ? 12 : 8
  const text = String(s)
  const w = up4(textWidth(text, size, !thai) * (thai ? 1 : 1.1) + 10)
  const h = thai ? 16 : 12
  const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x - 4
  const tx = anchor === 'start' ? x + 1 : x
  const font = thai ? `font-family="${SANS}" font-size="12" font-weight="500"` : `font-family="${MONO}" font-size="8" letter-spacing="0.06em"`
  return (mask ? `<rect x="${x0}" y="${y - h + 3}" width="${w}" height="${h}" rx="2" fill="${T.paper}"/>` : '') +
    `<text x="${tx}" y="${y}" fill="${fill}" ${font} text-anchor="${anchor}">${esc(text)}</text>`
}

function svgOpen(id, w, h, title, desc) {
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${id}-title ${id}-desc" style="min-width:${w}px">` +
    `<title id="${id}-title">${esc(title)}</title><desc id="${id}-desc">${esc(desc)}</desc>` +
    `<defs><marker id="${id}-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${T.muted}"/></marker>` +
    `<marker id="${id}-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${T.accent}"/></marker>` +
    `<marker id="${id}-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polyline points="0 0, 8 3, 0 6" fill="none" stroke="${T.muted}" stroke-width="1.2"/></marker></defs>` +
    `<rect width="100%" height="100%" fill="${T.paper}"/>`
}

/** Orthogonal path through points with r=8 rounded corners. */
function elbow(pts, r = 8) {
  let d = `M ${pts[0][0]},${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i]
    if (i === pts.length - 1) { d += ` L ${x},${y}`; break }
    const [px, py] = pts[i - 1]; const [nx, ny] = pts[i + 1]
    const inX = Math.sign(x - px), inY = Math.sign(y - py), outX = Math.sign(nx - x), outY = Math.sign(ny - y)
    const rr = Math.min(r, Math.abs(x - px + y - py) / 2, Math.abs(nx - x + ny - y) / 2)
    d += ` L ${x - inX * rr},${y - inY * rr} Q ${x},${y} ${x + outX * rr},${y + outY * rr}`
  }
  return d
}

const BADGE = { added: '+', changed: 'Δ', removed: '−' }
function badge(x, y, status) {
  if (!status || status === 'unchanged') return ''
  const fill = status === 'added' ? T.accent : T.paper
  const stroke = status === 'added' ? T.accent : T.ink
  const color = status === 'added' ? T.white : T.ink
  return `<g data-badge="${status}"><rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1" ${status === 'removed' ? 'stroke-dasharray="3,2"' : ''}/>` +
    `<text x="${x}" y="${y + 4}" fill="${color}" font-family="${MONO}" font-size="11" font-weight="600" text-anchor="middle">${BADGE[status]}</text></g>`
}

// ---------------------------------------------------------------- ER

/**
 * er({ id, title, desc, width, height, entities: [{ id, x, y, w, name, tag, status, fields: [[name, type, status?]] }],
 *      rels: [{ from, to, points: [[x,y]...], fromCard, toCard, label, status }] })
 * Field name prefixes: "#" primary key, "→" foreign key. Status: added | changed | removed | unchanged.
 */
export function er(spec) {
  const ROW = 20, HEAD = 40
  const ents = Object.fromEntries(spec.entities.map((e) => [e.id, { ...e, h: HEAD + 12 + e.fields.length * ROW }]))
  let out = svgOpen(spec.id, spec.width, spec.height, spec.title, spec.desc)
  for (const r of spec.rels) {
    const dashed = r.status === 'removed' || r.dashed
    const stroke = r.status === 'added' ? T.accent : T.muted
    out += `<path d="${elbow(r.points)}" fill="none" stroke="${stroke}" stroke-width="${r.status === 'added' ? 1.2 : 1}" ${dashed ? 'stroke-dasharray="4,3"' : ''} data-status="${r.status ?? 'unchanged'}"/>`
  }
  for (const r of spec.rels) {
    const [a, b] = [r.points[0], r.points[1]]
    const [c, d] = [r.points[r.points.length - 1], r.points[r.points.length - 2]]
    const card = (p, q, s) => {
      if (!s) return ''
      const dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1])
      const x = p[0] + dx * 14 + (dy ? 12 : 0), y = p[1] + dy * 16 + (dx ? -6 : 4)
      return `<rect x="${x - 10}" y="${y - 10}" width="20" height="13" rx="2" fill="${T.paper}"/><text x="${x}" y="${y}" fill="${T.muted}" font-family="${MONO}" font-size="10" font-weight="600" text-anchor="middle">${esc(s)}</text>`
    }
    out += card(a, b, r.fromCard) + card(c, d, r.toCard)
    if (r.label) out += label(r.labelAt[0], r.labelAt[1], r.label, { anchor: r.labelAnchor ?? 'middle' })
  }
  for (const e of Object.values(ents)) {
    const added = e.status === 'added', removed = e.status === 'removed'
    const stroke = added ? T.accent : removed ? T.ruleSolid : T.ink
    const headFill = added ? 'rgba(0,130,54,0.10)' : 'rgba(9,11,12,0.04)'
    out += `<g data-entity="${e.id}" data-status="${e.status ?? 'unchanged'}">`
    out += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="6" fill="${added ? T.accentTint : T.white}" stroke="${stroke}" stroke-width="1" ${removed ? 'stroke-dasharray="4,3"' : ''}/>`
    out += `<rect x="${e.x + 1}" y="${e.y + 1}" width="${e.w - 2}" height="${HEAD - 1}" rx="5" fill="${headFill}"/>`
    out += `<line x1="${e.x}" y1="${e.y + HEAD}" x2="${e.x + e.w}" y2="${e.y + HEAD}" stroke="${added ? 'rgba(0,130,54,0.40)' : 'rgba(9,11,12,0.22)'}" stroke-width="1"/>`
    out += `<text x="${e.x + 16}" y="${e.y + 16}" fill="${added ? T.accent : T.muted}" font-family="${MONO}" font-size="8" letter-spacing="0.14em">${esc((e.tag ?? 'TABLE').toUpperCase())}</text>`
    out += `<text x="${e.x + 16}" y="${e.y + 32}" fill="${T.ink}" font-family="${SANS}" font-size="14" font-weight="600">${esc(e.name)}</text>`
    out += badge(e.x + e.w - 14, e.y + 14, e.status)
    e.fields.forEach(([name, type, st], i) => {
      const y = e.y + HEAD + 20 + i * ROW
      if (st === 'added' || st === 'changed') out += `<rect x="${e.x + 4}" y="${y - 14}" width="${e.w - 8}" height="${ROW - 2}" rx="2" fill="${st === 'added' ? 'rgba(0,130,54,0.10)' : 'rgba(9,11,12,0.05)'}"/>`
      const mark = st === 'added' ? '+ ' : st === 'changed' ? 'Δ ' : st === 'removed' ? '− ' : ''
      const deco = st === 'removed' ? 'text-decoration="line-through"' : ''
      out += `<text x="${e.x + 16}" y="${y}" fill="${st === 'removed' ? T.soft : T.ink}" font-family="${MONO}" font-size="10" ${deco}>${esc(mark + name)}</text>`
      out += `<text x="${e.x + e.w - 16}" y="${y}" fill="${T.muted}" font-family="${MONO}" font-size="10" text-anchor="end">${esc(type)}</text>`
    })
    out += `</g>`
  }
  return out + '</svg>'
}

// ---------------------------------------------------------------- Sequence

/**
 * sequence({ id, title, desc, actors: [{ id, label, sub }], steps: [
 *   { from, to, label, kind: 'call'|'return'|'async'|'self'|'success', status? }
 *   | { frame: 'alt'|'opt'|'loop', guard, over: [actorId, actorId], steps: [...], elseGuard?, elseSteps?: [...] }
 *   | { note, over: [actorId, actorId] } ] })
 * Layout is automatic: columns of equal width, 32px per message.
 */
export function sequence(spec) {
  const colW = spec.colW ?? 200, left = 40, top = 24, boxH = 48
  const cx = Object.fromEntries(spec.actors.map((a, i) => [a.id, left + colW / 2 + i * colW]))
  const width = left * 2 + colW * spec.actors.length
  let y = top + boxH + 36
  const body = []
  const frames = []
  const msg = (s) => {
    const x1 = cx[s.from], x2 = cx[s.to]
    const id = spec.id
    const st = s.status
    const color = s.kind === 'success' || st === 'added' ? T.accent : T.muted
    const marker = s.kind === 'async' ? `${id}-arrow-open` : color === T.accent ? `${id}-arrow-accent` : `${id}-arrow`
    const dash = s.kind === 'return' || s.kind === 'async' || st === 'removed' ? 'stroke-dasharray="4,3"' : ''
    if (s.from === s.to) {
      body.push(`<path d="M ${x1 + 4},${y - 8} H ${x1 + 36} V ${y + 8} H ${x1 + 8}" fill="none" stroke="${color}" stroke-width="1" marker-end="url(#${marker})" ${dash}/>`)
      body.push(label(x1 + 44, y + 3, s.label, { anchor: 'start', fill: color === T.accent ? T.accent : T.muted }))
      if (st && st !== 'unchanged') body.push(badge(x1 - 20, y, st))
      y += 40
      return
    }
    const dir = Math.sign(x2 - x1)
    body.push(`<line x1="${x1 + dir * 6}" y1="${y}" x2="${x2 - dir * 6}" y2="${y}" stroke="${color}" stroke-width="${color === T.accent ? 1.2 : 1}" marker-end="url(#${marker})" ${dash}/>`)
    body.push(label((x1 + x2) / 2, y - 8, s.label, { fill: color === T.accent ? T.accent : T.muted }))
    if (st && st !== "unchanged") body.push(badge(Math.min(x1, x2) - 18, y, st))
    y += isThai(s.label) ? 44 : 36
  }
  const run = (steps) => {
    for (const s of steps) {
      if (s.frame) {
        const xs = s.over.map((a) => cx[a])
        const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40
        const fy = y - 12
        y += 32
        run(s.steps)
        let div = null
        if (s.elseSteps) { div = y - 8; y += 28; run(s.elseSteps) }
        frames.push({ x0, x1, y0: fy, y1: y - 8, op: s.frame, guard: s.guard, div, elseGuard: s.elseGuard ?? '[else]' })
        y += 16
      } else if (s.note) {
        const xs = s.over.map((a) => cx[a])
        const x0 = Math.min(...xs) - 60, x1 = Math.max(...xs) + 60
        body.push(`<rect x="${x0}" y="${y - 14}" width="${x1 - x0}" height="24" rx="4" fill="rgba(9,11,12,0.04)" stroke="${T.rule}"/>`)
        body.push(`<text x="${(x0 + x1) / 2}" y="${y + 2}" fill="${T.soft}" font-family="${SANS}" font-size="12" text-anchor="middle">${esc(s.note)}</text>`)
        y += 40
      } else msg(s)
    }
  }
  run(spec.steps)
  const height = y + 8
  let out = svgOpen(spec.id, width, height, spec.title, spec.desc)
  for (const f of frames) {
    out += `<rect x="${f.x0}" y="${f.y0}" width="${f.x1 - f.x0}" height="${f.y1 - f.y0}" rx="4" fill="rgba(9,11,12,0.02)" stroke="rgba(9,11,12,0.22)" stroke-width="1"/>`
    out += `<rect x="${f.x0}" y="${f.y0}" width="40" height="16" rx="2" fill="${T.paper}" stroke="rgba(9,11,12,0.22)" stroke-width="1"/>`
    out += `<text x="${f.x0 + 20}" y="${f.y0 + 12}" fill="${T.muted}" font-family="${MONO}" font-size="8" text-anchor="middle" letter-spacing="0.12em">${f.op.toUpperCase()}</text>`
    out += guardText(f.x0 + 48, f.y0 + 12, f.guard)
    if (f.div !== null) {
      out += `<line x1="${f.x0 + 8}" y1="${f.div}" x2="${f.x1 - 8}" y2="${f.div}" stroke="rgba(9,11,12,0.20)" stroke-width="1" stroke-dasharray="4,3"/>`
      out += guardText(f.x0 + 12, f.div + 16, f.elseGuard)
    }
  }
  for (const a of spec.actors) {
    const x = cx[a.id]
    out += `<line x1="${x}" y1="${top + boxH}" x2="${x}" y2="${height - 8}" stroke="rgba(9,11,12,0.20)" stroke-width="1" stroke-dasharray="3,3"/>`
  }
  out += body.join('')
  for (const a of spec.actors) {
    const x = cx[a.id], w = colW - 40
    const focal = a.focal
    out += `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${boxH}" rx="6" fill="${focal ? T.accentTint : T.white}" stroke="${focal ? T.accent : T.ink}" stroke-width="1"/>`
    out += `<text x="${x}" y="${top + (a.sub ? 21 : 29)}" fill="${T.ink}" font-family="${SANS}" font-size="12" font-weight="600" text-anchor="middle">${esc(a.label)}</text>`
    if (a.sub) out += `<text x="${x}" y="${top + 36}" fill="${T.soft}" font-family="${MONO}" font-size="9" text-anchor="middle">${esc(a.sub)}</text>`
  }
  return out + '</svg>'
}
function guardText(x, y, s) {
  const thai = isThai(s)
  return `<text x="${x}" y="${y}" fill="${T.muted}" ${thai ? `font-family="${SANS}" font-size="12"` : `font-family="${MONO}" font-size="8" letter-spacing="0.04em"`}>${esc(s)}</text>`
}

// ---------------------------------------------------------------- State machine / flowchart

/**
 * graph({ id, title, desc, width, height,
 *   nodes: [{ id, x, y, w, h?, label, sub?, kind: 'state'|'start'|'end'|'decision'|'error'|'ok', status? }],
 *   edges: [{ points: [[x,y]...], label, labelAt: [x,y], labelAnchor?, status?, dashed? }] })
 * Used for state machines (rounded states, start dot, ringed end) and flowcharts (decision diamonds).
 */
export function graph(spec) {
  let out = svgOpen(spec.id, spec.width, spec.height, spec.title, spec.desc)
  for (const e of spec.edges) {
    const added = e.status === 'added'
    const color = added || e.accent ? T.accent : T.muted
    out += `<path d="${elbow(e.points)}" fill="none" stroke="${color}" stroke-width="${added ? 1.2 : 1}" marker-end="url(#${spec.id}-${color === T.accent ? 'arrow-accent' : 'arrow'})" ${e.status === 'removed' || e.dashed ? 'stroke-dasharray="4,3"' : ''} data-status="${e.status ?? 'unchanged'}"/>`
  }
  for (const e of spec.edges) if (e.label) out += label(e.labelAt[0], e.labelAt[1], e.label, { anchor: e.labelAnchor ?? 'middle', fill: e.status === 'added' || e.accent ? T.accent : T.muted })
  for (const n of spec.nodes) {
    const h = n.h ?? 48
    if (n.kind === 'start') { out += `<circle cx="${n.x}" cy="${n.y}" r="6" fill="${T.ink}"/>`; continue }
    if (n.kind === 'end') { out += `<circle cx="${n.x}" cy="${n.y}" r="8" fill="none" stroke="${T.ink}" stroke-width="1.2"/><circle cx="${n.x}" cy="${n.y}" r="5" fill="${T.ink}"/>`; continue }
    const added = n.status === 'added', removed = n.status === 'removed'
    const focal = n.kind === 'ok' || added
    const err = n.kind === 'error'
    const fill = focal ? T.accentTint : err ? 'rgba(9,11,12,0.05)' : T.white
    const stroke = focal ? T.accent : err ? T.muted : removed ? T.ruleSolid : T.ink
    out += `<g data-node="${n.id}" data-status="${n.status ?? 'unchanged'}">`
    if (n.kind === 'decision') {
      const cx = n.x + n.w / 2, cy = n.y + h / 2
      out += `<polygon points="${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + h} ${n.x},${cy}" fill="${T.white}" stroke="${T.ink}" stroke-width="1" ${removed ? 'stroke-dasharray="4,3"' : ''}/>`
    } else {
      out += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${h}" rx="${n.kind === 'state' ? 8 : 6}" fill="${fill}" stroke="${stroke}" stroke-width="1" ${removed || err ? 'stroke-dasharray="4,3"' : ''}/>`
    }
    const cx = n.x + n.w / 2
    const thaiName = isThai(n.label)
    out += `<text x="${cx}" y="${n.y + h / 2 + (n.sub ? -2 : 4)}" fill="${T.ink}" font-family="${SANS}" font-size="12" font-weight="600" text-anchor="middle">${esc(n.label)}</text>`
    if (n.sub) out += `<text x="${cx}" y="${n.y + h / 2 + 13}" fill="${T.soft}" font-family="${isThai(n.sub) ? SANS : MONO}" font-size="${isThai(n.sub) ? 11 : 9}" text-anchor="middle">${esc(n.sub)}</text>`
    void thaiName
    out += badge(n.x + n.w - 2, n.y + 2, n.status)
    out += `</g>`
  }
  return out + '</svg>'
}

// ---------------------------------------------------------------- Architecture delta

/**
 * archDelta({ id, title, desc, width, height,
 *   nodes: [{ id, x, y, w, h, label, sub, tag, kind, status }],      kind: external | frontend | backend | database | security | cloud
 *   edges: [{ id, from, to, label, fromSide, toSide, labelAt, status, dashed, accent }],
 *   groups: [{ label, x, y, w, h, status }],
 *   legend: { added, changed, removed } })                           legend texts in the page language
 * One synchronized snapshot of version N with version N-1's removals drawn dashed in place
 * (diagram-design type-architecture-delta: + added, Δ changed, − removed; colour is secondary).
 */
export function archDelta(spec) {
  const by = Object.fromEntries(spec.nodes.map((n) => [n.id, n]))
  const side = (n, s) => (s === 'left' ? [n.x, n.y + n.h / 2] : s === 'right' ? [n.x + n.w, n.y + n.h / 2] : s === 'top' ? [n.x + n.w / 2, n.y] : [n.x + n.w / 2, n.y + n.h])
  // spread several attach points on one side: L * k / (N + 1)
  const uses = {}
  const sidesOf = (e) => {
    const a = by[e.from], b = by[e.to]
    const dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2)
    const horiz = Math.abs(dx) >= Math.abs(dy)
    return [e.fromSide ?? (horiz ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'bottom' : 'top')), e.toSide ?? (horiz ? (dx > 0 ? 'left' : 'right') : (dy > 0 ? 'top' : 'bottom'))]
  }
  for (const e of spec.edges) { const [fs, ts] = sidesOf(e); e._fs = fs; e._ts = ts; (uses[e.from + fs] ??= []).push(e); (uses[e.to + ts] ??= []).push(e) }
  const port = (n, s, e) => {
    const list = uses[n.id + s].sort((p, q) => {
      const other = (x) => by[x.from === n.id ? x.to : x.from]
      if (p.order != null && q.order != null) return p.order - q.order
      return (s === 'top' || s === 'bottom') ? other(p).x - other(q).x : other(p).y - other(q).y
    })
    const k = list.indexOf(e) + 1, N = list.length
    if (N === 1) return side(n, s)
    if (s === 'top' || s === 'bottom') return [Math.round(n.x + (n.w * k) / (N + 1)), s === 'top' ? n.y : n.y + n.h]
    return [s === 'left' ? n.x : n.x + n.w, Math.round(n.y + (n.h * k) / (N + 1))]
  }
  const route = (e) => {
    const a = by[e.from], b = by[e.to]
    const p = port(a, e._fs, e), q = port(b, e._ts, e)
    if (e.via) return [p, ...e.via, q]
    const hs = (s) => s === 'left' || s === 'right'
    if (hs(e._fs) && hs(e._ts)) {
      if (p[1] === q[1]) return [p, q]
      const mx = e.midX ?? Math.round((p[0] + q[0]) / 2)
      return [p, [mx, p[1]], [mx, q[1]], q]
    }
    if (!hs(e._fs) && !hs(e._ts)) {
      if (p[0] === q[0]) return [p, q]
      const my = e.midY ?? (e._fs === e._ts ? (e._fs === 'top' ? Math.min(p[1], q[1]) - 32 : Math.max(p[1], q[1]) + 32) : Math.round((p[1] + q[1]) / 2))
      return [p, [p[0], my], [q[0], my], q]
    }
    return hs(e._fs) ? [p, [q[0], p[1]], q] : [p, [p[0], q[1]], q]
  }
  let out = svgOpen(spec.id, spec.width, spec.height, spec.title, spec.desc)
  for (const g of spec.groups ?? []) {
    const added = g.status === 'added'
    out += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="none" stroke="${added ? T.accent : T.ruleSolid}" stroke-width="1" stroke-dasharray="${g.status === 'removed' ? '4,3' : '6,4'}"/>`
    out += label(g.x + 12, g.y + 14, g.label, { anchor: 'start', fill: added ? T.accent : T.muted })
  }
  const paths = spec.edges.map((e) => ({ e, pts: route(e) }))
  for (const { e, pts } of paths) {
    const added = e.status === 'added', removed = e.status === 'removed'
    const color = added ? T.accent : removed ? T.ruleSolid : T.muted
    out += `<path d="${elbow(pts)}" fill="none" stroke="${color}" stroke-width="${added ? 1.4 : 1}" marker-end="url(#${spec.id}-${added ? 'arrow-accent' : 'arrow'})" ${removed || e.dashed ? 'stroke-dasharray="4,3"' : ''} data-status="${e.status ?? 'unchanged'}"/>`
  }
  for (const { e, pts } of paths) {
    if (!e.label) continue
    let at = e.labelAt
    if (!at) {
      let best = 0, seg = [pts[0], pts[1]]
      for (let i = 1; i < pts.length; i++) { const l = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); if (l > best) { best = l; seg = [pts[i - 1], pts[i]] } }
      const vertical = seg[0][0] === seg[1][0]
      at = vertical ? [seg[0][0] + 10, (seg[0][1] + seg[1][1]) / 2 + 4] : [(seg[0][0] + seg[1][0]) / 2, seg[0][1] - 8]
      e._anchor = vertical ? 'start' : 'middle'
    }
    const st = e.status
    const text = (st === 'added' ? '+ ' : st === 'changed' ? 'Δ ' : st === 'removed' ? '− ' : '') + e.label
    out += label(at[0], at[1], text, { anchor: e.labelAnchor ?? e._anchor ?? 'middle', fill: st === 'added' ? T.accent : st === 'removed' ? T.ruleSolid : T.muted })
  }
  for (const n of spec.nodes) {
    const added = n.status === 'added', removed = n.status === 'removed', changed = n.status === 'changed'
    const stroke = added ? T.accent : removed ? T.ruleSolid : T.ink
    out += `<g data-node="${n.id}" data-status="${n.status ?? 'unchanged'}">`
    out += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="${added ? T.accentTint : removed ? T.paper : T.white}" stroke="${stroke}" stroke-width="${changed ? 1.6 : 1}" ${removed ? 'stroke-dasharray="4,3"' : ''}/>`
    const cx = n.x + n.w / 2
    const ink = removed ? T.soft : T.ink
    out += `<text x="${cx}" y="${n.y + (n.tag ? 20 : 26)}" fill="${ink}" font-family="${SANS}" font-size="12" font-weight="600" text-anchor="middle" ${removed ? 'text-decoration="line-through"' : ''}>${esc(n.label)}</text>`
    if (n.sub) out += `<text x="${cx}" y="${n.y + (n.tag ? 34 : 42)}" fill="${T.soft}" font-family="${isThai(n.sub) ? SANS : MONO}" font-size="${isThai(n.sub) ? 11 : 9}" text-anchor="middle">${esc(n.sub)}</text>`
    if (n.tag) out += `<text x="${cx}" y="${n.y + 50}" fill="${n.tagChanged ? T.accent : T.muted}" font-family="${isThai(n.tag) ? SANS : MONO}" font-size="${isThai(n.tag) ? 10 : 8}" font-weight="${n.tagChanged ? 600 : 400}" text-anchor="middle">${esc(n.tag)}</text>`
    out += badge(n.x + n.w - 2, n.y + 2, n.status)
    out += `</g>`
  }
  if (spec.legend) {
    const y = spec.height - 28
    let x = 40
    for (const [st, text] of [['added', spec.legend.added], ['changed', spec.legend.changed], ['removed', spec.legend.removed]]) {
      out += badge(x + 8, y, st)
      out += `<text x="${x + 22}" y="${y + 4}" fill="${T.muted}" font-family="${isThai(text) ? SANS : MONO}" font-size="${isThai(text) ? 12 : 9}">${esc(text)}</text>`
      x += 40 + textWidth(text, isThai(text) ? 12 : 9, !isThai(text)) + 24
    }
  }
  return out + '</svg>'
}
