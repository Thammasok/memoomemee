// Layout helpers for feature diagrams. flowChain draws a vertical decision chain for graph().
/**
 * A vertical decision chain: each step is [question, sideLabel, sideBox, downLabel]. The side box is an error
 * unless rejoinLast merges the last side box back into the final box. `pre` adds a first decision whose "no"
 * branch goes left to a box that rejoins the final box.
 */
export function flowChain(l, steps, finalLabel, afterLabel, opt = {}) {
  const t = (x) => (x && typeof x === 'object' ? x[l] : x)
  const nodes = [], edges = []
  const X = 340, W = 200, DH = 72, GAP = 40
  let y = 40
  nodes.push({ id: 'start', kind: 'start', x: X + W / 2, y })
  let prevBottom = y + 6
  const chain = opt.pre ? [{ pre: true, q: opt.pre[0], side: opt.pre[1], box: opt.pre[2], down: opt.pre[3] }] : []
  for (const s of steps) chain.push({ q: s[0], side: s[1], box: s[2], down: s[3] })
  let preBox = null
  chain.forEach((s, i) => {
    const top = prevBottom + (i === 0 ? 26 : GAP)
    nodes.push({ id: `d${i}`, kind: 'decision', x: X, y: top, w: W, h: DH, label: t(s.q) })
    edges.push({ points: [[X + W / 2, prevBottom], [X + W / 2, top]], ...(i > 0 && chain[i - 1].down ? { label: t(chain[i - 1].down), labelAt: [X + W / 2 + 12, prevBottom + GAP / 2 + 4], labelAnchor: 'start' } : {}) })
    const cy = top + DH / 2
    if (s.pre) {
      preBox = { id: 'pre', kind: 'state', x: 40, y: cy - 24, w: 220, label: t(s.box) }
      nodes.push(preBox)
      edges.push({ points: [[X, cy], [260, cy]], label: t(s.side), labelAt: [300, cy - 8] })
    } else {
      const last = i === chain.length - 1
      const kind = last && opt.rejoinLast ? 'state' : 'error'
      nodes.push({ id: `e${i}`, kind, x: 640, y: cy - 24, w: 240, label: t(s.box) })
      edges.push({ points: [[X + W, cy], [640, cy]], label: t(s.side), labelAt: [590, cy - 8] })
    }
    prevBottom = top + DH
  })
  const lastDown = chain[chain.length - 1].down
  const fy = prevBottom + GAP
  nodes.push({ id: 'final', kind: 'ok', x: X, y: fy, w: W, label: t(finalLabel) })
  edges.push({ points: [[X + W / 2, prevBottom], [X + W / 2, fy]], ...(lastDown ? { label: t(lastDown), labelAt: [X + W / 2 + 12, prevBottom + GAP / 2 + 4], labelAnchor: 'start' } : {}) })
  if (opt.rejoinLast) {
    const e = nodes.find((n) => n.id === `e${chain.length - 1}`)
    edges.push({ points: [[e.x + e.w / 2, e.y + 48], [e.x + e.w / 2, fy + 24], [X + W, fy + 24]] })
  }
  if (preBox) edges.push({ points: [[preBox.x + preBox.w / 2, preBox.y + 48], [preBox.x + preBox.w / 2, fy + 24], [X, fy + 24]] })
  let bottom = fy + 48
  if (afterLabel) {
    const ay = bottom + GAP
    nodes.push({ id: 'after', kind: 'state', x: X, y: ay, w: W, label: t(afterLabel) })
    edges.push({ points: [[X + W / 2, bottom], [X + W / 2, ay]], dashed: true })
    bottom = ay + 48
  }
  return { width: 920, height: bottom + 32, nodes, edges }
}
