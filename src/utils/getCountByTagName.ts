import { dealLabel } from './dealLabel';

const getCountByTagName = (posts) => {
  const result: Record<string, number> = {};
  for (const tag of posts.flatMap((post) => dealLabel(post.data.tags)).filter(Boolean)) {
    result[tag] = (result[tag] ?? 0) + 1;
  }
  return result;
};

export default getCountByTagName;
