<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import { useTexture } from '@threlte/extras';
	import { untrack } from 'svelte';
	import { DoubleSide, type MeshBasicMaterial } from 'three';

	let {
		url,
		size
	}: {
		url: string;
		size: [number, number];
	} = $props();

	const texture = useTexture(untrack(() => url));
	const textureError = texture.error;
	const { invalidate } = useThrelte();
	let material = $state<MeshBasicMaterial>();

	$effect(() => {
		const loadedTexture = $texture;
		const loadError = $textureError;

		if (!material) return;

		material.map = loadedTexture && !loadError ? loadedTexture : null;
		material.color.set(loadedTexture && !loadError ? '#ffffff' : '#d8d0c3');
		material.needsUpdate = true;
		invalidate();
	});
</script>

<T.Mesh position={[0, 0, 0.03]} userData={{ artworkImage: true }}>
	<T.PlaneGeometry args={size} />
	<T.MeshBasicMaterial
		bind:ref={material}
		color="#d8d0c3"
		side={DoubleSide}
		toneMapped={false}
	/>
</T.Mesh>
