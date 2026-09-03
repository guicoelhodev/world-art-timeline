# 2D Timeline Server-Side Planning

## Goal

Support the period-selection home and the dynamic period graph route while keeping all external
artist enrichment on the server and all UI data normalized.

## Current Routes

### `/`

The home loader returns only the fields needed to select a period:

- `id`
- `name`
- `startYear`
- `endYear`

These values come from the curated `timelineSeed`. The home does not load artists or call Wikipedia,
because portraits and descriptions are not displayed there.

### `/periods/[periodId]`

The period loader validates `periodId` against the curated seed before enrichment. Unknown IDs return
a SvelteKit `404` and do not trigger an external request.

For a valid ID, the server:

1. Selects only the requested period.
2. Batches that period's curated English Wikipedia titles.
3. Fetches intros, canonical URLs, and 160 px page thumbnails server-side.
4. Normalizes the response into one `TimelinePeriod`.
5. Caches the normalized period in memory for 30 minutes.
6. Returns no raw MediaWiki response fields to the page.

The existing full `loadTimeline` contract remains available and shares the same normalization logic.

## Room Navigation Contract

Artist nodes open the existing route in a new tab:

```txt
/room?author=ENGLISH_ARTIST_NAME&artist=WIKIDATA_ID
```

The curated English `name` is used for `author` and the reviewed `wikidataId` is used for `artist`.
The 3D room loader and scene are unchanged by this refactor.

## Data Strategy

The curated seed remains the source of truth for period, movement, and membership relationships.
Wikipedia enrichment supplies only optional presentation metadata for known artists.

```ts
type TimelineArtist = {
	id: string;
	name: string;
	wikidataId?: string;
	birthYear?: number;
	deathYear?: number;
	periodId: string;
	movementId: string;
	description?: string;
	thumbnailUrl?: string;
	sourceUrl?: string;
};
```

Movement membership from the seed is the only source used to create graph edges. The server does not
infer influence, collaboration, chronology, proximity, or cross-movement relationships.

## External Data Rules

- Use the free MediaWiki API server-side only.
- Do not scrape HTML or use paid APIs.
- Batch titles and request small portrait thumbnails.
- Keep curated IDs and English artist names stable.
- Preserve canonical `sourceUrl` when available.
- Treat extracts and thumbnails as optional.
- Never expose raw API response objects to Svelte components.
- Do not add nationality, roles, or a new enrichment request for this graph refactor.

## Period Artwork Assets

Period backgrounds are independent from artist portrait enrichment. They are reviewed, local files
under `src/lib/assets/periods/`, with provenance and public-domain status recorded in
`src/lib/data/period-visuals.ts`. No Wikimedia image request is made when a visitor opens the home.

## Loading And Failure Behavior

- Home loading is local and bounded to five summary objects.
- Valid period loading fetches only artists in the selected period unless a valid full-timeline cache
  already exists.
- Repeated valid period requests use a 30-minute in-memory cache.
- Missing portraits, descriptions, or canonical URLs do not prevent graph rendering.
- External request failures remain server failures; components do not retry against Wikipedia.
- Unknown route IDs produce `404`, not an empty graph.

## Out Of Scope

- Generated timeline JSON or a persistent data cache.
- Client-side Wikipedia, Wikimedia Commons, or Wikidata calls.
- A database, custom API backend, or authentication.
- Automatic artist discovery.
- Changes to room data loading or the Threlte scene.
- Graph relationship inference or persistence.

## Acceptance Criteria

- `/` loads period summaries locally without artist enrichment.
- `/periods/[periodId]` returns one normalized period and rejects unknown IDs with `404`.
- Existing `thumbnailUrl`, description, source URL, and initials fallback behavior is preserved.
- The room URL includes encoded English artist name and Wikidata ID.
- Components receive normalized values only and make no external API calls.
- The 3D room implementation remains unchanged.
