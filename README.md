# World Art Timeline

[![World Art Timeline preview](./.github/art_timeline.jpg)](https://world-art-timeline.vercel.app)

<div align="center">

**Explore art history through an interactive timeline and immersive 3D exhibitions.**

<br />

[![Svelte 5](https://img.shields.io/badge/Svelte_5-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev/)
[![SvelteKit 2](https://img.shields.io/badge/SvelteKit_2-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev/docs/kit)
[![TypeScript 6](https://img.shields.io/badge/TypeScript_6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

<br />

| Historical range | Periods | Artists | Artworks |
| :--------------- | :------ | :------ | :------- |
| 500-1970         | 5       | 43      | 851      |

</div>

## About

World Art Timeline transforms centuries of art history into a visual journey. Choose a period, discover the relationships between movements and artists, and enter a navigable 3D gallery to experience individual artworks. [View Live Project](https://art.gscoelho.com)

## Features

- Five major periods, from Medieval Art to Modernism
- Interactive graphs connecting movements and artists
- Immersive artist galleries built in 3D
- Keyboard, mouse, and touch navigation
- Artwork context sourced from open cultural data

## Tech Stack

| Area       | Technologies                  |
| :--------- | :---------------------------- |
| Frontend   | SvelteKit, Svelte, TypeScript |
| 3D         | Three.js, Threlte             |
| Styling    | Tailwind CSS                  |
| Testing    | Vitest, Playwright            |
| Deployment | Vercel                        |

## Data Sources & Image Pipeline

All cultural metadata and artwork images are retrieved from **free, public Wikimedia endpoints** — **no API keys, paid plans, or external credentials are required**.

### Public Endpoints Used

| Source                                              | Endpoint                                                            | Purpose                                                                                                                                                     |
| :-------------------------------------------------- | :------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Wikidata](https://www.wikidata.org/)               | `query.wikidata.org/sparql`, `wikidata.org/wiki/Special:EntityData` | Artist profiles, artwork discovery (`P170`), types (`P31`), dates (`P571`), movements (`P135`), materials (`P186`), genres (`P136`), and locations (`P276`) |
| [Wikimedia Commons](https://commons.wikimedia.org/) | `commons.wikimedia.org/w/api.php`                                   | Primary high-resolution public-domain and CC-licensed artwork images (`P18`), dimensions, licenses, and credits                                             |
| [English Wikipedia](https://en.wikipedia.org/)      | `en.wikipedia.org/w/api.php`                                        | Artist and artwork introductory summaries (`extracts`), timeline thumbnails, and fallback artwork images (`pageimages` + `imageinfo`)                       |

### How Exhibition Rooms Are Built

1. **Pre-generated catalog with live fallback**: Curated artist galleries are pre-generated into `src/lib/data/generated/artist-rooms.json` via `pnpm run data:rooms:generate` so rooms load immediately without hitting external APIs on every visit. Direct `/room` links for artists outside the catalog fall back to server-side fetching with a 15-minute in-memory cache.
2. **Visual artwork filtering & ranking**: Works are discovered on Wikidata via `P170` (creator), filtered to visual artwork types (while excluding buildings, chapels, rooms, art periods, and other non-gallery items), and ranked by Wikidata sitelinks, medium preference (prioritizing 2D works for painters and sculptures for sculptors), and image quality heuristics. Duplicate images within the same gallery are automatically removed.
3. **Why Modernism uses an English Wikipedia image fallback**: Wikimedia Commons requires images to be in the public domain in **both** the United States and the artist's country of origin (generally life + 70 years in Europe). As a result, pre-20th-century masters and early modernists (such as Munch, Kandinsky, Schiele, and Juan Gris) have abundant public-domain museum scans on Commons, whereas later 20th-century masters (such as Pablo Picasso, Georges Braque, Salvador Dalí, René Magritte, and Joan Miró) have very few paintings linked via `P18` on Commons (mostly public sculptures or murals photographed under Freedom of Panorama). For these artists—and automatically whenever Commons returns fewer than 20 artworks—the pipeline also queries Wikidata artworks that have an English Wikipedia article and resolves their lead image from `en.wikipedia.org`. This includes both U.S. public-domain works (`PD-US`, pre-1931) and lower-resolution fair-use images hosted locally on English Wikipedia for educational context. Every artwork keeps its original license, credit, and source link visible in the exhibition detail panel.
4. **Per-artist customization**: Artist-specific rules in `src/lib/data/seed/artist-room-overrides.ts` allow customizing source priority (`commons` vs. `enwiki`), preferred or excluded artwork types, featured works, and exclusions for mismatched Commons photos (such as street copies or tourist snapshots).
