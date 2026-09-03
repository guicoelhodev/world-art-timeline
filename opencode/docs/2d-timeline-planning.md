# 2D Timeline Planning

## Goal

Provide a calm, museum-like route from historical period selection to a visual graph of each
period's movements and artists, then directly to the selected artist's existing 3D room.

The 2D experience is intentionally split into two screens:

```text
Home period selection
  -> period movement graph
  -> existing artist room
```

## Implemented Scope

- Show the five curated periods on `/` using normalized project chronology and local licensed art.
- Show all five periods as equal full-height columns on desktop.
- Show one full-width, horizontal scroll-snap period panel at a time on mobile.
- Open `/periods/[periodId]` from the entire period panel.
- Render each selected period as a fixed Svelte Flow graph.
- Render exactly one central node per movement and one node per artist.
- Connect every artist only to the movement that contains that artist in normalized data.
- Open the existing room in a new tab from the whole artist node.
- Use the normalized `thumbnailUrl` for portraits and initials when it is absent.
- Show only existing artist fields: name, dates, movement, description, and portrait.

## Out Of Scope

- Runtime Wikipedia, Wikimedia Commons, or Wikidata calls from Svelte components.
- Nationality, roles, or new enrichment fields for artist cards.
- Inferred influence, collaboration, proximity, movement-to-movement, or artist-to-artist edges.
- Graph editing, node dragging, reconnection, creation, or deletion.
- Changes to the 3D room implementation.
- Infinite datasets, authentication, saved artists, comments, or social features.

## User Flow

1. The user opens `/` and sees the five periods.
2. The user selects a period by pointer, keyboard, or touch.
3. `/periods/[periodId]` presents isolated movement-and-artist groups.
4. The user pans or zooms the viewport while all graph nodes remain fixed.
5. The user selects an artist card without requiring hover or an intermediate dialog.
6. A new tab opens `/room?author=ENGLISH_ARTIST_NAME&artist=WIKIDATA_ID`.

## Data Contract

The UI consumes normalized `TimelinePeriod`, `TimelineMovement`, and `TimelineArtist` values from
`src/lib/types/timeline.ts`. Raw external responses never reach components.

Artist cards may use:

- `id`
- `name`
- `wikidataId`
- `birthYear`
- `deathYear`
- `description`
- `thumbnailUrl`
- `sourceUrl`
- `periodId`
- `movementId`

Period pages tolerate absent descriptions and portraits. Current curated artists have reviewed
Wikidata IDs so room links preserve both required query parameters.

## Home Guidelines

- Keep the first viewport focused only on selecting a historical period.
- Derive names and ranges from the current period seed, not duplicated UI text.
- Use local, crop-friendly representative artworks with source, creator, credit, license status,
  source URL, and license URL recorded in `src/lib/data/period-visuals.ts`.
- Keep a readable dark overlay and discreet artwork attribution.
- On hover or keyboard focus, zoom only the image to approximately `1.045` over `800ms`; never
  resize a period column.
- Respect `prefers-reduced-motion`.
- Use horizontal mandatory scroll snap, touch swipe, and arrow/Home/End keyboard controls on mobile.

## Graph Rules

- Create one isolated region per movement with a deterministic layout.
- Create one movement node for each movement and one artist node for each contained artist.
- Create one thin, non-animated smooth edge from the movement to each artist.
- Do not add any edge not explicitly represented by period containment.
- Keep movement colors stable within a graph and reuse them for borders, handles, edges, legend,
  artist accents, and minimap nodes.
- Allow viewport pan, wheel zoom, controls, and touch pinch zoom.
- Disable node dragging, connecting, selection editing, edge focus, and deletion.
- Keep custom node dimensions fixed so expanded artist content cannot reorganize the graph.
- Include a dotted background, movement legend, controls, minimap, and screen-reader text describing
  every movement-to-artist grouping.

## Artist Node Guidelines

- The collapsed state always includes the artist name and lifespan.
- The whole card is a semantic anchor and is the only tab stop for the graph node.
- Hover and keyboard focus reveal the same available details in approximately `280ms`.
- Expansion is an overlay inside a fixed XYFlow node wrapper.
- Touch selection opens the room directly; no first-tap modal or disclosure step is allowed.
- Highlighting may reduce unrelated groups only to `87%` opacity.

## Main Files

- `src/routes/+page.svelte`
- `src/routes/+page.server.ts`
- `src/routes/periods/[periodId]/+page.svelte`
- `src/routes/periods/[periodId]/+page.server.ts`
- `src/lib/components/timeline/PeriodGraph.svelte`
- `src/lib/components/timeline/MovementNode.svelte`
- `src/lib/components/timeline/ArtistNode.svelte`
- `src/lib/timeline/graph-data.ts`
- `src/lib/timeline/graph-types.ts`
- `src/lib/data/period-visuals.ts`
- `src/lib/server/timeline.ts`

## Acceptance Criteria

- Desktop displays all five periods in one viewport; mobile uses one-panel scroll snap.
- Period copy comes from current project data and every artwork has provenance metadata.
- Unknown period IDs return `404`.
- Every graph artist has exactly one edge to its own movement and no other graph edge exists.
- Nodes remain fixed while pan, zoom, controls, and minimap remain usable.
- Artist portraits use `thumbnailUrl` with initials fallback.
- Artist links open the existing room contract in a new tab.
- Navigation is usable without hover and with reduced motion.
- No Svelte component performs an external API request.
