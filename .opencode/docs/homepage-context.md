# Homepage and 2D Timeline - Context for Agents

## User Flow

```text
Home period selection
  -> period movement graph
  -> artist 3D room
```

1. `/` displays the five curated historical periods.
2. Selecting a period opens `/periods/[periodId]`.
3. The period page displays fixed movement and artist groups in a Svelte Flow graph.
4. Selecting an artist opens `/room?author=ENGLISH_ARTIST_NAME&artist=WIKIDATA_ID` in a new tab.

## Homepage

- Desktop shows all five periods as equal full-height columns in one viewport.
- Mobile shows one full-width panel at a time with horizontal mandatory scroll snap.
- The entire period panel links to its period route and supports pointer, keyboard, and touch input.
- Period names and year ranges come from the curated timeline seed, not duplicated UI text.
- Background artworks are reviewed local assets under `src/lib/assets/periods/`.
- Artwork provenance, creator, credit, license status, source URL, and license URL are recorded in
  `src/lib/data/period-visuals.ts`.
- Images use a readable dark overlay and discreet attribution.
- Hover and keyboard focus zoom only the image to approximately `1.045` over `800ms`; columns do not
  resize.
- Mobile supports swipe and arrow/Home/End keyboard controls.
- Motion respects `prefers-reduced-motion`.

## Period Graph

- Each movement is an isolated region with a deterministic layout.
- Each movement has one central node and one node for every contained artist.
- Every artist has exactly one thin, non-animated smooth edge to its own movement.
- Period containment is the only source for edges. Do not infer influence, collaboration, chronology,
  proximity, cross-movement, or artist-to-artist relationships.
- Movement colors remain stable and are reused for nodes, edges, handles, legend, artist accents, and
  minimap nodes.
- Nodes remain fixed. Users can pan and zoom the viewport, use controls, and use pinch zoom.
- Node dragging, connecting, editing, deletion, and edge focus are disabled.
- The graph includes a dotted background, movement legend, controls, minimap, and screen-reader text
  describing each movement-to-artist group.

## Artist Nodes

- The collapsed state always displays the artist name and lifespan.
- The whole card is a semantic anchor and the graph node's only tab stop.
- Hover and keyboard focus reveal the same available details in approximately `280ms`.
- Expanded content is an overlay inside a fixed XYFlow node wrapper and does not reorganize the graph.
- Touch opens the room directly; there is no first-tap modal or disclosure step.
- Unrelated groups may be reduced only to `87%` opacity during highlighting.
- Portraits use normalized `thumbnailUrl` values and fall back to initials.
- Cards only display existing normalized fields: name, dates, movement, description, and portrait.

## Server Data Flow

### `/`

The home loader returns only `id`, `name`, `startYear`, and `endYear` from the curated
`timelineSeed`. It does not load artists or call Wikipedia.

### `/periods/[periodId]`

1. Validate `periodId` against the curated seed; unknown IDs return SvelteKit `404` before any
   external request.
2. Select only the requested period.
3. Batch its curated English Wikipedia titles.
4. Fetch intros, canonical URLs, and 160 px thumbnails server-side.
5. Normalize the result into one `TimelinePeriod`.
6. Cache the normalized period in memory for 30 minutes.

The existing full `loadTimeline` contract shares this normalization logic. A valid period fetches
only its artists unless a valid full-timeline cache already exists. Missing descriptions, portraits,
or canonical URLs do not prevent graph rendering. External request failures remain server failures;
components do not retry directly.

## Data Contract

The UI receives normalized `TimelinePeriod`, `TimelineMovement`, and `TimelineArtist` values from
`src/lib/types/timeline.ts`. Raw external responses never reach Svelte components.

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

The curated seed is the source of truth for periods, movements, artist membership, English names,
and reviewed Wikidata IDs. Wikipedia enrichment supplies optional presentation metadata only.

## External Data Rules

- Use the free MediaWiki API server-side only.
- Do not scrape HTML or use paid APIs.
- Batch titles and request small portrait thumbnails.
- Preserve canonical `sourceUrl` when available.
- Treat extracts and thumbnails as optional.
- Never expose raw API responses to Svelte components.
- Do not add nationality, roles, or automatic artist discovery without changing the data contract.
- Period backgrounds remain local and never trigger Wikimedia requests from the homepage.

## Room Navigation Contract

```text
/room?author=ENGLISH_ARTIST_NAME&artist=WIKIDATA_ID
```

Use the curated English `name` for `author` and reviewed `wikidataId` for `artist`. Encode both query
parameters and open the room in a new tab.

## Key Files

| File                                                            | Purpose                                 |
| --------------------------------------------------------------- | --------------------------------------- |
| `src/routes/+page.svelte`                                       | Period-selection homepage               |
| `src/routes/+page.server.ts`                                    | Local period summary loader             |
| `src/routes/periods/[periodId]/+page.svelte`                    | Selected period page                    |
| `src/routes/periods/[periodId]/+page.server.ts`                 | Validation and normalized period loader |
| `src/lib/components/timeline/period-graph/PeriodGraph.svelte`   | Fixed Svelte Flow graph                 |
| `src/lib/components/timeline/movement-node/MovementNode.svelte` | Movement node                           |
| `src/lib/components/timeline/artist-node/ArtistNode.svelte`     | Artist card and room link               |
| `src/lib/timeline/graph-data.ts`                                | Deterministic nodes and edges           |
| `src/lib/timeline/graph-types.ts`                               | Graph-specific types                    |
| `src/lib/data/period-visuals.ts`                                | Local artwork assets and provenance     |
| `src/lib/server/timeline.ts`                                    | Enrichment, normalization, and caching  |
| `src/lib/types/timeline.ts`                                     | Normalized timeline contracts           |

## Constraints to Preserve

- The first homepage viewport remains focused on historical period selection.
- Unknown period IDs return `404`.
- Every graph artist has exactly one edge to its containing movement and no other graph edges exist.
- Navigation works without hover and with reduced motion enabled.
- No Svelte component performs external API requests.
- No database, authentication, persistent cache, generated timeline JSON, or custom API backend.
- The 3D room implementation is independent; this flow only relies on its query-string contract.
