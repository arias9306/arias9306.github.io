import { getCollection } from 'astro:content';

// The only place that hides drafts in production: always read posts through it.
export const getCollectionByName = (name: 'blog') =>
  getCollection(name, ({ data }) => !import.meta.env.PROD || !data.draft);
