// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

/**
 * title {string} website title
 * favicon {string} website favicon url
 * description {string} website description
 * author {string} author
 * avatar {string} Avatar used in the profile
 * motto {string} used in the profile
 * url {string} Website link
 * recentBlogSize {number} Number of recent articles displayed in the sidebar
 * archivePageSize {number} Number of articles on archive pages
 * postPageSize {number} Number of articles on blog pages
 * beian {string} Chinese policy
 */
export const site = {
  title: 'Arias Dev Notes', // required
  favicon: '/favicon.svg', // required
  description: 'Welcome to my independent blog website! ',
  author: 'Andrés Arias', // required
  avatar: '/avatar.png', // required
  ogImage: '/og/site.png', // default Open Graph / social share image (generated at build time)
  motto: 'Web Development with Heart and Mind.',
  url: 'https://arias9306.github.io',
  recentBlogSize: 5,
  archivePageSize: 25,
  postPageSize: 10,
  beian: '',
};

/**
 * lang {string} Default website language
 * codeFoldingStartLines {number}
 * ga {string|false}
 */
export const config = {
  lang: 'en',
  codeFoldingStartLines: 16, // Need to re-run the project to take effect
  ga: 'G-N2XYZ5C2EY', // If you want to integrate with Google Analytics, just enter your GA-ID here.
};

/**
 * Navigator
 * name {string}
 * iconClass {string} icon style
 * href {string}  link url
 * target {string} optional "_self|_blank" open in current window / open in new window
 */
export const categories = [
  {
    name: 'Blog',
    iconClass: 'ri-draft-line',
    href: '/blog/1',
  },
  {
    name: 'Archive',
    iconClass: 'ri-archive-line',
    href: '/archive/1',
  },
  {
    name: 'Projects',
    iconClass: 'ri-apps-2-line',
    href: '/projects',
  },
  {
    name: 'Search',
    iconClass: 'ri-search-line',
    href: '/search',
  },
];

/**
 * Personal link address
 */
export const infoLinks = [
  // {
  //   icon: 'ri-telegram-fill',
  //   name: 'telegram',
  //   outlink: 'xxxxxxx',
  // },
  // {
  //   icon: 'ri-twitter-fill',
  //   name: 'twitter',
  //   outlink: 'xxxxxxx',
  // },
  // {
  //   icon: 'ri-instagram-fill',
  //   name: 'instagram',
  //   outlink: 'xxxxxxx',
  // },
  {
    icon: 'ri-github-fill',
    name: 'github',
    outlink: 'https://github.com/arias9306',
  },
  // {
  //   icon: 'ri-rss-fill',
  //   name: 'rss',
  //   outlink: 'https://astro-yi-nu.vercel.app/rss.xml',
  // },
];

export type Project = {
  name: string;
  description: string;
  repo: string;
  demo?: string;
  language: string;
  tech?: string[];
  image?: string;
  featured?: boolean;
};

/**
 * Projects Page
 * name {string} project name
 * description {string} short summary
 * repo {string} source code URL
 * demo {string} optional live demo URL
 * language {string} primary language (shown as a badge)
 * tech {string[]} optional list of technologies
 * image {string} optional screenshot placed in the public directory
 * featured {boolean} optional, reserved for highlighting
 */
export const projects: Project[] = [
  {
    name: 'schema-api',
    description:
      'A schema-driven REST API in Go. Define tables in a JSON schema and it creates an in-memory SQLite database, seeds it with sample data, and exposes CRUD endpoints with validation, pagination and sorting.',
    repo: 'https://github.com/arias9306/schema-api',
    language: 'Go',
    tech: ['Go', 'SQLite', 'REST'],
  },
  {
    name: 'angular-signal-forms',
    description:
      "Hands-on examples for learning Angular's Signal Forms API (v21+), covering form creation, field states, input types and multiple validation strategies.",
    repo: 'https://github.com/arias9306/angular-signal-forms',
    language: 'TypeScript',
    demo: 'https://angular-signal-forms.web.app/',
    tech: ['Angular', 'Signals', 'Forms'],
  },
];
