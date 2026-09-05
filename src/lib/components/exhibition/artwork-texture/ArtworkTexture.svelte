<script lang="ts">
	import { T } from '@threlte/core';
	import { useTexture } from '@threlte/extras';
	import { untrack } from 'svelte';
	import { DoubleSide } from 'three';

	let {
		url,
		size
	}: {
		url: string;
		size: [number, number];
	} = $props();

	const texture = useTexture(untrack(() => url));
	const textureError = texture.error;
</script>

<T.Mesh position={[0, 0, 0.03]} userData={{ artworkImage: true }}>
	<T.PlaneGeometry args={size} />
	<T.MeshBasicMaterial
		map={$texture && !$textureError ? $texture : null}
		color={$texture && !$textureError ? '#ffffff' : '#d8d0c3'}
		side={DoubleSide}
		toneMapped={false}
	/>
</T.Mesh>
