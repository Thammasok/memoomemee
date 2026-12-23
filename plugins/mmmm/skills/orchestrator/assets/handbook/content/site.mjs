// The handbook itself. A text anywhere in content/ is a string, or one entry per language:
// { en: '...', th: '...' }. With more than one language every text needs every language.
export default {
  name: 'Handbook', // the project's name, shown in the top bar
  languages: ['en'], // the first is the default; UI text exists for en and th
  // intro: '...',                              // replaces the sentence under the title of the first page
  // techStack: 'docs/overview/tech-stack.md',  // where the tech stack document is
  // source: { blob: 'https://git.example.com/team/app/blob/main/{path}', raw: '...' }, // when origin is not GitHub or GitLab
}
