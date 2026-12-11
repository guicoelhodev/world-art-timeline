import { describe, expect, it } from 'vitest';
import { createPriorityQueue, fitTextureDimensions } from './texture-queue';

describe('fitTextureDimensions', () => {
	it('keeps images within the maximum dimension untouched', () => {
		expect(fitTextureDimensions(400, 300, 512)).toEqual({
			width: 400,
			height: 300,
			resized: false
		});
	});

	it('scales down landscape and portrait dimensions preserving aspect ratio', () => {
		expect(fitTextureDimensions(1280, 640, 512)).toEqual({
			width: 512,
			height: 256,
			resized: true
		});
		expect(fitTextureDimensions(1000, 2000, 500)).toEqual({
			width: 250,
			height: 500,
			resized: true
		});
	});
});

describe('createPriorityQueue', () => {
	it('runs higher-priority tasks before lower-priority ones within concurrency limit', async () => {
		const queue = createPriorityQueue(1);
		const started: string[] = [];
		let releaseFirst!: () => void;

		const first = queue.enqueue(
			() =>
				new Promise<string>((resolve) => {
					started.push('first');
					releaseFirst = () => resolve('first');
				}),
			1
		);
		const low = queue.enqueue(async () => {
			started.push('low');
			return 'low';
		}, 2);
		const high = queue.enqueue(async () => {
			started.push('high');
			return 'high';
		}, 0);

		expect(started).toEqual(['first']);
		releaseFirst();

		await expect(Promise.all([first, low, high])).resolves.toEqual(['first', 'low', 'high']);
		expect(started).toEqual(['first', 'high', 'low']);
	});

	it('cancels queued tasks when their abort signal triggers', async () => {
		const queue = createPriorityQueue(1);
		const controller = new AbortController();
		let releaseFirst!: () => void;

		const first = queue.enqueue(
			() =>
				new Promise<void>((resolve) => {
					releaseFirst = resolve;
				}),
			0
		);
		const aborted = queue.enqueue(async () => 'never', 1, controller.signal);

		controller.abort();
		await expect(aborted).rejects.toThrow();

		releaseFirst();
		await first;
	});
});
