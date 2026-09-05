<script lang="ts">
	import { onDestroy } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import {
		cameraInputOrigins,
		type CameraInputController,
		type CameraInputOrigin
	} from '../camera-input/camera-input.svelte';
	import Trackpad, { type TrackpadValue } from '../trackpad/Trackpad.svelte';

	interface PointerPress {
		button: HTMLButtonElement;
		origin: CameraInputOrigin;
	}

	interface KeyboardPress {
		origin: CameraInputOrigin;
	}

	let { input }: { input: CameraInputController } = $props();

	const activePointers = new SvelteMap<number, PointerPress>();
	const activeKeyboard = new SvelteMap<HTMLButtonElement, SvelteMap<string, KeyboardPress>>();

	function activationKey(key: string): 'enter' | 'space' | null {
		if (key === 'Enter') return 'enter';
		if (key === ' ' || key === 'Spacebar') return 'space';
		return null;
	}

	function isIgnoredMousePointer(event: PointerEvent) {
		return event.pointerType === 'mouse' && (event.button !== 0 || !event.isPrimary);
	}

	function handlePointerDown(event: PointerEvent) {
		if (isIgnoredMousePointer(event)) return;

		event.preventDefault();
		finishPointer(event.pointerId);

		const button = event.currentTarget as HTMLButtonElement;
		const origin = cameraInputOrigins.touchControl(event.pointerId);
		activePointers.set(event.pointerId, { button, origin });
		input.start('zoom', origin);

		try {
			button.setPointerCapture(event.pointerId);
		} catch {
			finishPointer(event.pointerId);
		}
	}

	function finishPointer(pointerId: number) {
		const press = activePointers.get(pointerId);
		if (!press) return;

		activePointers.delete(pointerId);
		input.stop('zoom', press.origin);

		if (press.button.hasPointerCapture(pointerId)) {
			press.button.releasePointerCapture(pointerId);
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		const key = activationKey(event.key);
		if (!key) return;

		event.preventDefault();
		const button = event.currentTarget as HTMLButtonElement;
		let presses = activeKeyboard.get(button);

		if (!presses) {
			presses = new SvelteMap();
			activeKeyboard.set(button, presses);
		}

		if (presses.has(key)) return;

		const origin = cameraInputOrigins.controlKeyboard('zoom', key);
		presses.set(key, { origin });
		input.start('zoom', origin);
	}

	function handleKeyup(event: KeyboardEvent) {
		const key = activationKey(event.key);
		if (!key) return;

		event.preventDefault();
		finishKeyboardPress(event.currentTarget as HTMLButtonElement, key);
	}

	function finishKeyboardPress(button: HTMLButtonElement, key: string) {
		const presses = activeKeyboard.get(button);
		if (!presses) return;

		const press = presses.get(key);
		if (!press) return;

		presses.delete(key);
		input.stop('zoom', press.origin);
		if (presses.size === 0) activeKeyboard.delete(button);
	}

	function finishButtonKeyboard(button: HTMLButtonElement) {
		const presses = activeKeyboard.get(button);
		if (!presses) return;

		activeKeyboard.delete(button);
		for (const press of presses.values()) {
			input.stop('zoom', press.origin);
		}
	}

	function handleMovementChange(value: TrackpadValue) {
		const magnitude = Math.hypot(value.x, value.y);
		if (!value.active || magnitude === 0) {
			input.setMovementAxis(0, 0);
			return;
		}

		input.setMovementAxis(value.x / magnitude, value.y / magnitude);
	}

	function handleLookChange(value: TrackpadValue) {
		input.setLookAxis(value.active ? value.x : 0, value.active ? value.y : 0);
	}

	function releaseAll() {
		for (const pointerId of [...activePointers.keys()]) finishPointer(pointerId);
		for (const button of [...activeKeyboard.keys()]) finishButtonKeyboard(button);
		input.setMovementAxis(0, 0);
		input.setLookAxis(0, 0);
	}

	function handleVisibilityChange() {
		if (document.visibilityState === 'hidden') releaseAll();
	}

	onDestroy(releaseAll);
</script>

<svelte:window onblur={releaseAll} />
<svelte:document onvisibilitychange={handleVisibilityChange} />

<div
	class="touch-camera-controls pointer-events-none absolute inset-0 z-30 hidden touch-none select-none"
>
	<div
		class="movement-trackpad pointer-events-none absolute"
		role="group"
		aria-label="Camera movement controls"
	>
		<Trackpad ariaLabel="Move around" onchange={handleMovementChange} />
	</div>

	<div
		class="look-zoom-controls pointer-events-none absolute flex touch-none flex-col items-center gap-2"
		role="group"
		aria-label="Camera look and zoom controls"
	>
		<button
			class="pointer-events-auto flex size-12 items-center justify-center rounded-full border border-white/20 bg-stone-950/70 text-stone-50 shadow-lg backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 active:bg-amber-500/70"
			type="button"
			aria-label="Zoom in"
			onpointerdown={handlePointerDown}
			onpointerup={(event) => finishPointer(event.pointerId)}
			onpointercancel={(event) => finishPointer(event.pointerId)}
			onlostpointercapture={(event) => finishPointer(event.pointerId)}
			onkeydown={handleKeydown}
			onkeyup={handleKeyup}
			onblur={(event) => finishButtonKeyboard(event.currentTarget)}
		>
			<span class="icon-[lucide--zoom-in] size-5" aria-hidden="true"></span>
		</button>

		<Trackpad ariaLabel="Look around" onchange={handleLookChange} />
	</div>
</div>

<style>
	@media (any-pointer: coarse) {
		.touch-camera-controls {
			--trackpad-size: 8rem;
			--trackpad-knob-size: 2.5rem;
			display: block;
		}

		.movement-trackpad {
			bottom: calc(env(safe-area-inset-bottom, 0px) + 1rem);
			left: calc(env(safe-area-inset-left, 0px) + 1rem);
		}

		.look-zoom-controls {
			right: calc(env(safe-area-inset-right, 0px) + 1rem);
			bottom: calc(env(safe-area-inset-bottom, 0px) + 1rem);
		}
	}

	@media (any-pointer: coarse) and (orientation: landscape) {
		.touch-camera-controls {
			--trackpad-size: 7rem;
			--trackpad-knob-size: 2.25rem;
		}

		.movement-trackpad {
			bottom: calc(env(safe-area-inset-bottom, 0px) + 0.75rem);
			left: calc(env(safe-area-inset-left, 0px) + 0.75rem);
		}

		.look-zoom-controls {
			right: calc(env(safe-area-inset-right, 0px) + 0.75rem);
			bottom: calc(env(safe-area-inset-bottom, 0px) + 0.75rem);
		}
	}
</style>
