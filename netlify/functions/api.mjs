import { handle } from '../../lib/core.mjs';
import { blobStore } from '../../lib/blob-store.mjs';

export default async (req) => {
  const store = blobStore();
  const url = new URL(req.url);
  const body = ['POST', 'PUT'].includes(req.method) ? await req.text() : '';
  let r;
  try {
    r = await handle({ method: req.method, path: url.pathname.replace(/^\/api\//, ''),
      key: req.headers.get('x-admin-key'), body }, store);
  } catch (e) {
    console.error(e);
    r = { status: 500, body: { error: 'Server error. Please try again.' } };
  }
  return new Response(JSON.stringify(r.body), {
    status: r.status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
};

export const config = { path: '/api/*' };
