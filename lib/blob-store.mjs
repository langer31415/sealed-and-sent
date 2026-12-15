// The production store: Netlify Blobs, in the shape lib/core.mjs expects.
import { getStore } from '@netlify/blobs';

export function blobStore() {
  const blobs = getStore({ name: 'sealed-and-sent', consistency: 'strong' });
  return {
    get: (k) => blobs.get(k, { type: 'json' }),
    set: (k, v) => blobs.setJSON(k, v),
    del: (k) => blobs.delete(k),
    list: async (prefix) => (await blobs.list({ prefix })).blobs.map((b) => b.key),
  };
}