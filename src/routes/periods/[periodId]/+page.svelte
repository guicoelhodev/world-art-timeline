<script lang="ts">
	import { resolve } from '$app/paths';
	import PeriodGraph from '$lib/components/timeline/period-graph/PeriodGraph.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title
		>{data.period.name} ({data.period.startYear}–{data.period.endYear}) — World Art Timeline</title
	>
	<meta
		name="description"
		content={`Explore ${data.period.name}, its movements, and artists from ${data.period.startYear} to ${data.period.endYear}.`}
	/>
</svelte:head>

<main class="period-page">
	<header class="period-header">
		<a class="back-link" href={resolve('/')}><span aria-hidden="true">←</span> All periods</a>
		<div class="period-introduction">
			<p class="eyebrow">World Art Timeline</p>
			<h1>{data.period.name}</h1>
			<p class="description">{data.period.description}</p>
			<p class="range">{data.period.startYear}–{data.period.endYear}</p>
		</div>
	</header>

	<section class="graph-section" aria-labelledby="graph-heading">
		<h2 id="graph-heading" class="sr-only">Movements and artists</h2>
		<p class="graph-help">Pan or zoom to explore. Artist cards open rooms in a new tab.</p>

		{#key data.period.id}
			<PeriodGraph period={data.period} />
		{/key}
	</section>
</main>

<style>
	:global(html) {
		background: #171715;
	}

	.period-page {
		min-height: 100dvh;
		overflow-x: clip;
		background: #171715;
		color: #eeeae2;
		padding: 0.75rem clamp(0.75rem, 1.5vw, 1.75rem) 1.5rem;
	}

	.period-header {
		display: grid;
		gap: 0.6rem;
		margin: 0 0 0.65rem;
	}

	.back-link {
		width: fit-content;
		color: #c6c0b5;
		font-size: 0.72rem;
		letter-spacing: 0.16em;
		text-decoration: none;
		text-transform: uppercase;
	}

	.back-link:hover {
		color: #fff8e9;
	}

	.back-link:focus-visible {
		border-radius: 0.15rem;
		outline: 2px solid #e5bb62;
		outline-offset: 0.4rem;
	}

	.period-introduction {
		display: grid;
		gap: 0.25rem;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.eyebrow {
		margin: 0 0 0.2rem;
		color: #b99b60;
		font-size: 0.62rem;
		letter-spacing: 0.28em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(2.7rem, 5vw, 4.5rem);
		font-weight: 400;
		line-height: 0.9;
		letter-spacing: -0.045em;
	}

	.range {
		margin: 0.45rem 0 0;
		color: #bdb6aa;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(1rem, 2vw, 1.4rem);
	}

	.description {
		max-width: 47rem;
		margin: 0.65rem 0 0;
		color: #aaa49a;
		font-size: 0.92rem;
		line-height: 1.55;
	}

	.graph-section {
		margin: 0;
	}

	.graph-help {
		margin: 0 0 0.3rem;
		color: #827d75;
		font-size: 0.68rem;
		line-height: 1.25;
		text-align: right;
	}

	@media (min-width: 48rem) {
		.period-introduction {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas:
				'eyebrow range'
				'title range'
				'description range';
			gap: 0.1rem clamp(1.5rem, 4vw, 5rem);
		}

		.eyebrow {
			grid-area: eyebrow;
		}

		h1 {
			grid-area: title;
		}

		.range {
			grid-area: range;
			align-self: center;
			justify-self: end;
			margin: 0;
		}

		.description {
			grid-area: description;
			margin: 0.6rem 0 0;
			font-size: 0.86rem;
			line-height: 1.45;
		}
	}
</style>
