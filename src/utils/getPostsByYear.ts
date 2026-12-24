// post dates are UTC midnight, so read the year in UTC too
const getPostsByYear = (posts) => Object.groupBy(posts, (post: any) => post.data.date.getUTCFullYear());
export default getPostsByYear;
