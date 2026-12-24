# Arias Dev Notes

Source of [arias9306.github.io](https://arias9306.github.io), my blog about web development. Built with [Astro](https://astro.build) and based on the [astro-yi](https://github.com/cirry/astro-yi) theme.

## Development

Requires Node 24 and pnpm.

| Command        | What it does                      |
| -------------- | --------------------------------- |
| `pnpm install` | Install the dependencies          |
| `pnpm dev`     | Start the dev server, with drafts |
| `pnpm build`   | Build the site to `dist/`         |
| `pnpm preview` | Serve the built site              |
| `pnpm test`    | Run the tests                     |
| `pnpm format`  | Format the code                   |

## Writing a post

Add a Markdown file to `src/content/blog/`. The file name is the URL. The available fields are in `src/content.config.ts`; `title` and `date` are required. Posts with `draft: true` are not published.

Site settings, navigation and projects are in `src/consts.ts`.

## Deployment

Pushing to `main` builds the site and deploys it to GitHub Pages.
