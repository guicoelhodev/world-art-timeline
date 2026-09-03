<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import SceneStage from './SceneStage.svelte';
	import TouchCameraControls from './TouchCameraControls.svelte';
	import { CameraInput } from './camera-input.svelte';
	import type { Artist, Artwork } from '$lib/types/domain';
	import type { RoomNavigationTarget } from '$lib/types/room-navigation';

	let {
		artist,
		artworks,
		onSelect,
		onNavigate
	}: {
		artist: Artist;
		artworks: Artwork[];
		onSelect?: (artwork: Artwork | null) => void;
		onNavigate?: (target: RoomNavigationTarget) => void;
	} = $props();

	const input = new CameraInput();
	onDestroy(() => input.clear());
</script>

<div class="relative h-dvh w-screen touch-none" data-room-canvas tabindex="-1">
	<Canvas>
		<SceneStage {artist} {artworks} {onSelect} {onNavigate} {input} />
	</Canvas>
	<TouchCameraControls {input} />
</div>
