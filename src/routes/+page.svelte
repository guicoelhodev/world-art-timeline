<script lang="ts">
	import { resolve } from '$app/paths';
	import { periodVisuals } from '$lib/data/period-visuals';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function navigateCarousel(event: KeyboardEvent) {
		if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;

		const carousel = event.currentTarget as HTMLElement;
		const panels = Array.from(carousel.querySelectorAll<HTMLElement>('[data-period-panel]'));
		if (!panels.length) return;

		event.preventDefault();

		const currentIndex = panels.reduce((closestIndex, panel, index) => {
			const currentDistance = Math.abs(panels[closestIndex].offsetLeft - carousel.scrollLeft);
			const nextDistance = Math.abs(panel.offsetLeft - carousel.scrollLeft);
			return nextDistance < currentDistance ? index : closestIndex;
		}, 0);
		const targetIndex =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? panels.length - 1
					: Math.max(
							0,
							Math.min(panels.length - 1, currentIndex + (event.key === 'ArrowRight' ? 1 : -1))
						);
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		panels[targetIndex].scrollIntoView({
			behavior: reduceMotion ? 'auto' : 'smooth',
			block: 'nearest',
			inline: 'start'
		});
	}
</script>

<svelte:head>
	<title>World Art Timeline — Choose a Period</title>
	<meta
		name="description"
		content="Choose a historical period and explore its art movements and artists."
	/>
</svelte:head>

