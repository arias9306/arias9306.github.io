import { dealLabel } from './dealLabel';

const getUniqueTags = (posts): string[] => [
  ...new Set<string>(posts.flatMap((post) => dealLabel(post.data.tags)).filter(Boolean)),
];

export default getUniqueTags;
