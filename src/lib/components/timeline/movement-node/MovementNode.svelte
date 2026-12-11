<script lang="ts">
	import { Handle, Position, type NodeProps } from '@xyflow/svelte';
	import type { HandleSide, MovementGraphNode, MovementHandle } from '$lib/timeline/graph-types';
	import { getGraphHighlightContext } from '../period-graph/graph-highlight';

	let { data }: NodeProps<MovementGraphNode> = $props();

	const highlight = getGraphHighlightContext();
	let isDimmed = $derived(
		highlight !== undefined &&
			highlight.activeMovementId !== null &&
			highlight.activeMovementId !== data.movementId
	);

	const positions: Record<HandleSide, Position> = {
		top: Position.Top,
		right: Position.Right,
		bottom: Position.Bottom,
		left: Position.Left
	};

	function handleStyle(handle: MovementHandle) {
		const offsetProperty =
			handle.position === 'left' || handle.position === 'right' ? 'top' : 'left';
		return `${offsetProperty}: ${handle.offset}%; background: ${data.color}; border-color: #171715;`;
	}
</script>

<div
	class="movement-node nodrag nopan"
	class:is-dimmed={isDimmed}
	style:--movement-color={data.color}
>
	<div class="accent" aria-hidden="true"></div>
	<p>{data.name}</p>

	{#each data.handles as handle (handle.id)}
		<Handle
			class="movement-handle"
			type="source"
			id={handle.id}
			position={positions[handle.position]}
			isConnectable={false}
			style={handleStyle(handle)}
			aria-hidden="true"
		/>
	{/each}
</div>

<style>
	.movement-node {
		position: relative;
		display: grid;
		width: 156px;
		height: 64px;
		place-items: center;
		border: 1px solid color-mix(in srgb, var(--movement-color) 72%, #4a4741);
		border-radius: 8px;
		background: #242421;
		box-shadow: 0 12px 30px rgb(0 0 0 / 0.26);
		color: #f2eee6;
		transition: opacity 180ms ease;
	}

	.movement-node.is-dimmed {
		opacity: 0.87;
	}

	.accent {
		position: absolute;
		top: 8px;
		bottom: 8px;
		left: 0;
		width: 2px;
		background: var(--movement-color);
	}

	p {
		max-width: 128px;
		margin: 0;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 13px;
		line-height: 1.15;
		text-align: center;
	}

	:global(.movement-handle) {
		width: 8px;
		height: 8px;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.movement-node {
			transition-duration: 1ms;
		}
	}
</style>
