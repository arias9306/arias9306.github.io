export const orderBySticky = (posts) =>
  [...posts].sort((a, b) => (b.data.sticky || 0) - (a.data.sticky || 0) || b.data.date - a.data.date);
