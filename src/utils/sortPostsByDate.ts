export const sortPostsByDate = (posts) => [...posts].sort((a, b) => b.data.date - a.data.date);
