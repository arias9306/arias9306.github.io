import { execFileSync } from 'node:child_process';
import getReadingTime from 'reading-time';
import { toString } from 'mdast-util-to-string';
import { formatDate } from '../utils/formatDate.ts';

export function remarkModifiedTime() {
  return function (tree, file) {
    // Last commit date: file dates are reset on every CI checkout. Empty for posts not committed yet.
    const lastCommit = execFileSync('git', ['log', '-1', '--format=%cI', '--', file.history[0]], { encoding: 'utf8' });
    file.data.astro.frontmatter.lastModified = formatDate(lastCommit.trim());
    file.data.astro.frontmatter.readingTime = getReadingTime(
      toString(tree, { includeHtml: false }), // the inline SVG diagrams are not text to read
    );
  };
}