<main class="period-home">
	<header class="brand">
		<div class="brand-mark" aria-label="World Art Timeline">
			<span>World Art</span>
			<span>Timeline</span>
		</div>
		<p>Choose a period</p>
	</header>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<section
		class="period-carousel"
		aria-label="Historical art periods. Use the left and right arrow keys to browse."
		tabindex="0"
		onkeydown={navigateCarousel}
	>
		{#each data.periods as period, index (period.id)}
			{@const visual = periodVisuals[period.id]}
			<a
				class="period-panel"
				data-period-panel
				href={resolve('/periods/[periodId]', { periodId: period.id })}
				aria-label={`Explore ${period.name}, ${period.startYear} to ${period.endYear}`}
			>
				<img
					class="period-artwork"
					src={visual.imageUrl}
					alt=""
					width="720"
					height="960"
					loading={index < 2 ? 'eager' : 'lazy'}
					decoding="async"
					fetchpriority={index < 2 ? 'high' : 'auto'}
					aria-hidden="true"
				/>
				<span class="period-overlay" aria-hidden="true"></span>

				<span class="period-copy">
					<span class="period-number" aria-hidden="true">0{index + 1}</span>
					<span class="period-name">{period.name}</span>
					<span class="period-range">{period.startYear}–{period.endYear}</span>
					<span class="explore-cue">Explore <span aria-hidden="true">→</span></span>
				</span>

				<span class="artwork-credit">
					<i>{visual.artworkTitle}</i> · {visual.creator}<br />
					{visual.license} · {visual.credit}
				</span>
			</a>
		{/each}
	</section>
</main>

<style>
	:global(html) {
		background: #11110f;
	}

	.period-home {
		position: relative;
		height: 100dvh;
		overflow: hidden;
		background: #11110f;
		color: #f4f0e8;
	}

	.brand {
		position: absolute;
		z-index: 20;
		top: 0;
		left: 0;
		display: flex;
		width: 100%;
		align-items: flex-start;
		justify-content: space-between;
		padding: 1.35rem 1.5rem;
		pointer-events: none;
		text-transform: uppercase;
		text-shadow: 0 1px 18px rgb(0 0 0 / 0.55);
	}

	.brand-mark {
		display: grid;
		color: inherit;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: 0.82rem;
		line-height: 0.95;
		letter-spacing: 0.16em;
	}

	.brand p {
		margin: 0;
		font-size: 0.58rem;
		letter-spacing: 0.28em;
		color: rgb(244 240 232 / 0.68);
	}

	.period-carousel {
		display: grid;
		height: 100%;
		grid-auto-columns: calc(100% - 3rem);
		grid-auto-flow: column;
		column-gap: 0.5rem;
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}

	.period-carousel::-webkit-scrollbar {
		display: none;
	}

	.period-carousel:focus-visible {
		outline: 1px solid rgb(246 215 144 / 0.75);
		outline-offset: -4px;
	}

	.period-panel {
		position: relative;
		isolation: isolate;
		display: flex;
		height: 100%;
		min-width: 0;
		align-items: flex-end;
		overflow: hidden;
		scroll-snap-align: start;
		scroll-snap-stop: always;
		color: inherit;
		text-decoration: none;
	}

	.period-panel::after {
		position: absolute;
		z-index: 3;
		inset: 0;
		border: 1px solid transparent;
		content: '';
		pointer-events: none;
		transition: border-color 800ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.period-panel:focus-visible {
		outline: none;
	}

	.period-panel:focus-visible::after {
		border-color: #f6d790;
		box-shadow: inset 0 0 0 2px rgb(17 17 15 / 0.8);
	}

	.period-artwork {
		position: absolute;
		z-index: -2;
		inset: 0;
		width: 100%;
		height: 100%;
		aspect-ratio: 3 / 4;
		object-fit: cover;
		transform: scale(1.001);
		transition: transform 800ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.period-overlay {
		position: absolute;
		z-index: -1;
		inset: 0;
		background-color: rgb(8 8 7 / 0.48);
		background-image: linear-gradient(to top, rgb(8 8 7 / 0.84) 0%, transparent 54%);
		transition: background-color 800ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.period-copy {
		display: grid;
		width: 100%;
		padding: 2.3rem 1.5rem 5.8rem;
		text-shadow: 0 2px 20px rgb(0 0 0 / 0.72);
	}

	.period-number {
		margin-bottom: 0.7rem;
		font-size: 0.58rem;
		letter-spacing: 0.25em;
		color: rgb(244 240 232 / 0.55);
	}

	.period-name {
		max-width: 12ch;
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(2.25rem, 10vw, 4.5rem);
		line-height: 0.93;
		letter-spacing: -0.035em;
	}

	.period-range {
		margin-top: 0.9rem;
		font-size: 0.68rem;
		letter-spacing: 0.22em;
		color: rgb(244 240 232 / 0.74);
	}

	.explore-cue {
		margin-top: 1.3rem;
		font-size: 0.63rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	.artwork-credit {
		position: absolute;
		z-index: 2;
		right: 1.5rem;
		bottom: 1.25rem;
		left: 1.5rem;
		font-size: 0.56rem;
		line-height: 1.45;
		color: rgb(244 240 232 / 0.58);
	}

	@media (hover: hover) {
		.period-panel:hover .period-artwork {
			transform: scale(1.045);
		}

		.period-panel:hover .period-overlay {
			background-color: rgb(8 8 7 / 0.4);
		}
	}

	.period-panel:focus-within .period-artwork,
	.period-panel:focus-visible .period-artwork {
		transform: scale(1.045);
	}

	.period-panel:focus-within .period-overlay,
	.period-panel:focus-visible .period-overlay {
		background-color: rgb(8 8 7 / 0.4);
	}

	@media (min-width: 48rem) {
		.brand {
			padding: 1.7rem 2rem;
		}

		.period-carousel {
			grid-auto-columns: auto;
			grid-auto-flow: row;
			grid-template-columns: repeat(5, minmax(0, 1fr));
			column-gap: 0;
			overflow: hidden;
		}

		.period-panel + .period-panel {
			border-left: 1px solid rgb(244 240 232 / 0.12);
		}

		.period-copy {
			padding: 2rem 1.35rem 6.1rem;
		}

		.period-name {
			font-size: clamp(1.65rem, 2.55vw, 3.25rem);
		}

		.artwork-credit {
			right: 1.35rem;
			left: 1.35rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.period-panel::after,
		.period-artwork,
		.period-overlay {
			transition-duration: 1ms;
		}
	}
</style>
