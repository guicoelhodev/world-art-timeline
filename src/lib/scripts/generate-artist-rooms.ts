import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { timelineSeed } from '../data/timeline-seed.ts';
import { refreshArtistRoom } from '../server/artist-room.ts';
import type { ArtistRoom } from '../types/domain.ts';

type ArtistRoomCatalog = Record<string, ArtistRoom>;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const outputPath = resolve(root, 'src/lib/data/generated/artist-rooms.json');
const temporaryPath = `${outputPath}.tmp`;
const requestedIds = new Set(process.argv.slice(2).filter((arg) => /^Q\d+$/.test(arg)));
const allArtists = [
	...new Map(
		timelineSeed
			.flatMap((period) => period.movements)
			.flatMap((movement) => movement.artists)
			.flatMap((artist) => (artist.wikidataId ? [[artist.wikidataId, artist] as const] : []))
	).values()
];
const artists = requestedIds.size
	? allArtists.filter((artist) => artist.wikidataId && requestedIds.has(artist.wikidataId))
	: allArtists;
const catalog = await readCatalog();
const startedAt = Date.now();
const failures: Array<{ name: string; wikidataId: string; error: string }> = [];

console.log(`Generating ${artists.length} artist rooms into ${outputPath}`);

for (const [index, artist] of artists.entries()) {
	const wikidataId = artist.wikidataId;
	if (!wikidataId) continue;

	const position = `[${index + 1}/${artists.length}]`;
	const artistStartedAt = Date.now();
	console.log(`${position} Loading ${artist.name} (${wikidataId})...`);

	try {
		const room = await refreshArtistRoom(artist.name, wikidataId);
		catalog[wikidataId] = room;
		await writeCatalog(catalog);
		console.log(
			`${position} Saved ${artist.name}: ${room.artworks.length} artworks in ${elapsed(artistStartedAt)}`
		);
	} catch (cause) {
		const error = errorMessage(cause);
		failures.push({ name: artist.name, wikidataId, error });
		console.error(`${position} Skipped ${artist.name}: ${error}`);
	}

	if (index < artists.length - 1) {
		await new Promise((resolveDelay) => setTimeout(resolveDelay, 350));
	}
}

console.log(
	`Finished in ${elapsed(startedAt)}: ${artists.length - failures.length} saved, ${failures.length} skipped.`
);

if (failures.length) {
	for (const failure of failures) {
		console.error(`- ${failure.name} (${failure.wikidataId}): ${failure.error}`);
	}
	process.exitCode = 1;
}

async function readCatalog(): Promise<ArtistRoomCatalog> {
	try {
		return JSON.parse(await readFile(outputPath, 'utf8')) as ArtistRoomCatalog;
	} catch (cause) {
		if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return {};
		throw cause;
	}
}

async function writeCatalog(value: ArtistRoomCatalog) {
	await mkdir(dirname(outputPath), { recursive: true });
	await writeFile(temporaryPath, `${JSON.stringify(value, null, '\t')}\n`, 'utf8');
	await rename(temporaryPath, outputPath);
}

function elapsed(started: number) {
	return `${((Date.now() - started) / 1000).toFixed(1)}s`;
}

function errorMessage(cause: unknown) {
	return cause instanceof Error ? cause.message : String(cause);
}
