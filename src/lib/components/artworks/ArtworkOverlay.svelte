<script lang="ts">
	import type { Artwork, SupportedLanguage } from '$lib/types/domain';

	let {
		artwork,
		language,
		artistName,
		onClose
	}: {
		artwork: Artwork;
		language: SupportedLanguage;
		artistName: string;
		onClose?: () => void;
	} = $props();

	const localized = (value: Partial<Record<SupportedLanguage, string>>) =>
		value[language] ?? value.en ?? '';

	let movement = $derived(localized(artwork.movement ?? {}));
	let medium = $derived(localized(artwork.medium ?? {}));
	let genre = $derived(localized(artwork.genre ?? {}));
	let location = $derived(localized(artwork.location ?? {}));
	let dimensions = $derived(
		artwork.dimensions?.width && artwork.dimensions?.height
			? `${artwork.dimensions.width} × ${artwork.dimensions.height} px`
			: undefined
	);

	let description = $derived(
		artwork.extract || localized(artwork.description) || 'No description available.'
	);

	let metaLine = $derived(
		[artistName, artwork.year?.toString(), medium, genre, location].filter(Boolean).join(' · ')
	);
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

<div
	class="fixed right-0 top-0 z-40 flex h-dvh w-full flex-col border-l border-stone-700 bg-stone-800/80 shadow-xl backdrop-blur-md sm:w-96 md:w-[28rem]"
	data-no-room-raycast
>
	<div
		class="sticky top-0 z-10 border-b border-stone-700/50 bg-stone-800/90 px-5 pb-3 pt-5 backdrop-blur-md"
	>
		<div class="flex items-start justify-between gap-3">
			{#if movement}
				<span
					class="inline-block rounded-full border border-amber-500/40 px-2.5 py-0.5 text-xs font-medium uppercase tracking-[0.22em] text-amber-300"
				>
					{movement}
				</span>
			{/if}

			{#if onClose}
				<button
					class="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full text-stone-200 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
					type="button"
					aria-label="Close artwork details"
					data-no-room-raycast
					onclick={onClose}
				>
					<span class="icon-[lucide--x] size-5" aria-hidden="true"></span>
				</button>
			{/if}
		</div>

		<h2 class="mt-2.5 text-2xl font-semibold leading-tight text-stone-50">
			{localized(artwork.title)}
		</h2>

		{#if metaLine}
			<p class="mt-1.5 text-sm leading-relaxed text-stone-400">{metaLine}</p>
		{/if}
	</div>

	<div
		class="flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5"
		{@attach captureScrollContainer}
	>
		<div class="mt-4 leading-7 text-stone-200">{description}</div>

		<dl class="mt-5 space-y-3 pb-5 text-sm text-stone-300">
			{#if dimensions}
				<div>
					<dt class="font-medium text-stone-100">Image dimensions</dt>
					<dd>{dimensions}</dd>
				</div>
			{/if}
			{#if artwork.license}
				<div>
					<dt class="font-medium text-stone-100">License</dt>
					<dd>{artwork.license}</dd>
				</div>
			{/if}
			{#if artwork.credit}
				<div>
					<dt class="font-medium text-stone-100">Credit</dt>
					<dd class="break-words">{artwork.credit}</dd>
				</div>
			{/if}
		</dl>
	</div>
</div>
