# Home and Period Graph Refactor Plan

## Objective

Refactor the current home into the period-selection experience documented in
`/home/guicoelhodev/Downloads/art-timeline-codex-reference.zip`, then add a period page
containing an interactive Svelte Flow graph.

The intended navigation is:

```text
Home
  -> select a historical period
  -> explore that period's movement and artist graph
  -> select an artist
  -> open the artist's existing 3D room in a new tab
```

This work remains inside the 2D timeline phase. Do not change the 3D room beyond preserving its
existing URL contract.

## Confirmed Decisions

- Implement both the new home and the period graph in the same refactor.
- Use equivalent, historically representative period artworks with verified licenses instead of
  reproducing the exact background images from the mockup.
- Continue using the existing `TimelineArtist.thumbnailUrl` response for artist portraits.
- Use a horizontal scroll-snap carousel for the period home on mobile.
- Open artist rooms in a new tab, preserving `target="_blank"` behavior.
- Limit expanded artist cards to existing data: name, dates, movement, description, and portrait.
- Do not add nationality, roles, or another Wikidata/Wikipedia enrichment step in this refactor.
- Keep graph nodes fixed. Users may pan and zoom the canvas but may not drag, reconnect, create, or
  delete nodes and edges.
- Hover must never be required to navigate.

## Existing Contracts To Preserve

- The server returns normalized `TimelineData` from `src/lib/server/timeline.ts`.
- Periods contain movements, and movements contain artists.
- Artists already expose optional `description`, `thumbnailUrl`, and `sourceUrl` fields.
- Missing portraits must continue to use an initials fallback.
- Artist room URLs must keep the existing format:

```text
/room?author=ENGLISH_ARTIST_NAME&artist=WIKIDATA_ID
```

- Svelte components must not fetch Wikipedia, Wikimedia Commons, or Wikidata directly.
- Raw external API responses must not reach UI components.
- Keep Svelte Flow-specific types separate from `src/lib/types/timeline.ts`.

## Implementation Plan

### 1. Curate Period Artwork Assets

- Select one representative artwork for each existing period in `timelineSeed`.
- Prefer public-domain or clearly reusable Wikimedia Commons files.
- Verify and record the artwork title, creator, license, credit, source URL, and license URL.
- Download appropriately sized source files and create optimized local formats for the full-screen
  panels.
- Store the image assets under `src/lib/assets/periods/`.
- Add a typed visual map keyed by the existing period IDs, likely in
  `src/lib/data/period-visuals.ts`.
- Keep period artwork metadata separate from artist portrait data.
- Provide discreet image credits without visually competing with the period-selection interface.

### 2. Replace The Current Home

- Simplify `src/routes/+page.svelte` into the period-selection screen.
- Remove the current continuous timeline, period and movement selects, artist search, and artist
  count from the home.
- Render the five current periods from real project data rather than hardcoded mockup text.
- On desktop, fill one viewport with five equal vertical columns.
- Make each entire column a real link to `/periods/[periodId]`.
- Display the period name, date range, and a subtle `Explore` cue.
- Use a moderate dark overlay to unify the images and keep text readable.
- On pointer hover and keyboard focus, zoom only the internal image to approximately `1.045` and
  subtly reduce the overlay darkness.
- Use an `800ms` transition with an easing close to `cubic-bezier(0.22, 1, 0.36, 1)`.
- Do not resize a column or displace neighboring columns during interaction.
- Respect `prefers-reduced-motion`.
- On mobile, present one dominant panel at a time in a horizontal scroll-snap carousel that works
  with swipe and keyboard navigation.

### 3. Add The Period Route

- Create `src/routes/periods/[periodId]/+page.server.ts`.
- Validate the route ID against existing period data and return a SvelteKit `404` for unknown IDs.
- Reuse the existing server normalization and artist image response.
- Avoid client-side external API calls.
- If practical without broadening the refactor, load or return only the selected period rather than
  sending unused periods to this page.
