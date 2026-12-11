<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import type { Artist, Artwork } from '$lib/types/domain';
	import type { RoomNavigationTarget } from '$lib/types/room-navigation';
	import { CameraInput } from '../camera-input/camera-input.svelte';
	import SceneStage from '../scene-stage/SceneStage.svelte';
	import TouchCameraControls from '../touch-camera-controls/TouchCameraControls.svelte';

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
	<Canvas dpr={[1, 1.5]} shadows={false}>
		<SceneStage {artist} {artworks} {onSelect} {onNavigate} {input} />
	</Canvas>
	<TouchCameraControls {input} />
</div>
