import { SvelteSet } from 'svelte/reactivity';

export type CameraAction = 'forward' | 'backward' | 'left' | 'right' | 'zoom';

export type CameraInputOrigin =
	`keyboard:${string}` | `touch-control:${number}` | `control-keyboard:${CameraAction}:${string}`;

export interface CameraAxis {
	x: number;
	y: number;
}

export interface CameraInputController {
	start(action: CameraAction, origin: CameraInputOrigin): void;
	stop(action: CameraAction, origin: CameraInputOrigin): void;
	stopOrigin(origin: CameraInputOrigin): void;
	isActive(action: CameraAction): boolean;
	setMovementAxis(x: number, y: number): void;
	getMovementAxis(): CameraAxis;
	setLookAxis(x: number, y: number): void;
	getLookAxis(): CameraAxis;
	clear(): void;
}

export const cameraInputOrigins = {
	keyboard: (key: string): CameraInputOrigin => `keyboard:${key}`,
	touchControl: (pointerId: number): CameraInputOrigin => `touch-control:${pointerId}`,
	controlKeyboard: (action: CameraAction, key: string): CameraInputOrigin =>
		`control-keyboard:${action}:${key}`
};

function clampAxis(x: number, y: number): CameraAxis {
	const safeX = Number.isFinite(x) ? x : 0;
	const safeY = Number.isFinite(y) ? y : 0;
	const magnitude = Math.hypot(safeX, safeY);

	if (magnitude <= 1) return { x: safeX, y: safeY };
	return { x: safeX / magnitude, y: safeY / magnitude };
}

export class CameraInput implements CameraInputController {
	readonly #activeOrigins: Record<CameraAction, Set<CameraInputOrigin>> = {
		forward: new SvelteSet(),
		backward: new SvelteSet(),
		left: new SvelteSet(),
		right: new SvelteSet(),
		zoom: new SvelteSet()
	};
	#movementAxis: CameraAxis = { x: 0, y: 0 };
	#lookAxis: CameraAxis = { x: 0, y: 0 };

	start(action: CameraAction, origin: CameraInputOrigin) {
		this.#activeOrigins[action].add(origin);
	}

	stop(action: CameraAction, origin: CameraInputOrigin) {
		this.#activeOrigins[action].delete(origin);
	}

	stopOrigin(origin: CameraInputOrigin) {
		for (const origins of Object.values(this.#activeOrigins)) {
			origins.delete(origin);
		}
	}

	isActive(action: CameraAction) {
		return this.#activeOrigins[action].size > 0;
	}

	setMovementAxis(x: number, y: number) {
		this.#movementAxis = clampAxis(x, y);
	}

	getMovementAxis(): Readonly<CameraAxis> {
		return this.#movementAxis;
	}

	setLookAxis(x: number, y: number) {
		this.#lookAxis = clampAxis(x, y);
	}

	getLookAxis(): Readonly<CameraAxis> {
		return this.#lookAxis;
	}

	clear() {
		for (const origins of Object.values(this.#activeOrigins)) {
			origins.clear();
		}
		this.#movementAxis = { x: 0, y: 0 };
		this.#lookAxis = { x: 0, y: 0 };
	}
}
