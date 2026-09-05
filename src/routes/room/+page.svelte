<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ArtistDescriptionOverlay from '$lib/components/artworks/artist-description-overlay/ArtistDescriptionOverlay.svelte';
	import ArtworkOverlay from '$lib/components/artworks/artwork-overlay/ArtworkOverlay.svelte';
	import ExhibitionScene from '$lib/components/exhibition/exhibition-scene/ExhibitionScene.svelte';
	import type { Artwork } from '$lib/types/domain';
	import type { RoomNavigationTarget } from '$lib/types/room-navigation';

	let { data }: import('./$types').PageProps = $props();
	let focusedArtwork = $state<Artwork | null>(null);
	let showArtistDescription = $state(false);

	const localized = (value: Partial<Record<'en', string>>) =>
		value[data.language] ?? value.en ?? '';

	function handleKeydown(event: KeyboardEvent) {
		if (event.key.toLowerCase() === 'c' && (focusedArtwork || showArtistDescription)) {
			event.preventDefault();
			focusedArtwork = null;
			showArtistDescription = false;
		}
	}

	function handleNavigate(target: RoomNavigationTarget) {
		focusedArtwork = null;

		if (target === 'description') {
			showArtistDescription = true;
			return;
		}

		showArtistDescription = false;

		if (target === 'artist' && data.periodId) {
			void goto(resolve('/periods/[periodId]', { periodId: data.periodId }));
			return;
		}

		void goto(resolve('/'));
	}

	function handleArtworkSelect(artwork: Artwork | null) {
		showArtistDescription = false;
		focusedArtwork = artwork;
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>{localized(data.artist.name)} Exhibition Room</title>
</svelte:head>

<main class="fixed inset-0 h-dvh overflow-hidden bg-stone-950 text-stone-50">
	<ExhibitionScene
		artist={data.artist}
		artworks={data.artworks}
		onSelect={handleArtworkSelect}
		onNavigate={handleNavigate}
	/>

	<section class="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
		<header class="flex items-start justify-between gap-4">
			<div class="max-w-3xl">
				<p class="text-xs font-semibold tracking-[0.32em] text-amber-300 uppercase">
					3D artist room
				</p>
				<h1
					class="mt-2 text-3xl font-semibold tracking-tight text-stone-50 drop-shadow md:text-5xl"
				>
					{localized(data.artist.name)}
				</h1>
				<p class="mt-3 max-w-xl text-sm leading-6 text-stone-200 drop-shadow md:text-base">
					{localized(data.artist.description)}
				</p>
			</div>
		</header>

		{#if data.artworks.length === 0}
			<section
				class="pointer-events-auto max-w-md rounded-2xl border border-amber-300/30 bg-black/55 p-5 text-stone-100 shadow-2xl backdrop-blur"
				role="status"
				aria-live="polite"
			>
				<h2 class="text-lg font-semibold text-amber-200">No artworks to display</h2>
				<p class="mt-2 text-sm leading-6 text-stone-200">
					A sala exibe obras de arte visuais com uma imagem reproduzível. Nenhuma obra elegivel foi
					encontrada.
				</p>
				<a
					class="mt-4 inline-flex text-sm font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
					href={data.artist.wikidataUrl}
					target="_blank"
					rel="external noopener noreferrer"
				>
					View artist on Wikidata
				</a>
			</section>
		{/if}

		<div
			class="desktop-controls max-w-sm rounded-2xl border border-white/10 bg-black/45 p-4 text-sm text-stone-200 backdrop-blur"
		>
			<p class="font-medium text-stone-50">Controls</p>
			<ul class="mt-1 space-y-0.5 text-stone-300">
				<li>
					<kbd class="text-stone-50">W A S D</kbd> or <kbd class="text-stone-50">Arrows</kbd> — walk
				</li>
				<li><kbd class="text-stone-50">Mouse</kbd> — look around</li>
				<li><kbd class="text-stone-50">Z</kbd> (hold) — zoom in</li>
				<li><kbd class="text-stone-50">Click</kbd> artwork — details</li>
				<li><kbd class="text-stone-50">C</kbd> — close details</li>
			</ul>
		</div>
	</section>

	<div
		class="pointer-events-none absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200/80 shadow-[0_0_16px_rgba(251,191,36,0.55)]"
	></div>
</main>

{#if focusedArtwork}
	<ArtworkOverlay
		artwork={focusedArtwork}
		language={data.language}
		artistName={localized(data.artist.name)}
		onClose={() => (focusedArtwork = null)}
	/>
{/if}

{#if showArtistDescription}
	<ArtistDescriptionOverlay
		artist={data.artist}
		language={data.language}
		onClose={() => (showArtistDescription = false)}
	/>
{/if}

<style>
	@media (any-pointer: coarse) {
		.desktop-controls {
			display: none;
		}
	}
</style>
