// Architecture versions, oldest first. A new version starts with the plan that changed a whole
// component, an outside system, a background job or the hosting; every other plan or release is
// listed under the version it falls in (`releases`).
//   { id: 'A1', date: 'YYYY-MM-DD', title: '...', summary: '...',
//     tag: 'v0.1.0',                      // optional: the release that first carried it
//     ledger: [['added' | 'changed' | 'removed', 'what', 'why']],
//     notes: ['...'],
//     releases: [['<feature>/v1.0', 'what it changed, or that it changed no structure']] }  // a plan or a tag
export default [
]

// One layout for every version (README.md, "The system diagram"). `in`: the version a piece
// appears in; `out`: the version it is gone from; `at`: what changes in a later version.
//   { id: 'api', in: 'A1', label: 'API', sub: 'framework', tag: '...', pos: [520, 300], size: [150, 60], at: { A2: { tag: '...' } } }
export const components = [
]
//   { id: 'call', in: 'A1', from: 'web', to: 'api', label: 'HTTPS', fromSide: 'right', toSide: 'left', variant: 'dashed' }
export const connections = [
]
//   { id: 'cloud', in: 'A1', label: 'Hosting', wraps: ['web', 'api'] }
export const boundaries = [
]
