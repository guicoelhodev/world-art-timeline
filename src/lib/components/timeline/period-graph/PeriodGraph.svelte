<script lang="ts">
	import {
		Background,
		BackgroundVariant,
		Controls,
		MiniMap,
		SvelteFlow,
		type Node,
		type NodeTypes
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import { untrack } from 'svelte';
	import { createPeriodGraph } from '$lib/timeline/graph-data';
	import type {
		MovementGraphNode,
		PeriodGraphEdge,
		PeriodGraphNode
	} from '$lib/timeline/graph-types';
	import type { TimelinePeriod } from '$lib/types/timeline';
	import ArtistNode from '../artist-node/ArtistNode.svelte';
	import MovementNode from '../movement-node/MovementNode.svelte';

	interface Props {
		period: TimelinePeriod;
	}

	let { period }: Props = $props();

	const nodeTypes = {
		movement: MovementNode,
		artist: ArtistNode
	} satisfies NodeTypes;
	const graph = untrack(() => createPeriodGraph(period));
	const legendEntries = graph.nodes.filter(
		(node): node is MovementGraphNode => node.type === 'movement'
	);

	let nodes = $state.raw<PeriodGraphNode[]>(
		graph.nodes.map((node) =>
			node.type === 'artist'
				? {
						...node,
						data: { ...node.data, onHighlight: handleHighlight }
					}
				: node
		)
	);
	let edges = $state.raw<PeriodGraphEdge[]>(graph.edges);

	function handleHighlight(movementId: string | null, artistId?: string) {
		nodes = graph.nodes.map((node) => {
			const belongsToMovement = node.data.movementId === movementId;
			const isHighlightedArtist = node.type === 'artist' && node.data.artist.id === artistId;
			const opacity = movementId === null || belongsToMovement ? 1 : 0.87;
			const baseStyle = node.style ? `${node.style};` : '';

			if (node.type === 'artist') {
				return {
					...node,
					zIndex: isHighlightedArtist ? 100 : 2,
					style: `${baseStyle} opacity: ${opacity};`,
					data: { ...node.data, onHighlight: handleHighlight }
				};
			}

			return {
				...node,
				zIndex: 1,
				style: `${baseStyle} opacity: ${opacity};`
			};
		});
	}

	function minimapColor(node: Node) {
		return typeof node.data.color === 'string' ? node.data.color : '#77736c';
	}
</script>

<div class="graph-shell">
	<SvelteFlow
		bind:nodes
		bind:edges
		{nodeTypes}
		fitView
		fitViewOptions={{
			padding: 0.1,
			minZoom: 0.35,
			maxZoom: 1.25
		}}
		minZoom={0.25}
		maxZoom={1.5}
		nodesDraggable={false}
		nodesConnectable={false}
		elementsSelectable={false}
		nodesFocusable={false}
		edgesFocusable={false}
		disableKeyboardA11y
		deleteKey={null}
		selectionKey={null}
		multiSelectionKey={null}
		autoPanOnConnect={false}
		autoPanOnNodeDrag={false}
		autoPanOnSelection={false}
		autoPanOnNodeFocus={false}
		clickConnect={false}
		selectionOnDrag={false}
		panOnDrag
		zoomOnScroll
		zoomOnPinch
		zoomOnDoubleClick={false}
		colorMode="dark"
		attributionPosition="top-left"
		ariaLabelConfig={{
			'controls.ariaLabel': 'Timeline graph view controls',
			'controls.zoomIn.ariaLabel': 'Zoom in on timeline graph',
			'controls.zoomOut.ariaLabel': 'Zoom out of timeline graph',
			'controls.fitView.ariaLabel': 'Fit all movements and artists in view',
			'minimap.ariaLabel': 'Overview map of movements and artists'
		}}
	>
		<Background
			variant={BackgroundVariant.Dots}
			gap={22}
			size={1}
			patternColor="#5c5a542e"
			bgColor="#1b1b19"
		/>
		<Controls position="top-right" showLock={false} />
		<MiniMap
			position="bottom-right"
			nodeColor={minimapColor}
			nodeStrokeColor={minimapColor}
			nodeStrokeWidth={1}
			bgColor="#242421"
			maskColor="rgb(9 9 8 / 0.58)"
			ariaLabel={`Overview map for ${period.name} movements and artists`}
		/>
	</SvelteFlow>

	<div class="legend" aria-hidden="true">
		<p>Movements</p>
		<ul>
			{#each legendEntries as node (node.id)}
				<li><span style:background-color={node.data.color}></span>{node.data.name}</li>
			{/each}
		</ul>
	</div>
</div>

<section class="sr-only" aria-labelledby="text-graph-heading">
	<h3 id="text-graph-heading">Text overview of {period.name}</h3>
	<ul>
		{#each period.movements as movement (movement.id)}
			<li>
				{movement.name}: {movement.artists.map((artist) => artist.name).join(', ')}.
			</li>
		{/each}
	</ul>
</section>

<style>
	.graph-shell {
		position: relative;
		height: max(32rem, 70dvh);
		min-height: 32rem;
		overflow: visible;
		border: 1px solid #34332f;
		border-radius: 12px;
		background: #1b1b19;
		box-shadow: 0 24px 70px rgb(0 0 0 / 0.22);
	}

	.legend {
		position: absolute;
		z-index: 8;
		bottom: 0.75rem;
		left: 0.75rem;
		max-width: min(17rem, calc(100% - 12rem));
		padding: 0.55rem 0.65rem;
		border: 1px solid rgb(255 255 255 / 0.08);
		border-radius: 7px;
		background: rgb(28 28 26 / 0.88);
		box-shadow: 0 8px 20px rgb(0 0 0 / 0.22);
		color: #d4cec4;
		pointer-events: none;
	}

	.legend p {
		margin: 0 0 0.35rem;
		font-size: 0.54rem;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.legend ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.65rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.58rem;
		line-height: 1.25;
	}

	.legend li span {
		width: 0.45rem;
		height: 0.45rem;
		flex: none;
		border-radius: 50%;
	}

	:global(.graph-shell .svelte-flow) {
		border-radius: inherit;
		--xy-node-border: transparent;
		--xy-node-background-color-default: transparent;
		--xy-node-color-default: inherit;
		--xy-edge-stroke: #77736c;
		--xy-controls-button-background-color: #292925;
		--xy-controls-button-background-color-hover: #353530;
		--xy-controls-button-color: #ded8ce;
		--xy-controls-button-color-hover: #fffaf0;
		--xy-controls-button-border-color: #474640;
		--xy-minimap-background-color: #242421;
	}

	:global(.graph-shell .svelte-flow__node) {
		transition: opacity 180ms ease;
	}

	:global(.graph-shell .svelte-flow__controls) {
		overflow: hidden;
		border: 1px solid #474640;
		border-radius: 7px;
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.3);
	}

	:global(.graph-shell .svelte-flow__controls-button) {
		width: 2.25rem;
		height: 2.25rem;
	}

	:global(.graph-shell .svelte-flow__minimap) {
		overflow: hidden;
		border: 1px solid #474640;
		border-radius: 7px;
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.3);
	}

	:global(.graph-shell .svelte-flow__attribution) {
		background: rgb(28 28 26 / 0.72);
	}

	:global(.graph-shell .svelte-flow__attribution a) {
		color: #aaa49a;
	}

	@media (min-width: 48rem) {
		.graph-shell {
			height: max(38rem, calc(100dvh - 13rem));
			min-height: 38rem;
		}
	}

	@media (max-width: 40rem) {
		.legend {
			bottom: 0.5rem;
			left: 0.5rem;
			max-width: calc(100% - 11rem);
			padding: 0.45rem 0.5rem;
		}

		.legend p {
			display: none;
		}

		.legend ul {
			display: grid;
			gap: 0.22rem;
		}

		:global(.graph-shell .svelte-flow__minimap) {
			width: 9rem;
			height: 5.5rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.graph-shell .svelte-flow__node) {
			transition-duration: 1ms;
		}
	}
</style>
