import { dealLabel } from './dealLabel';

const getUniqueCategory = (posts): string[] => [
  ...new Set<string>(posts.flatMap((post) => dealLabel(post.data.category)).filter(Boolean)),
];

export default getUniqueCategory;
