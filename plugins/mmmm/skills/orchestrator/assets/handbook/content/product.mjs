// The product overview, for the product owner. Take it from the project's own brief (for example
// docs/discovery/<idea>.md), its requirements and the released features; never invent a goal.
// Every export is optional: a section with nothing in it is left out of the page.
// `features` names feature pages (content/features/<slug>.mjs).

export const lead = '' // one or two sentences: what the product is, for whom
export const problem = ''
export const who = ''
export const not = '' // what the product deliberately is not

// Where the user works: pages of an app, commands of a CLI, endpoints of an API.
//   { route: '/orders', name: 'Orders', does: 'what the user does there', features: ['orders'] }
export const surfaces = []

// The words a newcomer has to know.   { name: 'Tenant', meaning: '...' }
export const concepts = []

// The brief's goals against what shipped.   { goal: '...', status: 'done' | 'partial' | 'open', note: '...', features: [] }
export const goals = []

export const promises = [] // what the product guarantees (a rule every release keeps)
export const outOfScope = []

// { question: '...', answer: '...' }   leave `answer` out while the owner has not decided
export const questions = []

// The documents this page was taken from, as repository paths.
export const sources = []
