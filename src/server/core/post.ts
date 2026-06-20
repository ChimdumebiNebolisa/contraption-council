import { context, reddit, redis } from '@devvit/web/server';
import { CHALLENGE } from '../../shared/challenge';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: 'Contraption Council: Ravine Supply Run',
  });
};

const seededPostKey = () => {
  return `cc:${context.subredditName ?? 'unknown-subreddit'}:${CHALLENGE.id}:seed-post`;
};

export const ensureSeedPost = async () => {
  const key = seededPostKey();
  const claimed = await redis.set(key, 'creating', { nx: true });

  if (!claimed) {
    return null;
  }

  try {
    const post = await createPost();
    await redis.set(key, post.id);
    return post;
  } catch (error) {
    await redis.del(key);
    throw error;
  }
};
