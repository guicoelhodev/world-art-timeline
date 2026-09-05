<script lang="ts">
	import { T } from '@threlte/core';
	import type { Artwork } from '$lib/types/domain';
	import ArtworkTexture from '../artwork-texture/ArtworkTexture.svelte';

	let {
		artwork,
		position,
		focused,
		maxWidth = 2.08,
		maxHeight = 2.72,
		onSelect
	}: {
		artwork: Artwork;
		position: [number, number, number];
		focused: boolean;
		maxWidth?: number;
		maxHeight?: number;
		onSelect?: (artwork: Artwork) => void;
	} = $props();

	let hover = $state(false);
	let active = $derived(hover || focused);
	let imageUrl = $derived(artwork.image?.thumbnailUrl ?? artwork.image?.url);
	let imageSize = $derived.by(() =>
		fitImage(artwork.dimensions?.width, artwork.dimensions?.height)
	);
	let frameSize = $derived<[number, number]>([imageSize[0] + 0.32, imageSize[1] + 0.38]);
	const landscapeAspectRatio = 1.15;
	const landscapeWidthMultiplier = 1.5;

	function fitImage(width = 1, height = 1): [number, number] {
		const aspect = width > 0 && height > 0 ? width / height : 1;
		let fittedWidth =
			aspect > landscapeAspectRatio ? maxWidth * landscapeWidthMultiplier : maxWidth;
		let fittedHeight = fittedWidth / aspect;

		if (fittedHeight > maxHeight) {
			fittedHeight = maxHeight;
			fittedWidth = fittedHeight * aspect;
		}

		return [fittedWidth, fittedHeight];
	}
</script>

<T.Group
	{position}
	userData={{ artworkId: artwork.id }}
	onclick={(e: { stopPropagation: () => void }) => {
		e.stopPropagation();
		onSelect?.(artwork);
	}}
	onpointerenter={() => (hover = true)}
	onpointerleave={() => (hover = false)}
>
	<T.Mesh position={[0, 0, -0.035]}>
		<T.BoxGeometry args={[frameSize[0], frameSize[1], 0.08]} />
		<T.MeshStandardMaterial color={active ? '#c58b2d' : '#2b2118'} roughness={0.65} />
	</T.Mesh>

	{#if imageUrl}
		{#key imageUrl}
			<ArtworkTexture url={imageUrl} size={imageSize} />
		{/key}
	{:else}
		<T.Mesh position={[0, 0, 0.03]} userData={{ artworkId: artwork.id }}>
			<T.PlaneGeometry args={imageSize} />
			<T.MeshBasicMaterial color="#d8d0c3" />
		</T.Mesh>
	{/if}
</T.Group>
