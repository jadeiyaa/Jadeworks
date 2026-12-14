// Optional maintenance command. Browsers use the saved files directly.
import { writeFile } from 'node:fs/promises';

const games = new Map([
  [3261058889, 'rex'],
  [3666294218, 'oaklands'],
  [5361032378, 'sols-rng'],
  [5758056724, 'geo-rng'],
  [7311580939, 'block-mayhem-x']
]);

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('Roblox request failed with status ' + response.status);
  return response;
}

const endpoint = new URL('https://thumbnails.roblox.com/v1/games/icons');
endpoint.search = new URLSearchParams({
  universeIds: [...games.keys()].join(','),
  size: '512x512',
  format: 'Png',
  isCircular: 'false',
  returnPolicy: 'PlaceHolder'
});

const { data } = await (await download(endpoint)).json();
const icons = await Promise.all([...games].map(async ([id, name]) => {
  const item = data.find(entry => entry.targetId === id);
  if (item?.state !== 'Completed') throw new Error('Icon unavailable for ' + name);
  const url = new URL(item.imageUrl);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.rbxcdn.com')) {
    throw new Error('Unexpected icon URL for ' + name);
  }
  const bytes = Buffer.from(await (await download(url)).arrayBuffer());
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
      bytes.readUInt32BE(16) !== 512 || bytes.readUInt32BE(20) !== 512) {
    throw new Error('Expected a square PNG for ' + name);
  }
  return { name, bytes };
}));

// Validate the whole set before replacing any files.
for (const { name, bytes } of icons) {
  await writeFile(new URL('./assets/games/' + name + '.png', import.meta.url), bytes);
  console.log('updated', name);
}
