import { Hono, type Context } from 'hono';
import { ensureSeedPost } from '../core/post';

export const triggers = new Hono();

const seedPost = async (c: Context) => {
  try {
    const post = await ensureSeedPost();
    return c.json({ status: 'ok', postId: post?.id ?? null });
  } catch (error) {
    console.error(`Failed to seed Contraption Council post: ${error}`);
    return c.json({ status: 'error' }, 500);
  }
};

triggers.post('/on-app-install', seedPost);
triggers.post('/on-app-upgrade', seedPost);
