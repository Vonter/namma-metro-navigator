<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		formatTime,
		routes,
		secondsSinceMidnight,
		stations,
		tripRoute,
		tripStops
	} from '$lib/metro';
	import Icon from './Icon.svelte';

	let {
		tripIndex,
		prevDay,
		stationIndex
	}: { tripIndex: number; prevDay: 0 | 1; stationIndex: number } = $props();

	const DAY = 86400;

	const stops = $derived(tripStops(tripIndex, prevDay));
	const route = $derived(routes[tripRoute(tripIndex)]);
	const origin = $derived(stations[stops[0].station]);
	const destination = $derived(stations[stops[stops.length - 1].station]);

	let now = $state(new Date());
	$effect(() => {
		const id = setInterval(() => (now = new Date()), 30_000);
		return () => clearInterval(id);
	});

	const nowSeconds = $derived(secondsSinceMidnight(now));

	/** Index i of the stop the train has just left, when it is between stop i and i+1; else -1. */
	const trainAfterStop = $derived.by(() => {
		for (let i = 0; i < stops.length - 1; i++) {
			if (nowSeconds >= stops[i].arrival && nowSeconds < stops[i + 1].arrival) return i;
		}
		return -1;
	});

	function scrollIntoView(element: HTMLElement) {
		element.scrollIntoView({ block: 'center' });
	}
</script>

<header class="sticky top-0 z-10 bg-neutral-100/90 px-4 pt-4 pb-3 backdrop-blur dark:bg-neutral-950/90">
	<div class="flex items-center gap-2">
		<a
			href="{resolve('/')}?s={stations[stationIndex].id}"
			class="-ml-2 rounded-full p-2 active:bg-neutral-200 dark:active:bg-neutral-800"
			aria-label="Back to {stations[stationIndex].name}"
		>
			<Icon name="chevron-left" class="h-5 w-5" />
		</a>
		<div class="min-w-0 flex-1">
			<h1 class="flex items-center gap-1.5 text-sm font-bold">
				<span class="truncate">{origin.name}</span>
				<Icon name="arrow-right" class="h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-500" />
				<span class="truncate">{destination.name}</span>
			</h1>
			<span
				class="mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
				style="background: {route.color}; color: {route.text}"
			>
				{route.name} Line
			</span>
		</div>
	</div>
</header>

<main class="px-4 pb-8">
	<ul class="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
		{#each stops as stop, i (i)}
			{@const current = stop.station === stationIndex}
			{@const emphasis = current || i === 0 || i === stops.length - 1}
			{@const lines = stations[stop.station].lines}
			{@const selectedTime = stop.arrival + (prevDay ? DAY : 0) - 60}
			<li>
				<a
					href="{resolve('/')}?s={stations[stop.station].id}&at={selectedTime}"
					class="grid grid-cols-[32px_1fr_auto] items-center gap-x-3 px-4 py-2.5 active:bg-neutral-50 dark:active:bg-neutral-800 {current
						? 'bg-neutral-100 dark:bg-neutral-800'
						: ''}"
				>
					<span class="relative flex h-full items-center justify-center self-stretch">
						<span
							class="absolute w-0.5 {i === 0
								? 'top-1/2 -bottom-2.5'
								: i === stops.length - 1
									? '-top-2.5 bottom-1/2'
									: '-inset-y-2.5'}"
							style="background: {route.color}"
						></span>
						<span class="relative flex items-center gap-0.5">
							{#each lines as line (line)}
								<span
									class="rounded-full border-2 bg-white dark:bg-neutral-900 {emphasis ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'}"
									style="border-color: {routes[line].color}; {current
										? `background: ${routes[line].color}`
										: ''}"
								></span>
							{/each}
						</span>
						{#if trainAfterStop === i}
							<span
								class="absolute -bottom-px left-1/2 z-10 -translate-x-1/2 translate-y-1/2 rounded-full bg-white text-[20px] leading-none dark:bg-neutral-900"
								aria-label="Train currently here"
								title="Train is here now"
							>
								🚆
							</span>
						{/if}
					</span>
					{#if current}
						<span {@attach scrollIntoView} class="truncate text-sm font-bold">
							{stations[stop.station].name}
						</span>
					{:else}
						<span
							class="truncate text-sm {i === 0 || i === stops.length - 1 ? 'font-semibold' : ''}"
						>
							{stations[stop.station].name}
						</span>
					{/if}
					<span class="text-sm tabular-nums {current ? 'font-bold' : 'text-neutral-500 dark:text-neutral-400'}">
						{formatTime(stop.arrival)}
					</span>
				</a>
			</li>
		{/each}
	</ul>
</main>
