import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { cleanup, render } from 'vitest-browser-svelte';
import TouchCameraControls from './TouchCameraControls.svelte';
import { CameraInput } from './camera-input.svelte';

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
	it('starts and stops a held movement button', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const forward = page.getByRole('button', { name: 'Move forward' }).element();

		expect(forward).toBeInstanceOf(HTMLButtonElement);
		preparePointerCapture(forward as HTMLButtonElement);

		dispatchPointer(forward as HTMLButtonElement, 'pointerdown', 1);
		expect(input.isActive('forward')).toBe(true);

		dispatchPointer(forward as HTMLButtonElement, 'pointerup', 1);
		expect(input.isActive('forward')).toBe(false);
	});

	it('supports movement and zoom from different touch pointers', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const left = page.getByRole('button', { name: 'Move left' }).element() as HTMLButtonElement;
		const zoom = page.getByRole('button', { name: 'Zoom in' }).element() as HTMLButtonElement;
		preparePointerCapture(left);
		preparePointerCapture(zoom);

		dispatchPointer(left, 'pointerdown', 2);
		dispatchPointer(zoom, 'pointerdown', 3);

		expect(input.isActive('left')).toBe(true);
		expect(input.isActive('zoom')).toBe(true);

		dispatchPointer(left, 'pointercancel', 2);

		expect(input.isActive('left')).toBe(false);
		expect(input.isActive('zoom')).toBe(true);

		dispatchPointer(zoom, 'lostpointercapture', 3);
		expect(input.isActive('zoom')).toBe(false);
	});

	it('supports press-and-hold from the keyboard', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const backward = page.getByRole('button', { name: 'Move backward' }).element();

		backward.dispatchEvent(
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: ' ' })
		);
		expect(input.isActive('backward')).toBe(true);

		backward.dispatchEvent(
			new KeyboardEvent('keyup', { bubbles: true, cancelable: true, key: ' ' })
		);
		expect(input.isActive('backward')).toBe(false);
	});

	it('releases active controls when the window loses focus', async () => {
		const input = new CameraInput();
		await render(TouchCameraControls, { input });
		const right = page.getByRole('button', { name: 'Move right' }).element() as HTMLButtonElement;
		preparePointerCapture(right);

		dispatchPointer(right, 'pointerdown', 4);
		expect(input.isActive('right')).toBe(true);

		window.dispatchEvent(new Event('blur'));
		expect(input.isActive('right')).toBe(false);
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
