import { describe, expect, it } from 'vitest';
import { CameraInput, cameraInputOrigins } from './camera-input.svelte';

describe('CameraInput', () => {
	it('keeps an action active until every origin is released', () => {
		const input = new CameraInput();
		const keyboard = cameraInputOrigins.keyboard('w');
		const touch = cameraInputOrigins.touchControl(7);

		input.start('forward', keyboard);
		input.start('forward', touch);
		input.stop('forward', keyboard);

		expect(input.isActive('forward')).toBe(true);

		input.stop('forward', touch);

		expect(input.isActive('forward')).toBe(false);
	});

	it('removes an origin without affecting other active commands', () => {
		const input = new CameraInput();
		const sharedOrigin = cameraInputOrigins.keyboard('w');
		const zoomOrigin = cameraInputOrigins.keyboard('z');

		input.start('forward', sharedOrigin);
		input.start('left', sharedOrigin);
		input.start('zoom', zoomOrigin);
		input.stopOrigin(sharedOrigin);

		expect(input.isActive('forward')).toBe(false);
		expect(input.isActive('left')).toBe(false);
		expect(input.isActive('zoom')).toBe(true);
	});

	it('clears every action', () => {
		const input = new CameraInput();

		input.start('right', cameraInputOrigins.keyboard('d'));
		input.start('zoom', cameraInputOrigins.touchControl(12));
		input.clear();

		expect(input.isActive('right')).toBe(false);
		expect(input.isActive('zoom')).toBe(false);
	});
});
