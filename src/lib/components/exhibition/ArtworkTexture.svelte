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

	// This keeps the artwork in the WebGL scene. In particular, it avoids the CSS 3D
	// transform used by HTML overlays, which Safari on iOS can project differently
	// from the Three.js frame geometry.
	const texture = useTexture(untrack(() => url));
	const textureError = texture.error;
</script>

<T.Mesh position={[0, 0, 0.03]} userData={{ artworkImage: true }}>
	<T.PlaneGeometry args={size} />
	<T.MeshBasicMaterial
		map={$texture}
		color={$textureError ? '#d8d0c3' : '#ffffff'}
		side={DoubleSide}
		toneMapped={false}
	/>
</T.Mesh>
