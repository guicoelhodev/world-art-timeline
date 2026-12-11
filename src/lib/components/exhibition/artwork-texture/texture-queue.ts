import {
	CanvasTexture,
	LinearFilter,
	LinearMipmapLinearFilter,
	SRGBColorSpace,
	Texture
} from 'three';

export interface TextureDimensions {
	width: number;
	height: number;
	resized: boolean;
}

interface QueuedTask<T> {
	priority: number;
	order: number;
	signal?: AbortSignal;
	run: () => Promise<T>;
	resolve: (value: T) => void;
	reject: (reason?: unknown) => void;
}

export function fitTextureDimensions(
	width: number,
	height: number,
	maxDimension: number
): TextureDimensions {
	if (width <= 0 || height <= 0 || maxDimension <= 0) {
		return {
			width: Math.max(0, Math.round(width)),
			height: Math.max(0, Math.round(height)),
			resized: false
		};
	}

	const largest = Math.max(width, height);
	if (largest <= maxDimension) {
		return { width: Math.round(width), height: Math.round(height), resized: false };
	}

	const scale = maxDimension / largest;
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale)),
		resized: true
	};
}

export function createPriorityQueue(maxConcurrency: number) {
	const limit = Math.max(1, Math.floor(maxConcurrency));
	const pending: Array<QueuedTask<unknown>> = [];
	let running = 0;
	let sequence = 0;

	function drain() {
		while (running < limit && pending.length > 0) {
			const next = pending.shift();
			if (!next) return;

			if (next.signal?.aborted) {
				next.reject(createAbortError());
				continue;
			}

			running += 1;
			next
				.run()
				.then(
					(value) => next.resolve(value),
					(error) => next.reject(error)
				)
				.finally(() => {
					running -= 1;
					drain();
				});
		}
	}

	function enqueue<T>(run: () => Promise<T>, priority = 1, signal?: AbortSignal): Promise<T> {
		if (signal?.aborted) return Promise.reject(createAbortError());

		return new Promise<T>((resolve, reject) => {
			const task: QueuedTask<T> = {
				priority,
				order: sequence++,
				signal,
				run,
				resolve,
				reject
			};

			const insertAt = pending.findIndex(
				(item) =>
					item.priority > task.priority ||
					(item.priority === task.priority && item.order > task.order)
			);
			if (insertAt === -1) {
				pending.push(task as QueuedTask<unknown>);
			} else {
				pending.splice(insertAt, 0, task as QueuedTask<unknown>);
			}

			if (signal) {
				signal.addEventListener(
					'abort',
					() => {
						const index = pending.indexOf(task as QueuedTask<unknown>);
						if (index !== -1) {
							pending.splice(index, 1);
							reject(createAbortError());
						}
					},
					{ once: true }
				);
			}

			drain();
		});
	}

	return { enqueue };
}

function createAbortError() {
	return new DOMException('Texture load aborted', 'AbortError');
}

const textureQueue = createPriorityQueue(4);

function loadImageElement(url: string, signal?: AbortSignal): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(createAbortError());
			return;
		}

		const image = new Image();
		image.crossOrigin = 'anonymous';
		image.decoding = 'async';

		const cleanup = () => {
			image.onload = null;
			image.onerror = null;
			signal?.removeEventListener('abort', onAbort);
		};

		const onAbort = () => {
			cleanup();
			image.src = '';
			reject(createAbortError());
		};

		image.onload = () => {
			const finish = () => {
				cleanup();
				if (signal?.aborted) {
					reject(createAbortError());
					return;
				}
				resolve(image);
			};

			if (typeof image.decode === 'function') {
				image.decode().then(finish, finish);
			} else {
				finish();
			}
		};

		image.onerror = () => {
			cleanup();
			reject(new Error(`Failed to load texture: ${url}`));
		};

		signal?.addEventListener('abort', onAbort, { once: true });
		image.src = url;
	});
}

function createSizedTexture(image: HTMLImageElement, maxDimension: number): Texture {
	const naturalWidth = image.naturalWidth || image.width;
	const naturalHeight = image.naturalHeight || image.height;
	const fitted = fitTextureDimensions(naturalWidth, naturalHeight, maxDimension);

	let texture: Texture;
	if (fitted.resized && fitted.width > 0 && fitted.height > 0) {
		const canvas = document.createElement('canvas');
		canvas.width = fitted.width;
		canvas.height = fitted.height;
		const context = canvas.getContext('2d');
		if (context) {
			context.drawImage(image, 0, 0, fitted.width, fitted.height);
			texture = new CanvasTexture(canvas);
		} else {
			texture = new Texture(image);
		}
	} else {
		texture = new Texture(image);
	}

	texture.colorSpace = SRGBColorSpace;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.magFilter = LinearFilter;
	texture.anisotropy = 2;
	texture.needsUpdate = true;

	return texture;
}

export function loadArtworkTexture(
	url: string,
	options: { priority?: number; maxDimension?: number; signal?: AbortSignal } = {}
): Promise<Texture> {
	const { priority = 1, maxDimension = 512, signal } = options;

	return textureQueue.enqueue(
		async () => {
			const image = await loadImageElement(url, signal);
			return createSizedTexture(image, maxDimension);
		},
		priority,
		signal
	);
}
