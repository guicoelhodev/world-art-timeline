<script module lang="ts">
	export interface TrackpadValue {
		x: number;
		y: number;
		active: boolean;
	}
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';

	interface Props {
		ariaLabel: string;
		deadZone?: number;
		onchange?: (value: TrackpadValue) => void;
	}

	interface TrackpadGeometry {
		centerX: number;
		centerY: number;
		usableRadius: number;
	}

	let { ariaLabel, deadZone = 0.12, onchange }: Props = $props();

	let knob: HTMLSpanElement | null = null;
	let pointerId: number | null = null;
	let pointerButton: HTMLButtonElement | null = null;
	let pointerGeometry: TrackpadGeometry | null = null;
	let dragging = $state(false);
	let visualX = $state(0);
	let visualY = $state(0);
	const pressedKeys = new SvelteSet<string>();

	function captureKnob(element: HTMLSpanElement) {
		knob = element;

		return () => {
			if (knob === element) knob = null;
		};
	}

	function arrowKey(key: string) {
		return key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
	}

	function measure(button: HTMLButtonElement): TrackpadGeometry {
		const rect = button.getBoundingClientRect();
		const knobRect = knob?.getBoundingClientRect();
		const knobRadius = knobRect ? Math.max(knobRect.width, knobRect.height) / 2 : 0;

		return {
			centerX: rect.left + rect.width / 2,
			centerY: rect.top + rect.height / 2,
			usableRadius: Math.max(0, Math.min(rect.width, rect.height) / 2 - knobRadius)
		};
	}

	function emit(value: TrackpadValue) {
		onchange?.(value);
	}

	function emitInactive() {
		emit({ x: 0, y: 0, active: false });
	}

	function resetVisual() {
		visualX = 0;
		visualY = 0;
	}

	function updatePointer(clientX: number, clientY: number) {
		const geometry = pointerGeometry;
		if (!geometry) return;

		const deltaX = clientX - geometry.centerX;
		const deltaY = clientY - geometry.centerY;
		const distance = Math.hypot(deltaX, deltaY);
		const scale =
			distance > geometry.usableRadius && distance > 0 ? geometry.usableRadius / distance : 1;
		const clampedX = deltaX * scale;
		const clampedY = deltaY * scale;

		visualX = clampedX;
		visualY = clampedY;

		if (geometry.usableRadius === 0) {
			emit({ x: 0, y: 0, active: true });
			return;
		}

		const normalizedX = clampedX / geometry.usableRadius;
		const normalizedY = clampedY / geometry.usableRadius;
		const magnitude = Math.hypot(normalizedX, normalizedY);
		const threshold = Math.min(Math.max(deadZone, 0), 0.99);

		if (magnitude <= threshold || magnitude === 0) {
			emit({ x: 0, y: 0, active: true });
			return;
		}

		const remappedMagnitude = (magnitude - threshold) / (1 - threshold);
		emit({
			x: (normalizedX / magnitude) * remappedMagnitude,
			y: (normalizedY / magnitude) * remappedMagnitude,
			active: true
		});
	}

	function finishPointer(finishedPointerId?: number) {
		if (
			pointerId === null ||
			(finishedPointerId !== undefined && finishedPointerId !== pointerId)
		) {
			return;
		}

		const activePointerId = pointerId;
		const button = pointerButton;
		pointerId = null;
		pointerButton = null;
		pointerGeometry = null;
		dragging = false;
		resetVisual();
		emitInactive();

		try {
			if (button?.hasPointerCapture(activePointerId)) button.releasePointerCapture(activePointerId);
		} catch {
			// Pointer capture may already have been released by the browser.
		}
	}

	function handlePointerDown(event: PointerEvent) {
		if (pointerId !== null || event.button !== 0) return;
		if (event.pointerType === 'mouse' && !event.isPrimary) return;

		event.preventDefault();
		const button = event.currentTarget as HTMLButtonElement;
		pressedKeys.clear();
		pointerId = event.pointerId;
		pointerButton = button;
		pointerGeometry = measure(button);
		dragging = true;

		try {
			button.setPointerCapture(event.pointerId);
			updatePointer(event.clientX, event.clientY);
		} catch {
			finishPointer(event.pointerId);
		}
	}

	function handlePointerMove(event: PointerEvent) {
		if (event.pointerId !== pointerId) return;

		event.preventDefault();
		updatePointer(event.clientX, event.clientY);
	}

	function keyboardVector(): TrackpadValue {
		let x = Number(pressedKeys.has('ArrowRight')) - Number(pressedKeys.has('ArrowLeft'));
		let y = Number(pressedKeys.has('ArrowDown')) - Number(pressedKeys.has('ArrowUp'));
		const magnitude = Math.hypot(x, y);

		if (magnitude > 1) {
			x /= magnitude;
			y /= magnitude;
		}

		return { x, y, active: pressedKeys.size > 0 };
	}

	function updateKeyboard(button: HTMLButtonElement) {
		const value = keyboardVector();
		if (!value.active) {
			resetVisual();
			emitInactive();
			return;
		}

		const { usableRadius } = measure(button);
		visualX = value.x * usableRadius;
		visualY = value.y * usableRadius;
		emit(value);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!arrowKey(event.key)) return;

		event.preventDefault();
		event.stopPropagation();
		if (pointerId !== null) return;

		pressedKeys.add(event.key);
		updateKeyboard(event.currentTarget as HTMLButtonElement);
	}

	function handleKeyup(event: KeyboardEvent) {
		if (!arrowKey(event.key)) return;

		event.preventDefault();
		event.stopPropagation();
		pressedKeys.delete(event.key);
		if (pointerId === null) updateKeyboard(event.currentTarget as HTMLButtonElement);
	}

	function clearKeyboard() {
		if (pressedKeys.size === 0) return;

		pressedKeys.clear();
		if (pointerId === null) {
			resetVisual();
			emitInactive();
		}
	}

	function releaseAll() {
		const hadKeyboardInput = pressedKeys.size > 0;
		pressedKeys.clear();

		if (pointerId !== null) {
			finishPointer();
		} else if (hadKeyboardInput) {
			resetVisual();
			emitInactive();
		}
	}

	function handleVisibilityChange() {
		if (document.visibilityState === 'hidden') releaseAll();
	}

	onDestroy(releaseAll);
