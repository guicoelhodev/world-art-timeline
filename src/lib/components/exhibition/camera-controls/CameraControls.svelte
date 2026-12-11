<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onMount } from 'svelte';
	import { on } from 'svelte/events';
	import { Euler, MathUtils, PerspectiveCamera, Vector3 } from 'three';
	import {
		cameraInputOrigins,
		type CameraAction,
		type CameraInputController
	} from '../camera-input/camera-input.svelte';

	interface ClickGuard {
		x: number;
		y: number;
		expiresAt: number;
	}

	let { input }: { input: CameraInputController } = $props();

	const { dom, invalidate } = useThrelte();
	const euler = new Euler(0, 0, 0, 'YXZ');
	const forward = new Vector3();
	const right = new Vector3();
	const movement = new Vector3();
	const actionByKey: Record<string, CameraAction | undefined> = {
		w: 'forward',
		arrowup: 'forward',
		s: 'backward',
		arrowdown: 'backward',
		a: 'left',
		arrowleft: 'left',
		d: 'right',
		arrowright: 'right',
		z: 'zoom'
	};

	let camera = $state<PerspectiveCamera>();
	let yaw = 0;
	let pitch = 0;
	let appliedYaw = 0;
	let appliedPitch = 0;
	let zoomFov = 68;
	let lookPointerId: number | null = null;
	let lookStartX = 0;
	let lookStartY = 0;
	let lookLastX = 0;
	let lookLastY = 0;
	let lookDragged = false;
	let suppressedTouchClick: ClickGuard | null = null;
	let lastTouchEnd: ClickGuard | null = null;

	const normalFov = 68;
	const zoomedFov = 25;
	const zoomLerpSpeed = 10;
	const normalSpeed = 5;
	const zoomedSpeed = 1.5;
	const mouseSensitivity = 0.0022;
	const touchSensitivity = 0.004;
	const lookYawSpeed = 1.6;
	const lookPitchSpeed = 1.2;
	const maxLookDelta = 0.05;
	const pitchLimit = 0.95;
	const touchDragThreshold = 8;
	const touchClickGuardDuration = 750;
	const touchClickGuardRadius = 32;

	function handleKeydown(event: KeyboardEvent) {
		if (event.defaultPrevented) return;

		const key = event.key.toLowerCase();
		const action = actionByKey[key];
		if (!action) return;

		event.preventDefault();
		input.start(action, cameraInputOrigins.keyboard(key));
	}

	function handleKeyup(event: KeyboardEvent) {
		const key = event.key.toLowerCase();
		const action = actionByKey[key];
		if (action) input.stop(action, cameraInputOrigins.keyboard(key));
	}

	function handleMousemove(event: MouseEvent) {
		if (document.pointerLockElement !== dom) return;

		yaw -= event.movementX * mouseSensitivity;
		pitch = MathUtils.clamp(pitch - event.movementY * mouseSensitivity, -pitchLimit, pitchLimit);
	}

	function isSemanticControl(target: EventTarget | null) {
		return (
			target instanceof Element &&
			Boolean(
				target.closest(
					'button, a, input, select, textarea, summary, [role="button"], [role="link"], [contenteditable="true"]'
				)
			)
		);
	}

	function handleTouchPointerdown(event: PointerEvent) {
		if (
			event.pointerType !== 'touch' ||
			lookPointerId !== null ||
			isSemanticControl(event.target)
		) {
			return;
		}

		lookPointerId = event.pointerId;
		lookStartX = event.clientX;
		lookStartY = event.clientY;
		lookLastX = event.clientX;
		lookLastY = event.clientY;
		lookDragged = false;

		try {
			dom.setPointerCapture(event.pointerId);
		} catch {
			lookPointerId = null;
		}
	}

	function handleTouchPointermove(event: PointerEvent) {
		if (event.pointerId !== lookPointerId) return;

		const deltaX = event.clientX - lookLastX;
		const deltaY = event.clientY - lookLastY;
		lookLastX = event.clientX;
		lookLastY = event.clientY;

		const distanceX = event.clientX - lookStartX;
		const distanceY = event.clientY - lookStartY;
		if (distanceX * distanceX + distanceY * distanceY > touchDragThreshold ** 2) {
			lookDragged = true;
		}

		yaw -= deltaX * touchSensitivity;
		pitch = MathUtils.clamp(pitch - deltaY * touchSensitivity, -pitchLimit, pitchLimit);
	}

	function guardAt(x: number, y: number): ClickGuard {
		return { x, y, expiresAt: Date.now() + touchClickGuardDuration };
	}

	function finishTouchLook(event: PointerEvent) {
		if (event.pointerId !== lookPointerId) return;

		const pointerId = lookPointerId;
		const dragged = lookDragged;
		lookPointerId = null;
		lookDragged = false;
		lastTouchEnd = guardAt(event.clientX, event.clientY);
		if (dragged) suppressedTouchClick = guardAt(event.clientX, event.clientY);

		if (dom.hasPointerCapture(pointerId)) dom.releasePointerCapture(pointerId);
	}

	function cancelTouchLook() {
		if (lookPointerId === null) return;

		const pointerId = lookPointerId;
		lookPointerId = null;
		lookDragged = false;
		if (dom.hasPointerCapture(pointerId)) dom.releasePointerCapture(pointerId);
	}

	function clickPointerType(event: MouseEvent) {
		return 'pointerType' in event && typeof event.pointerType === 'string' ? event.pointerType : '';
	}

	function matchesGuard(event: MouseEvent, guard: ClickGuard | null) {
		if (!guard || guard.expiresAt < Date.now()) return false;

		const distanceX = event.clientX - guard.x;
		const distanceY = event.clientY - guard.y;
		return distanceX * distanceX + distanceY * distanceY <= touchClickGuardRadius ** 2;
	}

	function handleCanvasClick(event: MouseEvent) {
		const pointerType = clickPointerType(event);
		if (
			matchesGuard(event, suppressedTouchClick) &&
			(pointerType === '' || pointerType === 'touch')
		) {
			suppressedTouchClick = null;
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}

		if (pointerType === 'touch' || pointerType === 'pen') return;
		if (pointerType === '' && matchesGuard(event, lastTouchEnd)) return;

		try {
			const request = dom.requestPointerLock();
			if (request) void request.catch(() => undefined);
		} catch {
			// Pointer lock can be unavailable or denied by the browser.
		}
	}

	function clearInput() {
		input.clear();
		cancelTouchLook();
		suppressedTouchClick = null;
		lastTouchEnd = null;
	}

	function handleVisibilityChange() {
		if (document.visibilityState === 'hidden') clearInput();
	}

	onMount(() => {
		const offPointerdown = on(dom, 'pointerdown', handleTouchPointerdown);
		const offPointermove = on(dom, 'pointermove', handleTouchPointermove);
		const offPointerup = on(dom, 'pointerup', finishTouchLook);
		const offPointercancel = on(dom, 'pointercancel', finishTouchLook);
		const offLostpointercapture = on(dom, 'lostpointercapture', finishTouchLook);
		const offClick = on(dom, 'click', handleCanvasClick, { capture: true });

		return () => {
			offPointerdown();
			offPointermove();
			offPointerup();
			offPointercancel();
			offLostpointercapture();
			offClick();
			clearInput();
		};
	});

	useTask(
		(delta) => {
			if (!camera) return;

			let changed = false;

			const lookAxis = input.getLookAxis();
			if (lookAxis.x !== 0 || lookAxis.y !== 0) {
				const lookDeltaTime = Math.min(Math.max(delta, 0), maxLookDelta);
				yaw -= lookAxis.x * lookYawSpeed * lookDeltaTime;
				pitch = MathUtils.clamp(
					pitch - lookAxis.y * lookPitchSpeed * lookDeltaTime,
					-pitchLimit,
					pitchLimit
				);
			}

			if (yaw !== appliedYaw || pitch !== appliedPitch) {
				appliedYaw = yaw;
				appliedPitch = pitch;
				euler.set(pitch, yaw, 0);
				camera.quaternion.setFromEuler(euler);
				changed = true;
			}

			const zoomPressed = input.isActive('zoom');
			const targetFov = zoomPressed ? zoomedFov : normalFov;
			if (Math.abs(zoomFov - targetFov) > 0.01) {
				const nextFov = MathUtils.lerp(zoomFov, targetFov, Math.min(zoomLerpSpeed * delta, 1));
				zoomFov = Math.abs(nextFov - targetFov) <= 0.01 ? targetFov : nextFov;
				camera.fov = zoomFov;
				camera.updateProjectionMatrix();
				changed = true;
			}

			const speed = zoomPressed ? zoomedSpeed : normalSpeed;

			const movementAxis = input.getMovementAxis();
			movement.set(movementAxis.x, 0, movementAxis.y);
			if (input.isActive('forward')) movement.z -= 1;
			if (input.isActive('backward')) movement.z += 1;
			if (input.isActive('left')) movement.x -= 1;
			if (input.isActive('right')) movement.x += 1;

			if (movement.lengthSq() > 0) {
				if (movement.lengthSq() > 1) movement.normalize();
				forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
				forward.y = 0;
				forward.normalize();
				right.set(1, 0, 0).applyQuaternion(camera.quaternion);
				right.y = 0;
				right.normalize();

				camera.position.addScaledVector(forward, -movement.z * speed * delta);
				camera.position.addScaledVector(right, movement.x * speed * delta);
				camera.position.x = MathUtils.clamp(camera.position.x, -5.8, 5.8);
				camera.position.y = 1.6;
				camera.position.z = MathUtils.clamp(camera.position.z, -14.15, 14.35);
				changed = true;
			}

			if (changed) invalidate();
		},
		{ autoInvalidate: false }
	);
</script>

<svelte:window
	onkeydown={handleKeydown}
	onkeyup={handleKeyup}
	onmousemove={handleMousemove}
	onblur={clearInput}
/>
<svelte:document onvisibilitychange={handleVisibilityChange} />
<T.PerspectiveCamera bind:ref={camera} makeDefault position={[0, 1.6, 0]} fov={68} />
