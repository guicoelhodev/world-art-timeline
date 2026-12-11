<script module lang="ts">
	import { BoxGeometry, MeshLambertMaterial } from 'three';

	const sharedFrameGeometry = new BoxGeometry(1, 1, 1);
	const defaultFrameMaterial = new MeshLambertMaterial({ color: '#2b2118' });
	const focusedFrameMaterial = new MeshLambertMaterial({ color: '#c58b2d' });
</script>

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
		texturePriority = 1,
		maxTextureSize = 512
	}: {
		artwork: Artwork;
		position: [number, number, number];
		focused: boolean;
		maxWidth?: number;
		maxHeight?: number;
		texturePriority?: number;
		maxTextureSize?: number;
	} = $props();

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

<T.Group {position} userData={{ artworkId: artwork.id }}>
	<T.Mesh
		position={[0, 0, -0.035]}
		scale={[frameSize[0], frameSize[1], 0.08]}
		userData={{ artworkId: artwork.id, raycastTarget: true }}
	>
		<T is={sharedFrameGeometry} dispose={false} />
		<T is={focused ? focusedFrameMaterial : defaultFrameMaterial} dispose={false} />
	</T.Mesh>

	{#if imageUrl}
		{#key imageUrl}
			<ArtworkTexture
				url={imageUrl}
				size={imageSize}
				priority={texturePriority}
				maxDimension={maxTextureSize}
			/>
		{/key}
	{:else}
		<T.Mesh position={[0, 0, 0.03]} userData={{ artworkId: artwork.id }}>
			<T.PlaneGeometry args={imageSize} />
			<T.MeshBasicMaterial color="#d8d0c3" />
		</T.Mesh>
	{/if}
</T.Group>
