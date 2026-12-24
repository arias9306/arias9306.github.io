import { dealLabel } from './dealLabel';

const getCountByCategory = (posts) => {
  const result: Record<string, number> = {};
  for (const category of posts.flatMap((post) => dealLabel(post.data.category)).filter(Boolean)) {
    result[category] = (result[category] ?? 0) + 1;
  }
  // keep "uncategorized" at the end of the list
  const { uncategorized, ...rest } = result;
  return uncategorized ? { ...rest, uncategorized } : rest;
};

export default getCountByCategory;
