import type { APIRoute, GetStaticPaths } from 'astro';
import { render } from 'astro:content';
import { renderOgPng } from '../../lib/ogImage';
import { formatDate } from '../../utils/formatDate';
import { site } from '../../consts';
import { dealLabel } from '../../utils/dealLabel';
import { getCollectionByName } from '../../utils/getCollectionByName';

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getCollectionByName('blog');
  return posts.map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { entry } = props as {
    entry: {
      data: {
        title: string;
        description?: string | null;
        date: Date;
        tags?: string[] | string | null;
        category?: string[] | string | null;
      };
    };
  };

  const { remarkPluginFrontmatter } = await render(entry as never);
  const readingMinutes = Math.ceil(remarkPluginFrontmatter?.readingTime?.minutes ?? 0);

  const png = await renderOgPng({
    title: entry.data.title,
    description: entry.data.description,
    category: dealLabel(entry.data.category)[0],
    tags: dealLabel(entry.data.tags),
    siteName: site.title,
    author: site.author,
    dateLabel: formatDate(entry.data.date),
    readingTimeLabel: readingMinutes ? `${readingMinutes} min read` : undefined,
  });

  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
