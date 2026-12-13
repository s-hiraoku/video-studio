import { dirname } from 'node:path';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as delay } from 'node:timers/promises';

const [action, endpoint, filename] = process.argv.slice(2);
if (!['submit', 'resume'].includes(action) || !endpoint || !filename) {
  throw new Error('Usage: node --env-file-if-exists=.env fal.mjs submit OWNER/MODEL input.json | resume OWNER/MODEL/requests/REQUEST_ID output.mp4');
}
const key = process.env.FAL_KEY;
if (!key) throw new Error('Set FAL_KEY in your terminal or local .env file.');

async function queue(path, options = {}) {
  const response = await fetch(new URL(path, 'https://queue.fal.run'), {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
    headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error('fal queue returned HTTP ' + response.status);
  return response.json();
}

if (action === 'submit') {
  if (!/^[\w-]+(?:\/[\w-]+)+$/.test(endpoint)) throw new Error('Invalid model endpoint.');
  const input = JSON.parse(await readFile(filename, 'utf8'));
  const job = await queue('/' + endpoint, { method: 'POST', body: JSON.stringify(input) });
  const root = '/' + endpoint.split('/').slice(0, 2).join('/');
  console.log('Submitted:', job.request_id);
  console.log('Resume with:', root.slice(1) + '/requests/' + job.request_id);
} else {
  if (!/^[\w-]+\/[\w-]+\/requests\/[\w-]+$/.test(endpoint)) {
    throw new Error('Use the resume path printed by submit.');
  }
  for (let attempt = 0; attempt < 120; attempt++) {
    const { status } = await queue('/' + endpoint + '/status');
    if (status === 'COMPLETED') {
      const { video } = await queue('/' + endpoint);
      const url = new URL(video?.url);
      if (url.protocol !== 'https:') throw new Error('Expected an HTTPS video download.');
      const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (!response.ok || !response.body) throw new Error('Download failed: HTTP ' + response.status);
      const partial = filename + '.' + process.pid + '.part';
      await mkdir(dirname(filename), { recursive: true });
      try {
        await pipeline(Readable.fromWeb(response.body), createWriteStream(partial, { flags: 'wx' }));
        await rename(partial, filename);
      } finally {
        await rm(partial, { force: true });
      }
      console.log('Saved:', filename);
      break;
    }
    if (!['IN_QUEUE', 'IN_PROGRESS'].includes(status)) throw new Error('Unexpected queue status: ' + status);
    if (attempt === 119) throw new Error('Still processing. Run resume again with the same path.');
    await delay(5_000);
  }
}