- Create `src/routes/periods/[periodId]/+page.svelte` with a minimal header, a link back to the home,
  the period name, range, description, and the graph canvas.
- Give every period route a unique, descriptive page title.

### 4. Build The Svelte Flow Graph

- Import `@xyflow/svelte/dist/style.css` only where the graph needs it.
- Create a typed adapter that converts one normalized `TimelinePeriod` into Svelte Flow nodes and
  edges.
- Generate exactly one central movement node for each movement.
- Generate one artist node for each artist belonging to that movement.
- Generate exactly one edge from the movement to each of its artists.
- Never connect movement nodes to each other.
- Never connect artist nodes to each other.
- Never infer influence, collaboration, or proximity relationships.
- Use an explicit, deterministic layout. Arrange each movement and its artists inside an isolated
  region, then arrange those regions across the canvas without overlap.
- Use a stable explicit color for each movement. Apply it to the movement border, handles, edge,
  artist accent, legend, and minimap representation while keeping card interiors neutral.
- Use thin, smooth, non-animated edges.
- Add a subtle dotted background, movement legend, Svelte Flow controls, and minimap.
- Enable viewport pan, wheel/control zoom, and touch pinch zoom.
- Disable node dragging, connecting, selection editing, edge focus, and delete-key behavior.
- Keep node dimensions and handle positions predictable so initial rendering and hydration remain
  stable.

### 5. Implement Custom Nodes

- Create a compact `MovementNode.svelte` with movement name, color accent, and source handles.
- Create an `ArtistNode.svelte` containing a real anchor that opens the existing room URL in a new
  tab.
- Use `thumbnailUrl` directly for artist portraits and preserve the initials fallback.
- Show the artist's name in the collapsed state so navigation does not depend on hover.
- Expand the artist presentation on pointer hover and keyboard focus in approximately `240-320ms`.
- Keep the Svelte Flow node wrapper at a fixed size and render expanded content as an overlay so
  the graph does not recalculate or move edges.
- Preserve the same connection handle while the card is expanded.
- Give the expanded card enough stacking priority to appear above nearby nodes and edges.
- Show only currently available data: portrait, name, lifespan, movement, short description, and
  `Enter room ->`.
- Treat `Enter room ->` as a visual cue, not a separate required button.
- Reduce unrelated movement groups by only `10-15%` while an artist is highlighted.
- On touch devices, keep the direct artist-to-room action available without introducing an
  intermediate tap or modal.

### 6. Accessibility And Responsive Behavior

- Make keyboard focus produce the same essential visual information as pointer hover.
- Use semantic anchors for period and artist navigation.
- Keep visible focus indicators against dark and image-heavy backgrounds.
- Avoid duplicate tab stops from the Svelte Flow node wrapper and its internal artist link.
- Provide an accessible textual representation of movement-to-artist relationships for screen
  readers without cluttering the visual canvas.
- Make control labels understandable and ensure touch targets remain usable on small screens.
- Reserve dimensions for local period artwork and remote artist portraits to reduce layout shift.
- Use decorative alt handling for period backgrounds when the period link text already names the
  destination; expose artwork attribution separately.
- Ensure expanded cards have sufficient initial canvas padding and do not begin clipped by the
  viewport edges.

### 7. Documentation And Final Validation

- Update `opencode/docs/2d-timeline-planning.md` to describe the period-selection home and isolated
  movement graphs.
- Update `opencode/docs/2d-timeline-server-planning.md` because `/` will no longer be a continuous
  horizontal artist timeline.
- Keep final validation limited to the following commands:

```sh
pnpm exec tsc --noEmit
pnpm run build
```

## Likely Files

