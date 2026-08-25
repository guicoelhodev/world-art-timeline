<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import SceneStage from './SceneStage.svelte';
	import TouchCameraControls from './TouchCameraControls.svelte';
	import { CameraInput } from './camera-input.svelte';
	import type { Artist, Artwork } from '$lib/types/domain';

	let {
		artist,
		artworks,
		onSelect
	}: {
		artist: Artist;
		artworks: Artwork[];
		onSelect?: (artwork: Artwork | null) => void;
	} = $props();

	const input = new CameraInput();
	onDestroy(() => input.clear());
</script>

<div class="relative h-dvh w-screen touch-none" data-room-canvas tabindex="-1">
	<Canvas>
		<SceneStage {artist} {artworks} {onSelect} {input} />
	</Canvas>
	<TouchCameraControls {input} />
</div>
