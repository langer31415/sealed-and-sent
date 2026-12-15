// Erases events past their retention period once a day, as the privacy notice promises.
import { purgeExpired } from '../../lib/core.mjs';
import { blobStore } from '../../lib/blob-store.mjs';

export default async () => {
  console.log('Expired events erased:', await purgeExpired(blobStore()));
};

export const config = { schedule: '@daily' };