```text
src/routes/+page.svelte
src/routes/+page.server.ts
src/routes/periods/[periodId]/+page.svelte
src/routes/periods/[periodId]/+page.server.ts
src/lib/components/timeline/PeriodGraph.svelte
src/lib/components/timeline/MovementNode.svelte
src/lib/components/timeline/ArtistNode.svelte
src/lib/timeline/graph-layout.ts
src/lib/timeline/graph-data.ts
src/lib/timeline/graph-types.ts
src/lib/data/period-visuals.ts
src/lib/assets/periods/*
src/lib/server/timeline.ts
opencode/docs/2d-timeline-planning.md
opencode/docs/2d-timeline-server-planning.md
```

Keep the final structure minimal. Do not create every suggested file if a small, cohesive module is
clearer.

## Acceptance Criteria

- The desktop home displays all five periods across one viewport.
- Mobile uses a horizontal scroll-snap period carousel.
- Period names and ranges come from current project data.
- Period background artworks have verified source and license metadata.
- Period hover/focus finishes in `800ms`, zooms only the image, and does not resize columns.
- Selecting a period opens `/periods/[periodId]`.
- The period page renders one isolated movement component per movement.
- Every artist connects only to their own movement.
- No invented or cross-movement edges exist.
- Artist portraits use the existing `thumbnailUrl` response with an initials fallback.
- Artist hover/focus expands the presentation without reorganizing the graph.
- Selecting any artist card opens the existing room URL in a new tab.
- Pan, zoom, controls, and minimap work while graph nodes remain fixed.
- Reduced-motion and non-hover interactions remain usable.
- No Svelte component performs an external data request.
- TypeScript and the production build complete successfully.

## Prompt For The Next Agent

```text
Implement the home and period graph refactor described in HOME-REFACTOR-PLAN.md.

Start by reading:
- AGENTS.md
- HOME-REFACTOR-PLAN.md
- opencode/docs/plan.md
- opencode/docs/2d-timeline-planning.md
- opencode/docs/2d-timeline-server-planning.md
- the README and visual files inside /home/guicoelhodev/Downloads/art-timeline-codex-reference.zip

Inspect the current home, timeline types, timeline seed, server loader, and room URL contract before
editing. Use the already installed @xyflow/svelte package and follow the official Svelte 5/SvelteKit
documentation and repository Svelte tooling requirements.

Implement both parts in this refactor:
1. Replace `/` with the full-viewport period artwork selection experience.
2. Add `/periods/[periodId]` with an isolated movement-to-artist Svelte Flow graph.

Use equivalent historically representative Wikimedia Commons artworks for period backgrounds. Verify
their licenses and preserve title, creator, credit, source URL, and license URL. Store optimized local
assets in the project. Do not use the mockup screenshots as production assets.

Artist portraits must continue to come from the existing normalized `thumbnailUrl` response. Do not
add nationality, roles, new Wikidata enrichment, client-side API calls, or raw external responses in
UI components. Preserve portrait and metadata fallbacks.

The graph must contain exactly one movement node per movement, one artist node per artist, and one
edge from each movement to each of its artists. Do not create cross-movement, artist-to-artist, or
inferred relationships. Keep nodes fixed while allowing viewport pan and zoom. Include the subtle
dotted background, legend, controls, and minimap.

Artist cards must open `/room?author=ENGLISH_ARTIST_NAME&artist=WIKIDATA_ID` in a new tab. Hover and
keyboard focus may expand the card, but navigation must never require hover or an intermediate click.
Use fixed node wrapper dimensions so expansion does not reorganize the graph.

On desktop, show all periods as five equal columns in one viewport. On mobile, use a horizontal
scroll-snap carousel. Match the reference's calm dark museum direction, 800ms period image hover, and
240-320ms artist expansion. Respect reduced motion and preserve semantic links and visible focus.

Keep changes focused on this 2D refactor. Do not modify the 3D room implementation or add unrelated
features. Update the two affected planning documents when behavior changes. Keep file boundaries
minimal rather than creating abstractions speculatively.

At the end, run only:
- pnpm exec tsc --noEmit
- pnpm run build

Report the implemented flow, period artwork sources/licenses, affected files, and validation results.
```
