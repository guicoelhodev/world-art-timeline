<script lang="ts">
	import { T } from '@threlte/core';
	import type { Artwork } from '$lib/types/domain';
	import ArtworkFrame from '../artwork-frame/ArtworkFrame.svelte';

	let {
		artworks,
		position,
		rotation,
		availableWidth,
		focusedArtworkId,
		texturePriority = 1
	}: {
		artworks: Artwork[];
		position: [number, number, number];
		rotation: [number, number, number];
		availableWidth: number;
		focusedArtworkId: string | null;
		texturePriority?: number;
	} = $props();

	const gap = 0.75;
	const landscapeAspectRatio = 1.15;
	const landscapeWidthMultiplier = 1.5;
	let frameWidths = $derived(artworks.map(frameWidth));
	let totalWidth = $derived(
		frameWidths.reduce((total, width) => total + width, 0) +
			gap * Math.max(0, frameWidths.length - 1)
	);
	let wallScale = $derived(totalWidth > availableWidth ? availableWidth / totalWidth : 1);
	let framePositions = $derived.by(() => {
		let cursor = -totalWidth / 2;

		return frameWidths.map((width) => {
			const position = cursor + width / 2;
			cursor += width + gap;
			return position;
		});
	});

	function frameWidth(artwork: Artwork) {
		const maxWidth = 2.08;
		const maxHeight = 2.72;
		const width = artwork.dimensions?.width ?? 1;
		const height = artwork.dimensions?.height ?? 1;
		const aspect = width > 0 && height > 0 ? width / height : 1;
		let fittedWidth =
			aspect > landscapeAspectRatio ? maxWidth * landscapeWidthMultiplier : maxWidth;
		let fittedHeight = fittedWidth / aspect;

		if (fittedHeight > maxHeight) {
			fittedHeight = maxHeight;
			fittedWidth = fittedHeight * aspect;
		}

		return fittedWidth + 0.32;
	}
</script>

<T.Group {position} {rotation}>
	<T.Group scale={[wallScale, wallScale, 1]}>
		{#each artworks as artwork, index (artwork.id)}
			<ArtworkFrame
				{artwork}
				position={[framePositions[index], 0, 0.04]}
				focused={focusedArtworkId === artwork.id}
				{texturePriority}
			/>
		{/each}
	</T.Group>
</T.Group>
