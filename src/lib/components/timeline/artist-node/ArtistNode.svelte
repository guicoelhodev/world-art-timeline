<script lang="ts">
	import { resolve } from '$app/paths';
	import { Handle, Position, type NodeProps } from '@xyflow/svelte';
	import type { ArtistGraphNode, HandleSide } from '$lib/timeline/graph-types';
	import { getGraphHighlightContext } from '../period-graph/graph-highlight';

	let { data }: NodeProps<ArtistGraphNode> = $props();

	const highlightContext = getGraphHighlightContext();
	let isDimmed = $derived(
		highlightContext !== undefined &&
			highlightContext.activeMovementId !== null &&
			highlightContext.activeMovementId !== data.movementId
	);

	const positions: Record<HandleSide, Position> = {
		top: Position.Top,
		right: Position.Right,
		bottom: Position.Bottom,
		left: Position.Left
	};

	let roomSearch = $derived.by(() => {
		const parameters = new URLSearchParams({
			author: data.artist.name,
			artist: data.artist.wikidataId ?? ''
		});
		return parameters.toString();
	});

	let artistInitials = $derived(
		data.artist.name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase())
			.join('')
	);

	let lifespan = $derived.by(() => {
		if (data.artist.birthYear && data.artist.deathYear) {
			return `${data.artist.birthYear}–${data.artist.deathYear}`;
		}
		if (data.artist.birthYear) return `born ${data.artist.birthYear}`;
		if (data.artist.deathYear) return `died ${data.artist.deathYear}`;
		return 'Dates unknown';
	});

	let shortDescription = $derived.by(() => {
		const description = data.artist.description?.replace(/\s+/g, ' ').trim();
		if (!description) return undefined;

		const firstSentence = description.match(/^.*?[.!?](?:\s|$)/)?.[0] ?? description;
		return firstSentence.length > 120
			? `${firstSentence.slice(0, 117).trimEnd()}...`
			: firstSentence;
	});

	function highlight() {
		highlightContext?.setActiveMovement(data.movementId);
	}

	function clearHighlight() {
		if (highlightContext?.activeMovementId === data.movementId) {
			highlightContext.setActiveMovement(null);
		}
	}
</script>

<div
	class="artist-node nodrag nopan"
	class:is-dimmed={isDimmed}
	style:--movement-color={data.color}
