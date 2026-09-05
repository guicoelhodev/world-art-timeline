<script lang="ts">
	import type { Artist, SupportedLanguage } from '$lib/types/domain';

	let {
		artist,
		language,
		onClose
	}: {
		artist: Artist;
		language: SupportedLanguage;
		onClose?: () => void;
	} = $props();

	const localized = (value: Partial<Record<SupportedLanguage, string>>) =>
		value[language] ?? value.en ?? '';

	let name = $derived(localized(artist.name));
	let description = $derived(
		artist.extract || localized(artist.description) || 'No biography available.'
	);
	let portraitUrl = $derived(artist.image?.thumbnailUrl ?? artist.image?.url);
	let scrollContainer = $state<HTMLDivElement>();

	function handleWheel(event: WheelEvent) {
		if (!scrollContainer) return;

		scrollContainer.scrollTop += event.deltaY;
		event.preventDefault();
	}

	function captureScrollContainer(element: HTMLDivElement) {
		scrollContainer = element;

		return () => {
			if (scrollContainer === element) scrollContainer = undefined;
		};
	}
</script>

<svelte:window onwheel={handleWheel} />

<aside
	class="fixed top-0 right-0 z-40 flex h-dvh w-full flex-col border-l border-stone-700 bg-stone-800/80 shadow-xl backdrop-blur-md sm:w-96 md:w-[28rem]"
	aria-labelledby="artist-description-title"
	data-no-room-raycast
>
	<header
		class="sticky top-0 z-10 border-b border-stone-700/50 bg-stone-800/90 px-5 pt-5 pb-4 backdrop-blur-md"
	>
		<div class="flex items-start justify-between gap-3">
			<span
				class="inline-block rounded-full border border-amber-500/40 px-2.5 py-0.5 text-xs font-medium tracking-[0.22em] text-amber-300 uppercase"
			>
				Artist description
			</span>

			{#if onClose}
				<button
					class="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full text-stone-200 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
					type="button"
					aria-label="Close artist description"
					data-no-room-raycast
					onclick={onClose}
				>
					<span class="icon-[lucide--x] size-5" aria-hidden="true"></span>
				</button>
			{/if}
		</div>

		<h2
			id="artist-description-title"
			class="mt-2.5 text-2xl leading-tight font-semibold text-stone-50"
		>
			{name}
		</h2>
	</header>

	<div
		class="flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 pb-6"
		{@attach captureScrollContainer}
	>
		{#if portraitUrl}
			<img
				class="mt-5 aspect-[4/3] w-full rounded-lg object-cover object-top"
				src={portraitUrl}
				alt={`Portrait of ${name}`}
				width="400"
				height="300"
			/>
		{/if}

		<p class="mt-5 leading-7 text-stone-200">{description}</p>
	</div>
</aside>