</script>

<svelte:window onblur={releaseAll} />
<svelte:document onvisibilitychange={handleVisibilityChange} />

<button
	class="trackpad pointer-events-auto relative block touch-none overflow-hidden rounded-3xl border border-white/20 bg-transparent p-0 shadow-lg backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2"
	type="button"
	aria-label={ariaLabel}
	data-no-room-raycast
	data-dragging={dragging ? '' : undefined}
	onpointerdown={handlePointerDown}
	onpointermove={handlePointerMove}
	onpointerup={(event) => finishPointer(event.pointerId)}
	onpointercancel={(event) => finishPointer(event.pointerId)}
	onlostpointercapture={(event) => finishPointer(event.pointerId)}
	onkeydown={handleKeydown}
	onkeyup={handleKeyup}
	onblur={clearKeyboard}
>
	<span
		{@attach captureKnob}
		class="trackpad-knob pointer-events-none absolute top-1/2 left-1/2 rounded-full border border-gray-200/40 shadow-lg shadow-black/30"
		style:transform={`translate(calc(-50% + ${visualX}px), calc(-50% + ${visualY}px))`}
		aria-hidden="true"
	></span>
</button>

<style>
	.trackpad {
		width: var(--trackpad-size, 8rem);
		height: var(--trackpad-size, 8rem);
		touch-action: none;
	}

	.trackpad-knob {
		width: var(--trackpad-knob-size, 1.5rem);
		height: var(--trackpad-knob-size, 1.5rem);
	}

	.trackpad[data-dragging] .trackpad-knob {
		transition: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.trackpad-knob {
			transition: none;
		}
	}
</style>
