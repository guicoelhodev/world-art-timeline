<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import type { MeshBasicMaterial, Texture } from 'three';
	import { loadArtworkTexture } from './texture-queue';

	let {
		url,
		size,
		priority = 1,
		maxDimension = 512
	}: {
		url: string;
		size: [number, number];
		priority?: number;
		maxDimension?: number;
	} = $props();

	const { invalidate } = useThrelte();
	let material = $state<MeshBasicMaterial>();

	$effect(() => {
		if (!material) return;

		const targetMaterial = material;
		const controller = new AbortController();
		let ownedTexture: Texture | null = null;

		targetMaterial.map = null;
		targetMaterial.color.set('#d8d0c3');
		targetMaterial.needsUpdate = true;

		void loadArtworkTexture(url, {
			priority,
			maxDimension,
			signal: controller.signal
		}).then(
			(loadedTexture) => {
				if (controller.signal.aborted) {
					loadedTexture.dispose();
					return;
				}
				ownedTexture = loadedTexture;
				targetMaterial.map = loadedTexture;
				targetMaterial.color.set('#ffffff');
				targetMaterial.needsUpdate = true;
				invalidate();
			},
			() => {
				if (controller.signal.aborted) return;
				targetMaterial.map = null;
				targetMaterial.color.set('#d8d0c3');
				targetMaterial.needsUpdate = true;
				invalidate();
			}
		);

		return () => {
			controller.abort();
			if (ownedTexture) {
				targetMaterial.map = null;
				ownedTexture.dispose();
				ownedTexture = null;
			}
		};
	});
</script>

<T.Mesh position={[0, 0, 0.03]} userData={{ artworkImage: true }}>
	<T.PlaneGeometry args={size} />
	<T.MeshBasicMaterial bind:ref={material} color="#d8d0c3" toneMapped={false} />
</T.Mesh>
