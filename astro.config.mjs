import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import solid from '@astrojs/solid-js';
import tailwindcss from '@tailwindcss/vite';
import { pluginCollapsibleSections } from '@expressive-code/plugin-collapsible-sections';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import expressiveCode from 'astro-expressive-code';
import { defineConfig } from 'astro/config';
import remarkDirective from 'remark-directive';
import { SKIP, visit } from 'unist-util-visit';
import { remarkAsides } from './src/remarkPlugin/remark-asides.js';
import { remarkModifiedTime } from './src/remarkPlugin/remark-modified-time.mjs';
import { resetRemark } from './src/remarkPlugin/reset-remark.js';
import { remarkGithubCard } from './src/remarkPlugin/remark-github-card.js';

function customRehypeLazyLoadImage() {
  return function (tree) {
    visit(tree, function (node) {
      if (node.tagName === 'img') {
        node.properties.loading = 'lazy';
      }
    });
  };
}

// A full-width table cannot scroll by itself, so its wrapper does.
function rehypeWrapTables() {
  return function (tree) {
    visit(tree, { tagName: 'table' }, function (node, index, parent) {
      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-wrapper'] },
        children: [node],
      };
      return SKIP;
    });
  };
}

export default defineConfig({
  site: 'https://arias9306.github.io/',
  compressHTML: true,
  redirects: { '/archive': '/archive/1' },
  integrations: [
    // /blog/1/ repeats the home page
    sitemap({ filter: (page) => !page.endsWith('/blog/1/') }),
    solid(),
    expressiveCode({
      plugins: [pluginLineNumbers(), pluginCollapsibleSections()],
      themes: ['github-dark', 'github-light'],
      styleOverrides: {
        codeFontFamily: 'jetbrains-mono, monospace',
        uiFontFamily: 'jetbrains-mono, monospace',
      },
      themeCssSelector: (theme) => `[data-theme="${theme.type}"]`,
    }),
    mdx(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkModifiedTime, resetRemark, remarkDirective, remarkAsides({}), remarkGithubCard()],
      rehypePlugins: [customRehypeLazyLoadImage, rehypeWrapTables],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: true,
    },
  },
});