>
	<!-- eslint-disable svelte/no-navigation-without-resolve -- resolve() is composed with dynamic search parameters -->
	<a
		class="artist-card nodrag nopan"
		href={`${resolve('/room')}?${roomSearch}`}
		data-sveltekit-preload-data="tap"
		aria-label={`Open the ${data.artist.name} room`}
		onpointerenter={highlight}
		onpointerleave={clearHighlight}
		onfocus={highlight}
		onblur={clearHighlight}
	>
		<span class="card-compact">
			<span class="portrait-wrap">
				{#if data.artist.thumbnailUrl}
					<img
						src={data.artist.thumbnailUrl}
						alt={`Portrait of ${data.artist.name}`}
						width="56"
						height="56"
						loading="lazy"
						decoding="async"
					/>
				{:else}
					<span class="initials" aria-hidden="true">{artistInitials}</span>
				{/if}
			</span>

			<span class="artist-copy">
				<strong>{data.artist.name}</strong>
				<span class="lifespan">{lifespan}</span>
			</span>
		</span>

		<span class="card-expanded" aria-hidden="true">
			<span class="portrait-wrap">
				{#if data.artist.thumbnailUrl}
					<img
						src={data.artist.thumbnailUrl}
						alt=""
						width="56"
						height="56"
						loading="lazy"
						decoding="async"
					/>
				{:else}
					<span class="initials">{artistInitials}</span>
				{/if}
			</span>

			<span class="artist-copy">
				<strong>{data.artist.name}</strong>
				<span class="lifespan">{lifespan}</span>
				<span class="movement-name">{data.movementName}</span>
				{#if shortDescription}
					<span class="description">{shortDescription}</span>
				{/if}
				<span class="enter-room">Enter room -&gt;</span>
			</span>
		</span>
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->

	<Handle
		class="artist-handle"
		type="target"
		id="movement"
		position={positions[data.handlePosition]}
		isConnectable={false}
		style={`background: ${data.color}; border-color: #171715;`}
		aria-hidden="true"
	/>
</div>

<style>
	.artist-node {
		position: relative;
		width: 184px;
		height: 72px;
		transition: opacity 180ms ease;
	}

	.artist-node.is-dimmed {
		opacity: 0.87;
	}

	.artist-card {
		position: relative;
		z-index: 2;
		display: block;
		width: 184px;
		height: 72px;
		color: #f0ece4;
		text-decoration: none;
	}

	.artist-card:focus-visible {
		outline: none;
	}

	.artist-card:focus-visible .card-expanded {
		outline: 2px solid #f0c66f;
		outline-offset: 3px;
	}

	.card-compact,
	.card-expanded {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr);
		gap: 10px;
		align-items: center;
		padding: 7px;
		border: 1px solid color-mix(in srgb, var(--movement-color) 54%, #4b4943);
		border-radius: 9px;
	}

	.card-compact {
		width: 184px;
		height: 72px;
		background: #252522;
		box-shadow: 0 10px 25px rgb(0 0 0 / 0.3);
	}

	.card-expanded {
		position: absolute;
		z-index: 10;
		top: 50%;
		left: 50%;
		width: 292px;
		min-height: 154px;
		background: #2a2a26;
		box-shadow: 0 20px 48px rgb(0 0 0 / 0.5);
		opacity: 0;
		pointer-events: none;
		transform: translate(-50%, -50%) scale(0.92);
		transform-origin: center;
		visibility: hidden;
		transition:
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 220ms ease,
			visibility 0s linear 280ms;
	}

	.portrait-wrap,
	.portrait-wrap img,
	.initials {
		display: grid;
		width: 56px;
		height: 56px;
		place-items: center;
		border-radius: 6px;
	}

	.portrait-wrap {
		overflow: hidden;
		background: #34332f;
	}

	.portrait-wrap img {
		object-fit: cover;
	}

	.initials {
		color: color-mix(in srgb, var(--movement-color) 76%, white);
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 14px;
	}

	.artist-copy {
		display: grid;
		min-width: 0;
		align-self: center;
	}

	strong {
		overflow: hidden;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 13px;
		font-weight: 400;
		line-height: 1.15;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.lifespan {
		margin-top: 4px;
		color: #aaa49a;
		font-size: 9px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.movement-name {
		margin-top: 8px;
		color: color-mix(in srgb, var(--movement-color) 82%, white);
		font-size: 9px;
		letter-spacing: 0.09em;
		text-transform: uppercase;
	}

	.description {
		display: -webkit-box;
		margin-top: 6px;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		color: #bcb6ac;
		font-size: 10px;
		line-height: 1.35;
	}

	.enter-room {
		margin-top: 9px;
		color: #f2eee6;
		font-size: 9px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.artist-card:focus-visible .card-expanded,
	.artist-card:focus-within .card-expanded {
		opacity: 1;
		pointer-events: auto;
		transform: translate(-50%, -50%) scale(1);
		visibility: visible;
		transition:
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 220ms ease,
			visibility 0s linear 0s;
	}

	@media (hover: hover) {
		.artist-card:hover .card-expanded {
			opacity: 1;
			pointer-events: auto;
			transform: translate(-50%, -50%) scale(1);
			visibility: visible;
			transition:
				transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
				opacity 220ms ease,
				visibility 0s linear 0s;
		}
	}

	:global(.artist-handle) {
		z-index: 12;
		width: 8px;
		height: 8px;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.artist-node,
		.card-expanded {
			transition-duration: 1ms;
		}
	}
</style>
