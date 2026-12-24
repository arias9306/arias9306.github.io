import rss from '@astrojs/rss';
import { site } from '../consts';
import { getCollectionByName } from '../utils/getCollectionByName';
import { sortPostsByDate } from '../utils/sortPostsByDate';

export async function GET() {
  const posts = sortPostsByDate(await getCollectionByName('blog'));
  return rss({
    title: site.title,
    description: site.description,
    site: site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description
        ? post.data.description
        : post.body.substring(0, 140).replace(/#/gi, '') + '...',
      link: `/blog/${post.id}/`,
    })),
  });
}
