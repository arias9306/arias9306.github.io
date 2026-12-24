/** Splits text around every case-insensitive match of query. Odd indexes are the matches. */
export const splitByMatch = (text: string, query: string): string[] =>
  text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
