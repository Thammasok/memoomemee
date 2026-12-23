// Architecture versions, oldest first. A new version starts with the plan that changed a whole
// component, an outside system, a background job or the hosting; every other plan or release is
// listed under the version it falls in (`releases`).
//   { id: 'A1', date: 'YYYY-MM-DD', title: '...', summary: '...',
//     tag: 'v0.1.0',                      // optional: the release that first carried it
//     diagram: `flowchart LR\n  web[Web app] --> api[API]\n  api --> db[(Database)]`,   // Mermaid
//     ledger: [['added' | 'changed' | 'removed', 'what', 'why']],
//     notes: ['...'],
//     releases: [['<feature>/v1.0', 'what it changed, or that it changed no structure']] }  // a plan or a tag
export default [
]
