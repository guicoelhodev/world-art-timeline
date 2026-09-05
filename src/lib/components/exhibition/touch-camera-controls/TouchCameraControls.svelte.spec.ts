import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { cleanup, render } from 'vitest-browser-svelte';
import TouchCameraControls from './TouchCameraControls.svelte';
import { CameraInput } from '../camera-input/camera-input.svelte';

afterEach(cleanup);

function preparePointerCapture(button: HTMLButtonElement) {
	button.setPointerCapture = () => undefined;
	button.hasPointerCapture = () => false;
	button.releasePointerCapture = () => undefined;
}

function dispatchPointer(button: HTMLButtonElement, type: string, pointerId: number) {
	button.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId,
			pointerType: 'touch'
		})
	);
}

describe('TouchCameraControls', () => {
	it('starts and stops movement from the movement trackpad keyboard controls', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const movement = page.getByRole('button', { name: 'Move around' }).element();

		expect(movement).toBeInstanceOf(HTMLButtonElement);

		movement.dispatchEvent(
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowUp' })
		);
		expect(input.getMovementAxis()).toEqual({ x: 0, y: -1 });

		movement.dispatchEvent(
			new KeyboardEvent('keyup', { bubbles: true, cancelable: true, key: 'ArrowUp' })
		);
		expect(input.getMovementAxis()).toEqual({ x: 0, y: 0 });
	});

	it('supports movement and zoom from independent controls', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const movement = page.getByRole('button', { name: 'Move around' }).element();
		const zoom = page.getByRole('button', { name: 'Zoom in' }).element() as HTMLButtonElement;
		preparePointerCapture(zoom);

		movement.dispatchEvent(
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' })
		);
		dispatchPointer(zoom, 'pointerdown', 3);

		expect(input.getMovementAxis()).toEqual({ x: -1, y: 0 });
		expect(input.isActive('zoom')).toBe(true);

		movement.dispatchEvent(
			new KeyboardEvent('keyup', { bubbles: true, cancelable: true, key: 'ArrowLeft' })
		);

		expect(input.getMovementAxis()).toEqual({ x: 0, y: 0 });
		expect(input.isActive('zoom')).toBe(true);

		dispatchPointer(zoom, 'lostpointercapture', 3);
		expect(input.isActive('zoom')).toBe(false);
	});

	it('supports press-and-hold from the keyboard', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const zoom = page.getByRole('button', { name: 'Zoom in' }).element();

		zoom.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: ' ' }));
		expect(input.isActive('zoom')).toBe(true);

		zoom.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, cancelable: true, key: ' ' }));
		expect(input.isActive('zoom')).toBe(false);
	});

	it('releases active controls when the window loses focus', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const movement = page.getByRole('button', { name: 'Move around' }).element();

		movement.dispatchEvent(
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' })
		);
		expect(input.getMovementAxis()).toEqual({ x: 1, y: 0 });

		window.dispatchEvent(new Event('blur'));
		expect(input.getMovementAxis()).toEqual({ x: 0, y: 0 });
	});

	it('releases active controls when it is unmounted', async () => {
		const input = new CameraInput();
		const rendered = await render(TouchCameraControls, { input });
		const zoom = page.getByRole('button', { name: 'Zoom in' }).element() as HTMLButtonElement;
		preparePointerCapture(zoom);

		dispatchPointer(zoom, 'pointerdown', 5);
		expect(input.isActive('zoom')).toBe(true);

		await rendered.unmount();
		expect(input.isActive('zoom')).toBe(false);
	});
});
